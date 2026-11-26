import express from 'express';
import prisma from '../prisma.js';
import { protect, sellerOrAdmin } from '../middleware/auth.js';

const router = express.Router();

// Helper to check UUID
const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

async function findOrder(param, include = {}) {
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

// ==========================================
// 1. POST /api/returns/orders/:id - Customer creates return/exchange request
// ==========================================
router.post('/orders/:id', protect, async (req, res) => {
  try {
    const {
      reason,
      details = '',
      returnType = 'REFUND_WALLET', // 'REFUND_WALLET' | 'REFUND_ORIGINAL' | 'EXCHANGE'
      items = [], // [{ orderItemId, quantity }]
      photos = [],
      videos = [],
      pickupAddress,
    } = req.body;

    if (!reason) {
      return res.status(400).json({ message: 'Return reason is required' });
    }

    const order = await findOrder(req.params.id, {
      items: {
        include: {
          variant: { include: { product: true } },
          merchant: { select: { id: true, userId: true, businessName: true } },
        },
      },
      user: { select: { id: true, name: true, email: true } },
      returns: true,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Unauthorized to return items for this order' });
    }

    if (order.status !== 'DELIVERED') {
      return res.status(400).json({
        message: 'Returns can only be requested once the order has been delivered',
      });
    }

    // Check if there is already an active return on this order
    const activeReturn = order.returns?.find(
      (r) => r.status === 'REQUESTED' || r.status === 'APPROVED' || r.status === 'IN_TRANSIT'
    );
    if (activeReturn) {
      return res.status(400).json({
        message: `An active return request (${activeReturn.returnNumber}) is already pending for this order`,
      });
    }

    // Process selected items or default to all items in order
    let returnItems = [];
    let refundAmount = 0;

    if (items && items.length > 0) {
      for (const reqItem of items) {
        const orderItem = order.items.find((i) => i.id === reqItem.orderItemId || i.id === reqItem.id);
        if (orderItem) {
          const qty = Math.min(orderItem.quantity, Math.max(1, reqItem.quantity || orderItem.quantity));
          const lineTotal = orderItem.price * qty;
          refundAmount += lineTotal;
          returnItems.push({
            orderItemId: orderItem.id,
            productId: orderItem.variant?.productId || orderItem.variantId,
            name: orderItem.name,
            image: orderItem.image,
            price: orderItem.price,
            quantity: qty,
            merchantId: orderItem.merchantId,
          });
        }
      }
    } else {
      // Default: Return all items
      returnItems = order.items.map((item) => ({
        orderItemId: item.id,
        productId: item.variant?.productId || item.variantId,
        name: item.name,
        image: item.image,
        price: item.price,
        quantity: item.quantity,
        merchantId: item.merchantId,
      }));
      refundAmount = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    }

    if (returnItems.length === 0) {
      return res.status(400).json({ message: 'No valid items selected for return' });
    }

    // Generate RMA and return tracking numbers
    const cleanNum = order.orderNumber.replace(/[^A-Za-z0-9]/g, '').slice(-6);
    const returnNumber = `RMA-${cleanNum}-${Math.floor(1000 + Math.random() * 9000)}`;
    const returnTracking = `LXE-RET-${Math.floor(10000000 + Math.random() * 90000000)}`;

    const trackingEvents = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];
    trackingEvents.push({
      status: 'RETURN_REQUESTED',
      title: 'Return / Exchange Requested',
      description: `Customer submitted ${returnType === 'EXCHANGE' ? 'replacement' : 'refund'} request for ${returnItems.length} item(s): "${reason}". RMA #${returnNumber}`,
      location: 'Customer Self-Service Hub',
      timestamp: new Date().toISOString(),
    });

    const [newReturn, updatedOrder] = await prisma.$transaction([
      prisma.orderReturn.create({
        data: {
          orderId: order.id,
          userId: order.userId,
          returnNumber,
          returnType,
          status: 'REQUESTED',
          reason,
          details,
          items: returnItems,
          refundAmount: parseFloat(refundAmount.toFixed(2)),
          photos: Array.isArray(photos) ? photos.filter(Boolean) : [],
          videos: Array.isArray(videos) ? videos.filter(Boolean) : [],
          returnCarrier: 'LUXE Express Returns',
          returnTracking,
          pickupAddress: pickupAddress || order.shippingAddress,
        },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'RETURN_REQUESTED',
          trackingEvents,
        },
      }),
    ]);

    // Notify Buyer
    await prisma.notification.create({
      data: {
        userId: order.userId,
        title: `📦 Return Request Registered (#${returnNumber})`,
        message: `Your return request for Order #${order.orderNumber} is registered. RMA #${returnNumber}. Estimated refund: ₹${refundAmount.toFixed(2)}.`,
        type: 'ORDER',
        link: `/orders/${order.id}`,
      },
    }).catch(() => {});

    // Notify Sellers associated with items
    const merchantIds = [...new Set(returnItems.map((i) => i.merchantId).filter(Boolean))];
    for (const mId of merchantIds) {
      const merchant = await prisma.merchant.findUnique({
        where: { id: mId },
        select: { userId: true, businessName: true },
      });
      if (merchant?.userId) {
        await prisma.notification.create({
          data: {
            userId: merchant.userId,
            title: `⚠️ New Return Request (${returnNumber})`,
            message: `${req.user.name} requested return for Order #${order.orderNumber}: "${reason}". Amount: ₹${refundAmount.toFixed(2)}.`,
            type: 'ORDER',
            link: '/seller?tab=orders',
          },
        }).catch(() => {});
      }
    }

    res.status(201).json({
      success: true,
      returnRequest: newReturn,
      order: updatedOrder,
      message: 'Return request submitted successfully. Prepaid shipping label is ready.',
    });
  } catch (err) {
    console.error('Error creating return request:', err);
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 2. GET /api/returns/orders/:id - Get returns for a specific order
// ==========================================
router.get('/orders/:id', protect, async (req, res) => {
  try {
    const order = await findOrder(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const isOwner = order.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';
    const isSeller = req.user.role === 'SELLER';

    if (!isOwner && !isAdmin && !isSeller) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const returns = await prisma.orderReturn.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: 'desc' },
    });

    res.json(returns);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 3. GET /api/returns/merchant - Merchant/Admin view of return requests
// ==========================================
router.get('/merchant', protect, sellerOrAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const where = {};

    if (status && status !== 'ALL') {
      where.status = status.toUpperCase();
    }

    let returns = await prisma.orderReturn.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
            shippingAddress: true,
            createdAt: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    // If seller, filter returns that contain items from this seller's merchant
    if (req.user.role === 'SELLER' && req.user.merchant?.id) {
      const merchantId = req.user.merchant.id;
      returns = returns.filter((r) => {
        const items = Array.isArray(r.items) ? r.items : [];
        return items.some((i) => i.merchantId === merchantId);
      });
    }

    res.json(returns);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 4. PUT /api/returns/:returnId/resolve - Seller/Admin approves or rejects return
// ==========================================
router.put('/:returnId/resolve', protect, sellerOrAdmin, async (req, res) => {
  try {
    const { action, resolutionNote = '' } = req.body; // action: 'APPROVE' | 'REJECT' | 'COMPLETE'

    const returnRecord = await prisma.orderReturn.findUnique({
      where: { id: req.params.returnId },
      include: {
        order: {
          include: {
            user: { select: { id: true, name: true, email: true, walletBalance: true } },
          },
        },
      },
    });

    if (!returnRecord) {
      return res.status(404).json({ message: 'Return request not found' });
    }

    const { order } = returnRecord;
    const trackingEvents = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];

    if (action === 'APPROVE') {
      // 1. Credit refund to customer wallet or mark approved
      const refundAmount = returnRecord.refundAmount;

      const [updatedReturn, updatedOrder, updatedUser] = await prisma.$transaction(async (tx) => {
        // Increment wallet balance
        const userAfterCredit = await tx.user.update({
          where: { id: order.userId },
          data: { walletBalance: { increment: refundAmount } },
        });

        // Record wallet ledger transaction
        await tx.walletTransaction.create({
          data: {
            userId: order.userId,
            amount: refundAmount,
            type: 'REFUND',
            description: `Refund for RMA #${returnRecord.returnNumber} (Order #${order.orderNumber})`,
            referenceId: returnRecord.id,
          },
        });

        trackingEvents.push({
          status: 'RETURNED',
          title: 'Return Approved & Refund Credited',
          description: resolutionNote || `Merchant approved return. ₹${refundAmount.toFixed(2)} refunded directly to LUXE Store Credit Wallet.`,
          location: 'Merchant Returns Operations',
          timestamp: new Date().toISOString(),
        });

        const orderUpdated = await tx.order.update({
          where: { id: order.id },
          data: {
            status: 'RETURNED',
            paymentStatus: 'REFUNDED',
            trackingEvents,
          },
        });

        const retUpdated = await tx.orderReturn.update({
          where: { id: returnRecord.id },
          data: {
            status: 'COMPLETED',
            resolutionNote: resolutionNote || 'Return approved and full refund credited to customer store credit wallet.',
            resolvedAt: new Date(),
          },
        });

        return [retUpdated, orderUpdated, userAfterCredit];
      });

      // Notify customer
      await prisma.notification.create({
        data: {
          userId: order.userId,
          title: `💳 ₹${refundAmount.toFixed(2)} Refund Credited to Wallet!`,
          message: `Your return for Order #${order.orderNumber} (RMA #${returnRecord.returnNumber}) was approved. ₹${refundAmount.toFixed(2)} is now in your LUXE Wallet.`,
          type: 'WALLET',
          link: '/profile?tab=wallet',
        },
      }).catch(() => {});

      return res.json({
        success: true,
        message: `Return approved. ₹${refundAmount.toFixed(2)} successfully refunded to customer's LUXE Wallet.`,
        returnRecord: updatedReturn,
        order: updatedOrder,
        newWalletBalance: updatedUser.walletBalance,
      });
    } else if (action === 'REJECT') {
      trackingEvents.push({
        status: 'DELIVERED',
        title: 'Return Request Declined',
        description: resolutionNote || 'Return request did not meet return policy criteria.',
        location: 'Merchant Operations',
        timestamp: new Date().toISOString(),
      });

      const [updatedReturn, updatedOrder] = await prisma.$transaction([
        prisma.orderReturn.update({
          where: { id: returnRecord.id },
          data: {
            status: 'REJECTED',
            resolutionNote: resolutionNote || 'Return request declined by merchant.',
            resolvedAt: new Date(),
          },
        }),
        prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'DELIVERED', // Reverts to delivered
            trackingEvents,
          },
        }),
      ]);

      // Notify customer
      await prisma.notification.create({
        data: {
          userId: order.userId,
          title: `⚠️ Return Request Declined (#${returnRecord.returnNumber})`,
          message: `Merchant declined return for Order #${order.orderNumber}: "${resolutionNote || 'Items do not qualify for return.'}"`,
          type: 'ORDER',
          link: `/orders/${order.id}`,
        },
      }).catch(() => {});

      return res.json({
        success: true,
        message: 'Return request declined',
        returnRecord: updatedReturn,
        order: updatedOrder,
      });
    } else {
      return res.status(400).json({ message: 'Invalid action. Must be APPROVE or REJECT' });
    }
  } catch (err) {
    console.error('Error resolving return:', err);
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 5. GET /api/returns/:returnId/label - Printable Return Shipping Label & Voucher
// ==========================================
router.get('/:returnId/label', protect, async (req, res) => {
  try {
    const returnRecord = await prisma.orderReturn.findUnique({
      where: { id: req.params.returnId },
      include: {
        order: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!returnRecord) return res.status(404).json({ message: 'Return record not found' });

    const isOwner = returnRecord.userId === req.user.id;
    const isStaff = req.user.role === 'ADMIN' || req.user.role === 'SELLER';
    if (!isOwner && !isStaff) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const labelData = {
      rmaNumber: returnRecord.returnNumber,
      orderNumber: returnRecord.order.orderNumber,
      carrier: returnRecord.returnCarrier,
      trackingNumber: returnRecord.returnTracking,
      customerName: returnRecord.order.user.name,
      customerAddress: returnRecord.pickupAddress || returnRecord.order.shippingAddress,
      returnDestination: {
        facility: 'LUXE Central Logistics & Inspection Depot',
        address: '450 Haute Couture Blvd, Ste 1200',
        city: 'New York',
        state: 'NY',
        zip: '10001',
        country: 'United States',
        dock: 'Gate 4 - RMA Inbound',
      },
      items: returnRecord.items,
      refundAmount: returnRecord.refundAmount,
      barcodePayload: `RMA*${returnRecord.returnNumber}*${returnRecord.returnTracking}`,
      instructions: [
        'Place item(s) securely in original luxury packaging with tags intact.',
        'Affix this prepaid label prominently to the outside of the return shipping box.',
        'Drop off at any authorized LUXE Express Prime depot or hand to scheduled pickup agent.',
        'Instant store credit refund will be disbursed upon merchant verification.',
      ],
    };

    res.json(labelData);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
