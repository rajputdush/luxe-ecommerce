import express from 'express';
import prisma from '../prisma.js';
import { protect, sellerOrAdmin, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/merchants - List active merchants
router.get('/', async (req, res) => {
  try {
    const merchants = await prisma.merchant.findMany({
      where: { status: 'APPROVED' },
      select: {
        id: true,
        businessName: true,
        slug: true,
        description: true,
        logo: true,
        commissionRate: true,
        _count: { select: { products: true } },
      },
    });
    res.json(merchants);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/merchants/admin/payouts - Master list of all wire payouts for Admin Approval
router.get('/admin/payouts', protect, adminOnly, async (req, res) => {
  try {
    const allMerchants = await prisma.merchant.findMany({
      select: { id: true, businessName: true, slug: true, phone: true, user: { select: { email: true } } },
    });
    const merchantMap = new Map(allMerchants.map((m) => [m.id, m]));

    // Initialize or gather payouts
    allMerchants.forEach((m) => getMerchantPayouts(m.id));

    const combinedPayouts = [];
    merchantPayoutsStore.forEach((list, merchantId) => {
      const merchantInfo = merchantMap.get(merchantId);
      list.forEach((p) => {
        combinedPayouts.push({
          ...p,
          merchantName: merchantInfo?.businessName || 'LUXE Merchant Partner',
          merchantSlug: merchantInfo?.slug || '',
          merchantEmail: merchantInfo?.user?.email || '',
        });
      });
    });

    combinedPayouts.sort((a, b) => new Date(b.processedAt) - new Date(a.processedAt));
    res.json(combinedPayouts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/merchants/admin/payouts/:id/status - Approve or reject wire payout
router.put('/admin/payouts/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body; // 'PROCESSED' | 'REJECTED'

    let targetPayout = null;
    let targetMerchantId = null;

    merchantPayoutsStore.forEach((list, mId) => {
      const found = list.find((p) => p.id === id);
      if (found) {
        targetPayout = found;
        targetMerchantId = mId;
      }
    });

    if (!targetPayout) {
      return res.status(404).json({ message: 'Payout request not found' });
    }

    targetPayout.status = status;
    targetPayout.adminNote = note || undefined;
    targetPayout.reviewedAt = new Date().toISOString();

    // Notify merchant user
    const merchant = await prisma.merchant.findUnique({
      where: { id: targetMerchantId },
      select: { userId: true, businessName: true },
    });

    if (merchant) {
      await prisma.notification.create({
        data: {
          userId: merchant.userId,
          title: `Wire Payout ${status === 'PROCESSED' ? 'Approved & Settled' : 'Action Required'}: ${targetPayout.id}`,
          message: status === 'PROCESSED'
            ? `Your wire payout of $${Number(targetPayout.amount).toFixed(2)} to ${targetPayout.bankName} has been approved and cleared by LUXE Treasury.`
            : `Your wire payout of $${Number(targetPayout.amount).toFixed(2)} was held for review: ${note || 'Please verify routing numbers.'}`,
          type: 'SYSTEM',
        },
      }).catch(() => {});
    }

    res.json({
      success: true,
      message: `Payout ${targetPayout.id} status updated to ${status}`,
      payout: targetPayout,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/merchants/admin/financials - Enterprise marketplace profit & loss statement
router.get('/admin/financials', protect, adminOnly, async (req, res) => {
  try {
    const [orders, orderItems] = await Promise.all([
      prisma.order.findMany({ select: { total: true, status: true, isOtpVerified: true, createdAt: true } }),
      prisma.orderItem.findMany({
        select: {
          price: true,
          quantity: true,
          merchantId: true,
          merchant: { select: { commissionRate: true, businessName: true } },
          order: { select: { status: true, isOtpVerified: true } },
        },
      }),
    ]);

    let totalGMV = 0;
    let totalPlatformCommission = 0;
    let totalProcessingFees = 0;
    let inEscrowGMV = 0;
    let settledGMV = 0;

    orderItems.forEach((item) => {
      const gross = Number(item.price) * item.quantity;
      const rate = item.merchant?.commissionRate || 10.0;
      const fee = (gross * rate) / 100;
      const processing = gross * 0.02;

      totalGMV += gross;
      totalPlatformCommission += fee;
      totalProcessingFees += processing;

      if (item.order?.status === 'DELIVERED') {
        settledGMV += gross;
      } else if (item.order?.status !== 'CANCELLED' && item.order?.status !== 'RETURNED') {
        inEscrowGMV += gross;
      }
    });

    // Gather total payouts disbursed across all merchants
    let totalWireDisbursed = 0;
    merchantPayoutsStore.forEach((list) => {
      list.forEach((p) => {
        if (p.status === 'PROCESSED') totalWireDisbursed += p.amount;
      });
    });

    const netAdminProfit = totalPlatformCommission - totalProcessingFees;

    res.json({
      totalGMV: Number(totalGMV.toFixed(2)),
      totalPlatformCommission: Number(totalPlatformCommission.toFixed(2)),
      totalProcessingFees: Number(totalProcessingFees.toFixed(2)),
      netAdminProfit: Number(netAdminProfit.toFixed(2)),
      settledGMV: Number(settledGMV.toFixed(2)),
      inEscrowGMV: Number(inEscrowGMV.toFixed(2)),
      totalWireDisbursed: Number(totalWireDisbursed.toFixed(2)),
      totalOrdersCount: orders.length,
      otpVerifiedCount: orders.filter((o) => o.isOtpVerified).length,
      deliverySuccessRate: orders.length > 0
        ? Math.round((orders.filter((o) => o.status === 'DELIVERED').length / orders.length) * 100)
        : 100,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/merchants/admin/all - List all merchants for Admin
router.get('/admin/all', protect, adminOnly, async (req, res) => {
  try {
    const merchants = await prisma.merchant.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { products: true, orderItems: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(merchants);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/merchants/:id/status - Update merchant status & commission (Admin only)
router.put('/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status, commissionRate } = req.body;
    const updated = await prisma.merchant.update({
      where: { id: req.params.id },
      data: {
        ...(status && { status }),
        ...(commissionRate !== undefined && { commissionRate: parseFloat(commissionRate) }),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { products: true, orderItems: true } },
      },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/merchants/:slug - Merchant store view
router.get('/:slug', async (req, res) => {
  try {
    const merchant = await prisma.merchant.findUnique({
      where: { slug: req.params.slug },
      include: {
        products: {
          include: {
            variants: { include: { inventory: true } },
          },
        },
      },
    });

    if (!merchant) return res.status(404).json({ message: 'Merchant store not found' });
    res.json(merchant);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/merchants/register - Register as seller
router.post('/register', protect, async (req, res) => {
  try {
    const { businessName, description, logo } = req.body;
    if (!businessName) return res.status(400).json({ message: 'Business name is required' });

    const existingMerchant = await prisma.merchant.findUnique({
      where: { userId: req.user.id },
    });
    if (existingMerchant) {
      return res.status(400).json({ message: 'User already has a registered merchant store' });
    }

    const slug = businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const merchant = await prisma.$transaction(async (tx) => {
      // Upgrade user role to SELLER
      await tx.user.update({
        where: { id: req.user.id },
        data: { role: 'SELLER' },
      });

      return tx.merchant.create({
        data: {
          userId: req.user.id,
          businessName,
          slug: `${slug}-${Math.random().toString(36).slice(2, 6)}`,
          description,
          logo: logo || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=120',
          status: 'PENDING',
        },
      });
    });

    res.status(201).json(merchant);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/merchants/my/dashboard - Seller stats
router.get('/my/dashboard', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const [productsCount, orderItems] = await Promise.all([
      prisma.product.count({ where: { merchantId } }),
      prisma.orderItem.findMany({
        where: { merchantId },
        include: { order: true },
      }),
    ]);

    const totalSoldUnits = orderItems.reduce((acc, i) => acc + i.quantity, 0);
    const grossRevenue = orderItems.reduce((acc, i) => acc + i.price * i.quantity, 0);
    const platformCommission = grossRevenue * ((req.user.merchant.commissionRate || 10) / 100);
    const netPayout = grossRevenue - platformCommission;

    res.json({
      merchant: req.user.merchant,
      productsCount,
      totalOrders: new Set(orderItems.map((i) => i.orderId)).size,
      totalSoldUnits,
      grossRevenue: parseFloat(grossRevenue.toFixed(2)),
      platformCommission: parseFloat(platformCommission.toFixed(2)),
      netPayout: parseFloat(netPayout.toFixed(2)),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/merchants/my/settings - Update seller store settings
router.put('/my/settings', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const { businessName, description, logo, banner, phone, supportEmail, returnPolicy } = req.body;

    const updated = await prisma.merchant.update({
      where: { id: merchantId },
      data: {
        ...(businessName && { businessName }),
        ...(description !== undefined && { description }),
        ...(logo !== undefined && { logo }),
        ...(banner !== undefined && { banner }),
        ...(phone !== undefined && { phone }),
        ...(supportEmail !== undefined && { supportEmail }),
        ...(returnPolicy !== undefined && { returnPolicy }),
      },
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/merchants/my/store - Close / Delete seller store
router.delete('/my/store', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    await prisma.$transaction(async (tx) => {
      // Revert user role to CUSTOMER
      await tx.user.update({
        where: { id: req.user.id },
        data: { role: 'CUSTOMER' },
      });
      // Delete merchant profile (cascades products)
      await tx.merchant.delete({
        where: { id: merchantId },
      });
    });

    res.json({ message: 'Merchant store closed and account reverted to standard customer' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ========================================================
// MULTI-SELLER MARKETPLACE OFFERS & REPRICER ENGINE
// ========================================================

// GET /api/merchants/my/offers - List all competitive offers created by this merchant
router.get('/my/offers', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const offers = await prisma.sellerOffer.findMany({
      where: { sellerId: merchantId },
      include: {
        variant: {
          include: {
            product: {
              select: { id: true, name: true, images: true, category: true, brand: true },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // For each offer, determine current winning Buy Box price and competitor count
    const enrichedOffers = await Promise.all(
      offers.map(async (offer) => {
        const winningOffer = await prisma.sellerOffer.findFirst({
          where: {
            variantId: offer.variantId,
            isActive: true,
            stock: { gt: 0 },
          },
          orderBy: { basePrice: 'asc' },
        });

        const totalCompetitors = await prisma.sellerOffer.count({
          where: {
            variantId: offer.variantId,
            isActive: true,
            stock: { gt: 0 },
          },
        });

        const buyBoxPrice = winningOffer ? Number(winningOffer.basePrice) : null;
        const myPrice = Number(offer.basePrice);
        const isBuyBoxWinner = winningOffer ? winningOffer.id === offer.id : false;

        return {
          id: offer.id,
          variantId: offer.variantId,
          variantTitle: offer.variant?.title || 'Standard',
          sku: offer.variant?.sku || '',
          productId: offer.variant?.product?.id,
          productName: offer.variant?.product?.name || 'Catalog Item',
          productBrand: offer.variant?.product?.brand || '',
          productCategory: offer.variant?.product?.category || '',
          productImage:
            offer.variant?.images?.[0] ||
            offer.variant?.product?.images?.[0] ||
            'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=200',
          basePrice: myPrice,
          stock: offer.stock,
          fulfillmentType: offer.fulfillmentType,
          isActive: offer.isActive,
          isBuyBoxWinner,
          buyBoxPrice,
          priceDifference: buyBoxPrice !== null ? parseFloat((myPrice - buyBoxPrice).toFixed(2)) : 0,
          totalCompetitors,
          createdAt: offer.createdAt,
          updatedAt: offer.updatedAt,
        };
      })
    );

    res.json(enrichedOffers);
  } catch (err) {
    console.error('Error fetching seller offers:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/merchants/my/offers - Attach or update a listing offer for an existing product SKU
router.post('/my/offers', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const { variantId, basePrice, stock = 10, fulfillmentType = 'WAREHOUSE', isActive = true } = req.body;

    if (!variantId || !basePrice || Number(basePrice) <= 0) {
      return res.status(400).json({ message: 'Valid variantId and positive basePrice are required.' });
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });

    if (!variant) {
      return res.status(404).json({ message: 'Product variant not found in catalog.' });
    }

    // Check if offer already exists for this merchant and variant
    const existingOffer = await prisma.sellerOffer.findFirst({
      where: {
        variantId,
        sellerId: merchantId,
      },
    });

    let savedOffer;
    if (existingOffer) {
      savedOffer = await prisma.sellerOffer.update({
        where: { id: existingOffer.id },
        data: {
          basePrice: Number(basePrice),
          stock: parseInt(stock, 10),
          fulfillmentType: fulfillmentType === 'DIRECT' ? 'DIRECT' : 'WAREHOUSE',
          isActive: Boolean(isActive),
        },
      });
    } else {
      savedOffer = await prisma.sellerOffer.create({
        data: {
          variantId,
          sellerId: merchantId,
          basePrice: Number(basePrice),
          stock: parseInt(stock, 10),
          fulfillmentType: fulfillmentType === 'DIRECT' ? 'DIRECT' : 'WAREHOUSE',
          isActive: Boolean(isActive),
        },
      });
    }

    res.status(201).json({
      success: true,
      message: existingOffer ? 'Listing offer updated successfully!' : 'Offer listed on marketplace catalog!',
      data: {
        ...savedOffer,
        basePrice: Number(savedOffer.basePrice),
      },
    });
  } catch (err) {
    console.error('Error saving seller offer:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/merchants/my/offers/:id - Update price, stock, or status on an existing offer
router.put('/my/offers/:id', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const offer = await prisma.sellerOffer.findUnique({
      where: { id: req.params.id },
      include: { variant: { select: { productId: true } } },
    });

    if (!offer || offer.sellerId !== merchantId) {
      return res.status(404).json({ message: 'Offer not found or unauthorized' });
    }

    const { basePrice, stock, fulfillmentType, isActive } = req.body;
    const numStock = stock !== undefined ? parseInt(stock, 10) : undefined;

    const updated = await prisma.sellerOffer.update({
      where: { id: offer.id },
      data: {
        ...(basePrice !== undefined && { basePrice: Number(basePrice) }),
        ...(numStock !== undefined && { stock: numStock }),
        ...(fulfillmentType !== undefined && { fulfillmentType: fulfillmentType === 'DIRECT' ? 'DIRECT' : 'WAREHOUSE' }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    // Synchronize variant warehouse inventory with offer stock
    if (numStock !== undefined) {
      await prisma.inventory.upsert({
        where: { variantId: offer.variantId },
        update: { stock: numStock },
        create: { variantId: offer.variantId, stock: numStock },
      });
    }

    // If stock was replenished (> 0), automatically notify waitlisted buyers
    if (numStock !== undefined && numStock > 0 && offer.variant?.productId) {
      try {
        const prod = await prisma.product.findUnique({ where: { id: offer.variant.productId } });
        if (prod) {
          const waitlisted = await prisma.productAlert.findMany({
            where: { productId: prod.id, alertType: 'BACK_IN_STOCK', isActive: true },
          });

          for (const sub of waitlisted) {
            await prisma.notification.create({
              data: {
                userId: sub.userId,
                title: `Back in Stock: ${prod.name}`,
                message: `Replenishment Alert: "${prod.name}" has returned to inventory (${numStock} units available). Secure your piece now.`,
                type: 'ALERT',
                link: `/products/${prod.id}`,
              },
            }).catch(() => {});
          }

          if (waitlisted.length > 0) {
            await prisma.productAlert.updateMany({
              where: { productId: prod.id, alertType: 'BACK_IN_STOCK', isActive: true },
              data: { isActive: false },
            });
          }
        }
      } catch (errAlert) {
        console.warn('Restock auto-alert error:', errAlert.message);
      }
    }

    res.json({
      success: true,
      message: 'Offer updated successfully!',
      data: {
        ...updated,
        basePrice: Number(updated.basePrice),
      },
    });
  } catch (err) {
    console.error('Error updating offer:', err);
    res.status(500).json({ message: err.message });
  }
});

// Store recent payout records in-memory per merchant
const merchantPayoutsStore = new Map();

// Helper to get or init payouts for merchant
function getMerchantPayouts(merchantId) {
  if (!merchantPayoutsStore.has(merchantId)) {
    // Seed with an initial historical settlement disbursement for realistic reporting
    merchantPayoutsStore.set(merchantId, [
      {
        id: `LXE-PAY-${Date.now().toString().slice(-6)}-901`,
        merchantId,
        amount: 850.0,
        bankName: 'JP Morgan Chase Private Client',
        accountMask: '9842',
        routingNumber: '021000021',
        transferMethod: 'Fedwire Instant',
        status: 'PROCESSED',
        processedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        estimatedArrival: 'Settled',
      },
    ]);
  }
  return merchantPayoutsStore.get(merchantId);
}

// GET /api/merchants/my/settlements - Comprehensive ledger and commission breakdown
router.get('/my/settlements', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const commissionRate = req.user.merchant?.commissionRate || 10.0;
    const processingFeeRate = 2.0; // 2% payment processing fee

    const orderItems = await prisma.orderItem.findMany({
      where: { merchantId },
      include: {
        order: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const ledger = orderItems.map((item) => {
      const gross = Number(item.price) * item.quantity;
      const platformFee = Number(((gross * commissionRate) / 100).toFixed(2));
      const processingFee = Number(((gross * (processingFeeRate / 100))).toFixed(2));
      const net = Number((gross - platformFee - processingFee).toFixed(2));

      const isDelivered = item.order?.status === 'DELIVERED';
      const isReversed = item.order?.status === 'CANCELLED' || item.order?.status === 'RETURNED';
      const status = isReversed ? 'REVERSED' : isDelivered ? 'SETTLED' : 'IN_ESCROW';

      return {
        id: item.id,
        orderId: item.orderId,
        orderNumber: item.order?.orderNumber || `LX-${item.orderId.slice(-6)}`,
        createdAt: item.order?.createdAt || item.createdAt,
        productName: item.name || 'Luxury Marketplace Piece',
        productImage: item.image || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100',
        quantity: item.quantity,
        unitPrice: Number(item.price),
        grossAmount: gross,
        commissionFee: platformFee,
        commissionRate,
        processingFee,
        netProceeds: net,
        orderStatus: item.order?.status || 'CONFIRMED',
        settlementStatus: status,
        isOtpVerified: item.order?.isOtpVerified || false,
      };
    });

    const payouts = getMerchantPayouts(merchantId);
    const totalDisbursed = payouts.reduce((sum, p) => sum + (p.status === 'PROCESSED' ? p.amount : 0), 0);

    const grossRevenue = ledger.reduce((sum, row) => sum + row.grossAmount, 0);
    const totalCommissionFees = ledger.reduce((sum, row) => sum + row.commissionFee, 0);
    const totalProcessingFees = ledger.reduce((sum, row) => sum + row.processingFee, 0);
    const netEarningsLifetime = ledger.reduce((sum, row) => (row.settlementStatus !== 'REVERSED' ? sum + row.netProceeds : sum), 0);

    const inEscrowBalance = ledger
      .filter((row) => row.settlementStatus === 'IN_ESCROW')
      .reduce((sum, row) => sum + row.netProceeds, 0);

    const lifetimeSettled = ledger
      .filter((row) => row.settlementStatus === 'SETTLED')
      .reduce((sum, row) => sum + row.netProceeds, 0);

    const availableForPayout = Math.max(0, lifetimeSettled - totalDisbursed);

    res.json({
      metrics: {
        grossRevenue: Number(grossRevenue.toFixed(2)),
        commissionRate,
        totalCommissionFees: Number(totalCommissionFees.toFixed(2)),
        totalProcessingFees: Number(totalProcessingFees.toFixed(2)),
        netEarningsLifetime: Number(netEarningsLifetime.toFixed(2)),
        inEscrowBalance: Number(inEscrowBalance.toFixed(2)),
        lifetimeSettled: Number(lifetimeSettled.toFixed(2)),
        totalDisbursed: Number(totalDisbursed.toFixed(2)),
        availableForPayout: Number(availableForPayout.toFixed(2)),
      },
      ledger,
      payoutHistory: payouts,
    });
  } catch (err) {
    console.error('Error fetching settlements:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/merchants/my/payouts/request - Request funds disbursement
router.post('/my/payouts/request', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const { amount, bankName, accountNumber, routingNumber, transferMethod } = req.body;
    const numAmount = parseFloat(amount);

    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({ message: 'Invalid payout amount' });
    }
    if (!bankName || !accountNumber) {
      return res.status(400).json({ message: 'Bank name and account number are required' });
    }

    const payouts = getMerchantPayouts(merchantId);
    const payoutRecord = {
      id: `LXE-PAY-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
      merchantId,
      amount: numAmount,
      bankName: bankName.trim(),
      accountMask: accountNumber.replace(/\s/g, '').slice(-4) || '••••',
      routingNumber: routingNumber || '021000021',
      transferMethod: transferMethod || 'Fedwire Instant',
      status: 'PROCESSED',
      processedAt: new Date().toISOString(),
      estimatedArrival: 'Same-day Settlement / Completed',
    };

    payouts.unshift(payoutRecord);

    // Create notification alert for seller
    try {
      await prisma.notification.create({
        data: {
          userId: req.user.id,
          title: `Settlement Disbursement Processed: $${numAmount.toFixed(2)}`,
          message: `Your disbursement of $${numAmount.toFixed(2)} via ${payoutRecord.transferMethod} to ${payoutRecord.bankName} (•••• ${payoutRecord.accountMask}) has been initiated. Ref: ${payoutRecord.id}.`,
          type: 'SYSTEM',
          isRead: false,
        },
      });
    } catch (notifErr) {
      console.warn('Could not create payout notification:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      message: `Disbursement of $${numAmount.toFixed(2)} to ${bankName} initiated successfully!`,
      payout: payoutRecord,
    });
  } catch (err) {
    console.error('Error processing payout request:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/merchants/my/offers/:id - Remove listing offer
router.delete('/my/offers/:id', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchantId = req.user.merchant?.id;
    if (!merchantId) return res.status(404).json({ message: 'No merchant profile associated' });

    const offer = await prisma.sellerOffer.findUnique({
      where: { id: req.params.id },
    });

    if (!offer || offer.sellerId !== merchantId) {
      return res.status(404).json({ message: 'Offer not found or unauthorized' });
    }

    await prisma.sellerOffer.delete({
      where: { id: offer.id },
    });

    res.json({ success: true, message: 'Offer removed from catalog' });
  } catch (err) {
    console.error('Error deleting offer:', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
