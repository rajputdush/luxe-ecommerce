import express from 'express';
import prisma from '../prisma.js';
import { protect, adminOnly, sellerOrAdmin } from '../middleware/auth.js';
import { sendInvoiceEmail } from '../utils/mailer.js';

const router = express.Router();

// Helper to format order for frontend
const formatOrder = (o) => ({
  ...o,
  _id: o.id,
  items: o.items.map((i) => ({
    ...i,
    _id: i.id,
    product: i.variant?.product
      ? {
          _id: i.variant.product.id,
          name: i.variant.product.name,
          images: i.variant.product.images,
        }
      : { _id: i.variantId, name: i.name, images: [i.image] },
  })),
});

// Helper: Restore inventory when an order is cancelled
async function restoreOrderInventory(tx, orderId) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { variant: true } } },
  });

  if (!order || order.status === 'CANCELLED') return;

  for (const item of order.items) {
    if (item.variantId) {
      // Restore stock
      await tx.$executeRaw`
        UPDATE "Inventory"
        SET "stock" = "stock" + ${item.quantity}
        WHERE "variantId" = ${item.variantId}
      `;

      // Decrement product sold counter
      if (item.variant?.productId) {
        await tx.product.update({
          where: { id: item.variant.productId },
          data: { sold: { decrement: item.quantity } },
        });
      }
    }
  }
}

// POST /api/orders - Create order with atomic inventory locking & logistics setup
router.post('/', protect, async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod = 'Card',
      idempotencyKey,
      useWallet = false,
      couponCode = null,
      discount = 0,
    } = req.body;
    if (!items?.length) {
      return res.status(400).json({ message: 'No order items provided' });
    }
    if (!shippingAddress?.street || !shippingAddress?.city || !shippingAddress?.state) {
      return res.status(400).json({ message: 'Valid shipping address required' });
    }

    // Check for duplicate payment/order via idempotencyKey
    if (idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: {
          items: {
            include: {
              variant: { include: { product: true } },
              merchant: { select: { businessName: true, slug: true } },
            },
          },
        },
      });
      if (existing) {
        return res.json(formatOrder(existing));
      }
    }

    const orderNumber = `LX-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const trackingNumber = `TRK-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const estimatedDelivery = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000); // 4 days estimate

    const initialTrackingEvents = [
      {
        status: 'CONFIRMED',
        title: 'Order Placed & Confirmed',
        description: 'Payment authorized and order sent to merchant for fulfillment.',
        location: `${shippingAddress.city}, Warehouse Hub`,
        timestamp: new Date().toISOString(),
      },
    ];

    // Execute atomic transaction
    const createdOrder = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const orderItemsToCreate = [];

      for (const item of items) {
        const productId = item.product || item.productId;
        const requestedQty = parseInt(item.quantity, 10);

        if (!productId || requestedQty <= 0) {
          throw new Error('Invalid item or quantity in order payload');
        }

        // Fetch product with primary or specified variant
        const product = await tx.product.findUnique({
          where: { id: productId },
          include: {
            merchant: true,
            variants: {
              where: item.variantId ? { id: item.variantId } : undefined,
              include: { inventory: true },
            },
          },
        });

        if (!product) {
          throw new Error(`Product not found: ${productId}`);
        }

        const variant = item.variantId
          ? product.variants.find((v) => v.id === item.variantId)
          : product.variants[0];

        if (!variant) {
          throw new Error(`No stock/variant available for product: ${product.name}`);
        }

        // ATOMIC ROW UPDATE: Decrement inventory only if sufficient stock exists
        const updatedCount = await tx.$executeRaw`
          UPDATE "Inventory"
          SET "stock" = "stock" - ${requestedQty}
          WHERE "variantId" = ${variant.id} AND "stock" >= ${requestedQty}
        `;

        if (updatedCount === 0) {
          throw new Error(`Insufficient stock for "${product.name}" (${variant.title}). Available: ${variant.inventory?.stock ?? 0}`);
        }

        // Update product total sold count
        await tx.product.update({
          where: { id: product.id },
          data: { sold: { increment: requestedQty } },
        });

        // Check if a specific SellerOffer was chosen or find Buy Box offer
        let linePrice = variant.price;
        let assignedMerchantId = product.merchantId;

        if (item.sellerOfferId) {
          const offer = await tx.sellerOffer.findUnique({
            where: { id: item.sellerOfferId },
          });
          if (offer && offer.isActive) {
            if (offer.stock < requestedQty) {
              throw new Error(`Insufficient stock for selected seller offer. Available: ${offer.stock}`);
            }
            await tx.sellerOffer.update({
              where: { id: offer.id },
              data: { stock: { decrement: requestedQty } },
            });
            assignedMerchantId = offer.sellerId;
            linePrice = Number(offer.basePrice);
          }
        } else {
          // Default to winning Buy Box offer if available
          const buyBoxOffer = await tx.sellerOffer.findFirst({
            where: { variantId: variant.id, isActive: true, stock: { gte: requestedQty } },
            orderBy: { basePrice: 'asc' },
          });
          if (buyBoxOffer) {
            await tx.sellerOffer.update({
              where: { id: buyBoxOffer.id },
              data: { stock: { decrement: requestedQty } },
            });
            assignedMerchantId = buyBoxOffer.sellerId;
            linePrice = Number(buyBoxOffer.basePrice);
          }
        }

        subtotal += linePrice * requestedQty;

        orderItemsToCreate.push({
          variantId: variant.id,
          merchantId: assignedMerchantId,
          name: `${product.name}${variant.title !== 'Standard' ? ` - ${variant.title}` : ''}`,
          image: product.images[0] || '',
          price: linePrice,
          quantity: requestedQty,
          status: 'CONFIRMED',
        });
      }

      let finalShippingCost = subtotal > 100 ? 0 : 9.99;
      let discountAmount = parseFloat(discount) || 0;

      if (couponCode) {
        const cleanCoupon = couponCode.trim().toUpperCase();
        const coupon = await tx.coupon.findUnique({ where: { code: cleanCoupon } });
        if (coupon && coupon.isActive) {
          if (coupon.couponType === 'FREE_SHIPPING') {
            finalShippingCost = 0;
            discountAmount = 0;
          }
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          }).catch(() => {});
        }
      }

      const shippingCost = finalShippingCost;
      const tax = parseFloat((subtotal * 0.08).toFixed(2));
      const total = parseFloat(Math.max(0, subtotal + shippingCost + tax - discountAmount).toFixed(2));

      // Handle Store Credit Wallet deduction if requested
      let walletDeduction = 0;
      if (useWallet) {
        const userRecord = await tx.user.findUnique({ where: { id: req.user.id } });
        if (userRecord && userRecord.walletBalance > 0) {
          walletDeduction = Math.min(userRecord.walletBalance, total);
          await tx.user.update({
            where: { id: req.user.id },
            data: { walletBalance: { decrement: walletDeduction } },
          });
          await tx.walletTransaction.create({
            data: {
              userId: req.user.id,
              amount: -walletDeduction,
              type: 'ORDER_PAYMENT',
              description: `Applied wallet store credit to Order #${orderNumber}`,
              referenceId: orderNumber,
            },
          });
        }
      }

      const recordedPaymentMethod =
        walletDeduction >= total
          ? 'LUXE Store Credit Wallet'
          : walletDeduction > 0
          ? `Split (Wallet $${walletDeduction.toFixed(2)} + ${paymentMethod})`
          : paymentMethod;

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: req.user.id,
          shippingAddress,
          paymentMethod: recordedPaymentMethod,
          paymentStatus: 'PAID',
          status: 'CONFIRMED',
          subtotal,
          shippingCost,
          tax,
          discount: discountAmount,
          couponCode: couponCode ? couponCode.trim().toUpperCase() : null,
          total,
          paidAt: new Date(),
          carrier: 'FedEx Express Prime',
          trackingNumber,
          deliveryAgentName: 'Marcus Vance',
          deliveryAgentPhone: '+1 (555) 438-9201',
          estimatedDelivery,
          deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
          isOtpVerified: false,
          trackingEvents: initialTrackingEvents,
          idempotencyKey: idempotencyKey || null,
          items: {
            create: orderItemsToCreate,
          },
        },
        include: {
          items: {
            include: {
              variant: { include: { product: true } },
              merchant: { select: { businessName: true, slug: true } },
            },
          },
        },
      });

      // 1. Notify Buyer
      await tx.notification.create({
        data: {
          userId: req.user.id,
          title: `Order Placed Successfully!`,
          message: `Order #${orderNumber} for $${total.toFixed(2)} confirmed. Tracking: ${trackingNumber}`,
          type: 'ORDER',
          link: `/orders/${newOrder.id}`,
        },
      }).catch(() => {});

      // 2. Notify Sellers who own items in this order
      const merchantIds = [...new Set(orderItemsToCreate.map((i) => i.merchantId).filter(Boolean))];
      for (const mId of merchantIds) {
        const m = await tx.merchant.findUnique({
          where: { id: mId },
          select: { userId: true, businessName: true },
        });
        if (m?.userId) {
          const sellerItems = orderItemsToCreate.filter((i) => i.merchantId === mId);
          const sellerTotal = sellerItems.reduce((acc, curr) => acc + curr.price * curr.quantity, 0);
          await tx.notification.create({
            data: {
              userId: m.userId,
              title: `🛍️ New Order Received (#${orderNumber})`,
              message: `${req.user.name} ordered ${sellerItems.length} item(s) ($${sellerTotal.toFixed(2)}). Ready for dispatch.`,
              type: 'ORDER',
              link: '/seller?tab=orders',
            },
          }).catch(() => {});
        }
      }

      return newOrder;
    });

    res.status(201).json(formatOrder(createdOrder));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET /api/orders/my - User's orders
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            variant: { include: { product: true } },
            merchant: { select: { businessName: true, slug: true } },
          },
        },
      },
    });

    res.json(orders.map(formatOrder));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Helper: Find order by UUID or orderNumber
const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

async function findOrderByIdOrNumber(param, include = {}) {
  if (!param) return null;
  if (isUuid(param)) {
    return prisma.order.findUnique({
      where: { id: param },
      include,
    });
  }
  return prisma.order.findFirst({
    where: {
      OR: [
        { orderNumber: param },
        { orderNumber: { startsWith: param } },
      ],
    },
    include,
  });
}

// GET /api/orders/:id - Order detail with tracking
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await findOrderByIdOrNumber(req.params.id, {
      user: { select: { id: true, name: true, email: true } },
      items: {
        include: {
          variant: { include: { product: true } },
          merchant: { select: { businessName: true, slug: true } },
        },
      },
    });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    const isOwner = order.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: 'Access Denied: Customer private order page is protected. Merchants must manage orders through the Seller Portal.',
        isSellerDenied: req.user.role === 'SELLER',
      });
    }

    res.json(formatOrder(order));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders - All orders (Admin or Seller view with multi-vendor isolation)
router.get('/', protect, sellerOrAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const where = {};

    if (req.user.role === 'SELLER' && req.user.merchant) {
      where.items = { some: { merchantId: req.user.merchant.id } };
    }

    if (status && status !== 'ALL') {
      where.status = status.toUpperCase();
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        courierPartner: true,
        items: {
          include: {
            variant: { include: { product: true } },
            merchant: { select: { id: true, businessName: true } },
          },
        },
      },
    });

    // Multi-Vendor Isolation: If user is SELLER, only return their own products!
    if (req.user.role === 'SELLER' && req.user.merchant) {
      const merchantId = req.user.merchant.id;
      const isolatedOrders = orders.map((o) => {
        const sellerItems = o.items.filter((it) => it.merchantId === merchantId);
        const sellerSubtotal = sellerItems.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
        return {
          ...formatOrder({ ...o, items: sellerItems }),
          sellerSubtotal,
          total: sellerSubtotal, // Seller only tracks the financial volume of their own products
        };
      });
      return res.json(isolatedOrders);
    }

    res.json(orders.map(formatOrder));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/items/:itemId/dispatch - Seller marks individual product as sent by courier
router.put('/items/:itemId/dispatch', protect, sellerOrAdmin, async (req, res) => {
  try {
    const { itemId } = req.params;
    const { courierName, trackingNumber, note } = req.body;

    const item = await prisma.orderItem.findUnique({
      where: { id: itemId },
      include: {
        order: true,
        merchant: true,
      },
    });

    if (!item) return res.status(404).json({ message: 'Order item not found' });

    // Validate that logged-in seller owns this item
    if (req.user.role === 'SELLER' && req.user.merchant) {
      if (item.merchantId !== req.user.merchant.id) {
        return res.status(403).json({ message: "Not authorized to dispatch another merchant's product" });
      }
    }

    const now = new Date();
    const updatedItem = await prisma.orderItem.update({
      where: { id: itemId },
      data: {
        sentByCourierAt: now,
        courierPartnerName: courierName || 'LUXE Priority Courier',
        itemTrackingNumber: trackingNumber || `TRK-ITEM-${Math.floor(10000000 + Math.random() * 90000000)}`,
        status: 'SHIPPED',
      },
    });

    // Append to order tracking events
    const currentEvents = Array.isArray(item.order.trackingEvents) ? [...item.order.trackingEvents] : [];
    currentEvents.push({
      status: 'SHIPPED',
      title: `Product "${item.name}" Sent by Courier`,
      description: `${item.merchant?.businessName || 'Seller'} handed over this product to courier partner (${courierName || 'LUXE Fleet'}). Tracking: ${updatedItem.itemTrackingNumber}. ${note || ''}`,
      location: 'Seller Fulfillment Dock',
      timestamp: now.toISOString(),
      itemId: item.id,
      itemName: item.name,
    });

    await prisma.order.update({
      where: { id: item.orderId },
      data: {
        trackingEvents: currentEvents,
        status: item.order.status === 'DELIVERED' ? 'DELIVERED' : 'SHIPPED',
        shippedAt: item.order.shippedAt || now,
      },
    });

    res.json({
      success: true,
      message: `Product "${item.name}" marked as Sent by Courier at ${now.toLocaleTimeString()}!`,
      item: updatedItem,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders/:id/cancel-request - Customer Cancel Request at Earliest
router.post('/:id/cancel-request', protect, async (req, res) => {
  try {
    const { reason = 'Customer requested cancellation' } = req.body;
    const order = await findOrderByIdOrNumber(req.params.id, { items: true });

    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized to cancel this order' });
    }

    if (order.status === 'CANCELLED') {
      return res.status(400).json({ message: 'Order is already cancelled' });
    }
    if (order.status === 'DELIVERED') {
      return res.status(400).json({ message: 'Delivered orders cannot be cancelled. Please initiate a return.' });
    }
    if (order.status === 'OUT_FOR_DELIVERY') {
      return res.status(400).json({ message: 'Order is currently out for delivery and cannot be cancelled automatically.' });
    }

    const events = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];

    // Early stage: PENDING or CONFIRMED -> Instant cancellation & inventory refund
    if (order.status === 'PENDING' || order.status === 'CONFIRMED' || order.status === 'PROCESSING') {
      const updated = await prisma.$transaction(async (tx) => {
        await restoreOrderInventory(tx, order.id);

        events.push({
          status: 'CANCELLED',
          title: 'Order Cancelled Immediately',
          description: `Cancelled by customer: "${reason}". Full refund initiated.`,
          location: 'LUXE Operations',
          timestamp: new Date().toISOString(),
        });

        return tx.order.update({
          where: { id: order.id },
          data: {
            status: 'CANCELLED',
            paymentStatus: 'REFUNDED',
            cancelledAt: new Date(),
            cancellationReason: reason,
            trackingEvents: events,
            items: {
              updateMany: {
                where: { orderId: order.id },
                data: { status: 'CANCELLED' },
              },
            },
          },
          include: {
            user: { select: { id: true, name: true, email: true } },
            items: {
              include: {
                variant: { include: { product: true } },
                merchant: { select: { businessName: true } },
              },
            },
          },
        });
      });

      return res.json({
        message: 'Order cancelled immediately and refund processed',
        order: formatOrder(updated),
      });
    }

    // Mid stage: PICKED_UP or SHIPPED -> Submit cancel request for merchant review
    events.push({
      status: 'CANCEL_REQUESTED',
      title: 'Cancellation Requested',
      description: `Customer submitted cancellation request: "${reason}". Awaiting merchant response.`,
      location: 'Logistics Network',
      timestamp: new Date().toISOString(),
    });

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCEL_REQUESTED',
        cancelRequestedAt: new Date(),
        cancellationReason: reason,
        trackingEvents: events,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            variant: { include: { product: true } },
            merchant: { select: { businessName: true } },
          },
        },
      },
    });

    // Notify Merchant(s) about cancellation request
    const merchantIds = [...new Set(order.items.map((i) => i.merchantId).filter(Boolean))];
    for (const mId of merchantIds) {
      const m = await prisma.merchant.findUnique({
        where: { id: mId },
        select: { userId: true },
      });
      if (m?.userId) {
        await prisma.notification.create({
          data: {
            userId: m.userId,
            title: `⚠️ Cancellation Request (#${order.orderNumber})`,
            message: `Customer ${req.user.name} requested to cancel Order #${order.orderNumber}: "${reason}". Please review.`,
            type: 'ORDER',
            link: '/seller?tab=orders',
          },
        }).catch(() => {});
      }
    }

    res.json({
      message: 'Cancellation request submitted to seller/fulfillment team',
      order: formatOrder(updated),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/fulfillment - Update Delivery & Tracking details (Seller or Admin)
router.put('/:id/fulfillment', protect, sellerOrAdmin, async (req, res) => {
  try {
    const {
      status,
      carrier,
      trackingNumber,
      deliveryAgentName,
      deliveryAgentPhone,
      estimatedDelivery,
      eventNote,
    } = req.body;

    const order = await findOrderByIdOrNumber(req.params.id, { items: true });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Validate authorization for sellers
    if (req.user.role === 'SELLER' && req.user.merchant) {
      const hasSellerItem = order.items.some((i) => i.merchantId === req.user.merchant.id);
      if (!hasSellerItem) return res.status(403).json({ message: 'Not authorized for this order' });
    }

    const nextStatus = status ? status.toUpperCase() : order.status;
    const updateData = {};

    if (carrier) updateData.carrier = carrier;
    if (trackingNumber) updateData.trackingNumber = trackingNumber;
    if (deliveryAgentName) updateData.deliveryAgentName = deliveryAgentName;
    if (deliveryAgentPhone) updateData.deliveryAgentPhone = deliveryAgentPhone;
    if (estimatedDelivery) updateData.estimatedDelivery = new Date(estimatedDelivery);

    if (status) {
      updateData.status = nextStatus;
      if (nextStatus === 'PICKED_UP') updateData.pickedUpAt = new Date();
      if (nextStatus === 'SHIPPED') updateData.shippedAt = new Date();
      if (nextStatus === 'OUT_FOR_DELIVERY') updateData.outForDeliveryAt = new Date();
      if (nextStatus === 'DELIVERED') updateData.deliveredAt = new Date();
      if (nextStatus === 'CANCELLED') {
        updateData.cancelledAt = new Date();
        updateData.paymentStatus = 'REFUNDED';
      }
    }

    // Build timeline event
    const events = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];
    if (status && status !== order.status) {
      const statusTitles = {
        CONFIRMED: 'Order Confirmed',
        PICKED_UP: 'Package Picked Up from Merchant',
        SHIPPED: 'Package in Transit / Shipped',
        OUT_FOR_DELIVERY: 'Out for Delivery with Courier Agent',
        DELIVERED: 'Successfully Delivered',
        CANCELLED: 'Order Cancelled',
      };

      events.push({
        status: nextStatus,
        title: statusTitles[nextStatus] || `Status updated to ${nextStatus}`,
        description:
          eventNote ||
          (nextStatus === 'OUT_FOR_DELIVERY'
            ? `Package is out for delivery with ${deliveryAgentName || order.deliveryAgentName || 'Courier Agent'}`
            : nextStatus === 'SHIPPED'
            ? `Dispatched via ${carrier || order.carrier || 'Express Logistics'}. Tracking #${trackingNumber || order.trackingNumber}`
            : `Order updated to ${nextStatus}`),
        location: carrier ? `${carrier} Hub` : 'Fulfillment Hub',
        timestamp: new Date().toISOString(),
      });
      updateData.trackingEvents = events;
    }

    const updated = await prisma.$transaction(async (tx) => {
      // If setting to CANCELLED, restore inventory
      if (nextStatus === 'CANCELLED' && order.status !== 'CANCELLED') {
        await restoreOrderInventory(tx, order.id);
      }

      return tx.order.update({
        where: { id: order.id },
        data: updateData,
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: {
            include: {
              variant: { include: { product: true } },
              merchant: { select: { businessName: true } },
            },
          },
        },
      });
    });

    // Notify Buyer about fulfillment progress
    if (status && status !== order.status && order.userId) {
      const statusTitleMap = {
        PICKED_UP: `📦 Order Picked Up (#${order.orderNumber})`,
        SHIPPED: `🚚 Order In Transit (#${order.orderNumber})`,
        OUT_FOR_DELIVERY: `🛵 Out for Delivery (#${order.orderNumber})`,
        DELIVERED: `✅ Order Delivered! (#${order.orderNumber})`,
        CANCELLED: `💳 Order Cancelled (#${order.orderNumber})`,
      };
      const title = statusTitleMap[nextStatus] || `Order #${order.orderNumber} Status Updated`;
      const message =
        nextStatus === 'DELIVERED'
          ? `Your LUXE shipment for Order #${order.orderNumber} has arrived!`
          : nextStatus === 'OUT_FOR_DELIVERY'
          ? `Courier agent is delivering your Order #${order.orderNumber} today.`
          : nextStatus === 'SHIPPED'
          ? `Dispatched via ${carrier || order.carrier || 'LUXE Express Prime'}. Tracking #${trackingNumber || order.trackingNumber}`
          : nextStatus === 'PICKED_UP'
          ? `Your items have been packaged and handed over to logistics hub.`
          : `Order #${order.orderNumber} is now ${nextStatus}.`;

      await prisma.notification.create({
        data: {
          userId: order.userId,
          title,
          message,
          type: 'ORDER',
          link: `/orders/${order.id}`,
        },
      }).catch(() => {});
    }

    res.json(formatOrder(updated));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders/:id/resend-delivery-otp - Courier/Agent triggers fresh PIN sent to customer account
router.post('/:id/resend-delivery-otp', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const role = req.user.role?.toUpperCase();
    const isAuthorized = role === 'ADMIN' || role === 'SELLER' || role === 'COURIER';
    if (!isAuthorized) {
      return res.status(403).json({
        message: 'Security Policy: Only authorized courier delivery agents, merchants, or administrators can regenerate and resend delivery PINs.',
      });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
      return res.status(400).json({ message: `Cannot generate new PIN for ${order.status.toLowerCase()} order.` });
    }

    const nextOtp = String(Math.floor(1000 + Math.random() * 9000));
    const now = new Date();

    const updatedEvents = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];
    updatedEvents.push({
      status: order.status,
      title: 'New Delivery Handover OTP Generated',
      description: `Courier agent requested fresh 4-digit PIN. Dispatched to customer (${order.user?.email}).`,
      location: 'LUXE Prime Courier Dispatch',
      timestamp: now.toISOString(),
    });

    const updated = await prisma.order.update({
      where: { id },
      data: {
        deliveryOtp: nextOtp,
        trackingEvents: updatedEvents,
      },
      include: {
        items: {
          include: {
            variant: { include: { product: true } },
            merchant: { select: { businessName: true } },
          },
        },
      },
    });

    // Create high-priority notification for the customer
    await prisma.notification.create({
      data: {
        userId: order.userId,
        title: `🔑 New Delivery PIN: ${nextOtp}`,
        message: `Your courier agent Marcus Vance generated a fresh 4-digit handover PIN for order #${order.orderNumber || order.id.slice(-8).toUpperCase()}: ${nextOtp}. Please share this code only upon package inspection.`,
        type: 'ORDER_UPDATE',
        link: `/orders/${order.id}`,
      },
    }).catch(() => {});

    res.json({
      success: true,
      message: `Fresh 4-digit PIN generated and dispatched to customer (${order.user?.email})!`,
      deliveryOtp: nextOtp,
      order: formatOrder(updated),
    });
  } catch (err) {
    console.error('Error regenerating delivery OTP:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders/:id/verify-delivery-otp - Courier Handover OTP Verification
router.post('/:id/verify-delivery-otp', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { otp } = req.body;

    const role = req.user.role?.toUpperCase();
    const isAuthorized = role === 'ADMIN' || role === 'SELLER' || role === 'COURIER';
    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Security Policy: Customers cannot self-verify delivery. Only authorized courier delivery personnel or merchants can enter the PIN at delivery.',
      });
    }

    if (!otp) {
      return res.status(400).json({ message: '4-Digit Delivery Handover OTP is required' });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            variant: { include: { product: true } },
            merchant: { select: { businessName: true } },
          },
        },
      },
    });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    const cleanOtp = String(otp).trim();
    const expectedOtp = String(order.deliveryOtp || '4921').trim();

    if (cleanOtp !== expectedOtp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid 4-digit Delivery PIN. Please ask the customer for their secure handover OTP.',
      });
    }

    const now = new Date();
    const currentEvents = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];
    currentEvents.push({
      status: 'DELIVERED',
      title: 'Handover Confirmed via Customer OTP',
      description: `Package handed over by ${order.deliveryAgentName || 'Courier Agent'}. Verified with 4-digit security PIN (${cleanOtp}).`,
      location: `${order.shippingAddress?.city || 'Destination Hub'}, Front Door`,
      timestamp: now.toISOString(),
    });

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: 'DELIVERED',
        isOtpVerified: true,
        otpVerifiedAt: now,
        deliveredAt: now,
        trackingEvents: currentEvents,
      },
      include: {
        items: {
          include: {
            variant: { include: { product: true } },
            merchant: { select: { businessName: true } },
          },
        },
      },
    });

    // Notify customer
    await prisma.notification.create({
      data: {
        userId: order.userId,
        title: `✅ Package Delivered: Order #${order.orderNumber}`,
        message: `Your luxury package has been delivered and verified via secure handover OTP. Enjoy your purchase!`,
        type: 'ORDER_DELIVERED',
        link: `/orders/${order.id}`,
      },
    }).catch(() => {});

    // Auto-credit VIP Tier Store Credit Cashback to Customer Wallet
    if (order.userId && order.total > 0) {
      try {
        const userOrders = await prisma.order.findMany({
          where: { userId: order.userId, status: { not: 'CANCELLED' } },
          select: { total: true },
        });
        const spend = userOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        const rate = spend >= 10000 ? 0.08 : spend >= 2500 ? 0.05 : 0.02;
        const cashback = parseFloat((Number(order.total) * rate).toFixed(2));

        if (cashback > 0) {
          await prisma.$transaction([
            prisma.user.update({
              where: { id: order.userId },
              data: { walletBalance: { increment: cashback } },
            }),
            prisma.walletTransaction.create({
              data: {
                userId: order.userId,
                amount: cashback,
                type: 'CASHBACK',
                description: `VIP Collector Cashback (${Math.round(rate * 100)}%) for Order #${order.orderNumber}`,
                referenceId: order.id,
              },
            }),
            prisma.notification.create({
              data: {
                userId: order.userId,
                title: `🏆 +$${cashback.toFixed(2)} VIP Cashback Credited!`,
                message: `Earned ${Math.round(rate * 100)}% store credit reward on verified delivery of Order #${order.orderNumber}.`,
                type: 'WALLET',
                link: '/profile?tab=vip',
              },
            }),
          ]);
        }
      } catch (cbErr) {
        console.warn('VIP Cashback award warning:', cbErr.message);
      }
    }

    res.json({
      success: true,
      message: 'Secure Handover Confirmed! Order status updated to DELIVERED.',
      order: formatOrder(updated),
    });
  } catch (err) {
    console.error('Error verifying delivery OTP:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/cancel-resolve - Admin or Seller Approves/Rejects cancellation
router.put('/:id/cancel-resolve', protect, sellerOrAdmin, async (req, res) => {
  try {
    const { action, resolutionNote } = req.body; // action: 'APPROVE' | 'REJECT'
    const order = await findOrderByIdOrNumber(req.params.id, { items: true });

    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'CANCEL_REQUESTED') {
      return res.status(400).json({ message: 'No active cancellation request on this order' });
    }

    const events = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];

    if (action === 'APPROVE') {
      const updated = await prisma.$transaction(async (tx) => {
        await restoreOrderInventory(tx, order.id);

        events.push({
          status: 'CANCELLED',
          title: 'Cancellation Approved',
          description: resolutionNote || 'Merchant approved customer cancellation request. Full refund issued.',
          location: 'Merchant Operations',
          timestamp: new Date().toISOString(),
        });

        return tx.order.update({
          where: { id: order.id },
          data: {
            status: 'CANCELLED',
            paymentStatus: 'REFUNDED',
            cancelledAt: new Date(),
            trackingEvents: events,
            items: {
              updateMany: {
                where: { orderId: order.id },
                data: { status: 'CANCELLED' },
              },
            },
          },
          include: {
            user: { select: { id: true, name: true, email: true } },
            items: {
              include: {
                variant: { include: { product: true } },
                merchant: { select: { businessName: true } },
              },
            },
          },
        });
      });

      // Notify buyer about approval
      if (order.userId) {
        await prisma.notification.create({
          data: {
            userId: order.userId,
            title: `💳 Cancellation Approved (#${order.orderNumber})`,
            message: `Your cancellation request for Order #${order.orderNumber} was approved. Refund processed.`,
            type: 'ORDER',
            link: `/orders/${order.id}`,
          },
        }).catch(() => {});
      }

      return res.json({ message: 'Cancellation approved', order: formatOrder(updated) });
    } else {
      // REJECT: Revert to previous fulfillment status (e.g. SHIPPED or PICKED_UP)
      const revertStatus = order.shippedAt ? 'SHIPPED' : order.pickedUpAt ? 'PICKED_UP' : 'CONFIRMED';
      events.push({
        status: revertStatus,
        title: 'Cancellation Request Declined',
        description: resolutionNote || 'Package is already dispatched with courier and cannot be recalled.',
        location: 'Merchant Operations',
        timestamp: new Date().toISOString(),
      });

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: revertStatus,
          trackingEvents: events,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: {
            include: {
              variant: { include: { product: true } },
              merchant: { select: { businessName: true } },
            },
          },
        },
      });

      // Notify buyer about decline
      if (order.userId) {
        await prisma.notification.create({
          data: {
            userId: order.userId,
            title: `⚠️ Cancellation Request Declined (#${order.orderNumber})`,
            message: `Merchant declined cancellation for Order #${order.orderNumber}: "${resolutionNote || 'Package is already dispatched with courier and cannot be recalled.'}"`,
            type: 'ORDER',
            link: `/orders/${order.id}`,
          },
        }).catch(() => {});
      }

      return res.json({ message: 'Cancellation request declined', order: formatOrder(updated) });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/status (admin backwards compatibility)
router.put('/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const statusUpper = status.toUpperCase();

    const updateData = { status: statusUpper };
    if (statusUpper === 'DELIVERED') updateData.deliveredAt = new Date();
    if (statusUpper === 'PICKED_UP') updateData.pickedUpAt = new Date();
    if (statusUpper === 'SHIPPED') updateData.shippedAt = new Date();
    if (statusUpper === 'OUT_FOR_DELIVERY') updateData.outForDeliveryAt = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      if (statusUpper === 'CANCELLED') {
        await restoreOrderInventory(tx, req.params.id);
        updateData.cancelledAt = new Date();
        updateData.paymentStatus = 'REFUNDED';
      }

      return tx.order.update({
        where: { id: req.params.id },
        data: updateData,
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: {
            include: {
              variant: { include: { product: true } },
              merchant: { select: { businessName: true } },
            },
          },
        },
      });
    });

    res.json(formatOrder(updated));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// ORDER FEEDBACK WITH PHOTOS & VIDEOS
// ==========================================

// GET /api/orders/:id/feedback - Get feedback reviews submitted for order
router.get('/:id/feedback', protect, async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { orderId: req.params.id },
      include: {
        product: { select: { id: true, name: true, images: true, brand: true } },
      },
    });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders/:id/feedback - Customer submits product feedback/review upon delivery
router.post('/:id/feedback', protect, async (req, res) => {
  try {
    const { productId, rating, comment, images = [], videos = [] } = req.body;
    if (!productId || !rating || !comment) {
      return res.status(400).json({ message: 'Product ID, rating (1-5), and written comment are required' });
    }

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        items: { include: { variant: true } },
      },
    });

    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Unauthorized to review this order' });
    }

    // Verify order is delivered
    if (order.status !== 'DELIVERED') {
      return res.status(400).json({ message: 'Feedback can only be submitted after order has been delivered' });
    }

    // Verify product is in order
    const hasProduct = order.items.some((item) => item.variant.productId === productId);
    if (!hasProduct) {
      return res.status(400).json({ message: 'This product was not purchased in this order' });
    }

    const parsedRating = Math.max(1, Math.min(5, parseInt(rating, 10)));

    const review = await prisma.$transaction(async (tx) => {
      // Upsert review (allows updating feedback if already exists)
      const rev = await tx.review.upsert({
        where: {
          productId_userId: {
            productId,
            userId: req.user.id,
          },
        },
        create: {
          productId,
          userId: req.user.id,
          orderId: order.id,
          name: req.user.name,
          rating: parsedRating,
          comment,
          images: Array.isArray(images) ? images.filter(Boolean) : [],
          videos: Array.isArray(videos) ? videos.filter(Boolean) : [],
        },
        update: {
          orderId: order.id,
          rating: parsedRating,
          comment,
          images: Array.isArray(images) ? images.filter(Boolean) : [],
          videos: Array.isArray(videos) ? videos.filter(Boolean) : [],
        },
      });

      // Recalculate average rating & numReviews on Product
      const stats = await tx.review.aggregate({
        where: { productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: productId },
        data: {
          rating: stats._avg.rating ? parseFloat(stats._avg.rating.toFixed(1)) : 0,
          numReviews: stats._count.rating || 0,
        },
      });

      return rev;
    });

    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/orders/:id/feedback/:reviewId - Delete review
router.delete('/:id/feedback/:reviewId', protect, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) return res.status(404).json({ message: 'Review not found' });
    if (review.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: reviewId } });

      const stats = await tx.review.aggregate({
        where: { productId: review.productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: review.productId },
        data: {
          rating: stats._avg.rating ? parseFloat(stats._avg.rating.toFixed(1)) : 0,
          numReviews: stats._count.rating || 0,
        },
      });
    });

    res.json({ message: 'Feedback removed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders/:id/email-invoice - Dispatch invoice PDF to recipient email
router.post('/:id/email-invoice', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { email, includeCertificate = true } = req.body;

    if (!email || !email.includes('@')) {
      return res.status(400).json({ message: 'Valid recipient email address is required' });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Verify ownership or seller/admin access
    const isOwner = order.userId === req.user.id;
    const isSeller = req.user.role === 'SELLER';
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isSeller && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to dispatch invoice for this order' });
    }

    const invoiceNumber = `INV-${new Date(order.createdAt).getFullYear()}-${order.orderNumber}`;

    // Dispatch real email via nodemailer (live SMTP or Ethereal test preview)
    const mailResult = await sendInvoiceEmail({
      order,
      recipientEmail: email.trim(),
      includeCertificate,
    }).catch((mailErr) => {
      console.warn('Mail delivery warning:', mailErr.message);
      return { previewUrl: null, isLiveSMTP: false };
    });

    // Create in-app notification for the user
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: `Official Tax Invoice Emailed: #${invoiceNumber}`,
        message: mailResult?.previewUrl
          ? `Your stamped official tax invoice (#${invoiceNumber}) has been dispatched to ${email}. Preview: ${mailResult.previewUrl}`
          : `Your stamped official tax invoice (#${invoiceNumber}) has been dispatched to ${email}.`,
        type: 'ORDER',
        link: `/orders/${order.id}`,
      },
    }).catch(() => {});

    res.json({
      success: true,
      message: mailResult?.isLiveSMTP
        ? `Official Tax Invoice successfully delivered to ${email}!`
        : `Tax invoice dispatched to ${email}!`,
      invoiceNumber,
      recipientEmail: email,
      includeCertificate,
      previewUrl: mailResult?.previewUrl || null,
      isLiveSMTP: Boolean(mailResult?.isLiveSMTP),
      dispatchedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Error dispatching email invoice:', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
