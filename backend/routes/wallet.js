import express from 'express';
import { prisma } from '../prisma.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// ========================================================
// GET: Current user wallet balance and transaction ledger
// GET /api/wallet/balance
// ========================================================
router.get('/balance', protect, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, walletBalance: true },
    });

    const transactions = await prisma.walletTransaction.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json({
      balance: user?.walletBalance || 0,
      transactions,
    });
  } catch (err) {
    console.error('Error fetching wallet balance:', err);
    res.status(500).json({ error: 'Failed to retrieve wallet details.' });
  }
});

// ========================================================
// POST: Redeem a Gift Card / Store Credit Voucher
// POST /api/wallet/redeem
// ========================================================
router.post('/redeem', protect, async (req, res) => {
  try {
    const { code } = req.body;

    if (!code || !code.trim()) {
      return res.status(400).json({ error: 'Please provide a valid gift card or voucher code.' });
    }

    const cleanCode = code.trim().toUpperCase();

    const giftCard = await prisma.giftCard.findUnique({
      where: { code: cleanCode },
    });

    if (!giftCard) {
      return res.status(404).json({ error: 'Invalid gift card code. Please check and try again.' });
    }

    if (giftCard.isRedeemed) {
      return res.status(400).json({
        error: `Gift card ${cleanCode} has already been redeemed on ${
          giftCard.redeemedAt
            ? new Date(giftCard.redeemedAt).toLocaleDateString()
            : 'a prior date'
        }.`,
      });
    }

    // Atomic transaction: mark card redeemed, credit user balance, log transaction
    const [updatedCard, updatedUser, transaction] = await prisma.$transaction([
      prisma.giftCard.update({
        where: { id: giftCard.id },
        data: {
          isRedeemed: true,
          redeemedBy: req.user.id,
          redeemedAt: new Date(),
        },
      }),
      prisma.user.update({
        where: { id: req.user.id },
        data: {
          walletBalance: { increment: giftCard.amount },
        },
      }),
      prisma.walletTransaction.create({
        data: {
          userId: req.user.id,
          amount: giftCard.amount,
          type: 'GIFT_CARD',
          description: `Redeemed Gift Card (${cleanCode})`,
          referenceId: giftCard.id,
        },
      }),
    ]);

    // Create Notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: `+₹${giftCard.amount.toFixed(2)} Store Credit Added!`,
        message: `Successfully redeemed gift card ${cleanCode}. New wallet balance: ₹${updatedUser.walletBalance.toFixed(2)}.`,
        type: 'WALLET',
        link: '/profile?tab=wallet',
      },
    }).catch(() => {});

    res.json({
      success: true,
      amount: giftCard.amount,
      newBalance: updatedUser.walletBalance,
      message: `Successfully credited ₹${giftCard.amount.toFixed(2)} to your LUXE Wallet!`,
      transaction,
    });
  } catch (err) {
    console.error('Error redeeming gift card:', err);
    res.status(500).json({ error: 'Failed to redeem gift card.' });
  }
});

// ========================================================
// GET: Customer VIP Tier & Loyalty Rewards Progression
// GET /api/wallet/vip-tier
// ========================================================
router.get('/vip-tier', protect, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        userId: req.user.id,
        status: { not: 'CANCELLED' },
      },
      select: { total: true, isOtpVerified: true, status: true },
    });

    const lifetimeSpend = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const deliveredSpend = orders
      .filter((o) => o.status === 'DELIVERED')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    let tierKey = 'SILVER';
    let tierName = 'Silver Sovereign';
    let cashbackRate = 0.02;
    let nextTierName = 'Gold Privilège';
    let nextTierTarget = 2500;
    let progressPercent = Math.min(100, Math.round((lifetimeSpend / 2500) * 100));

    if (lifetimeSpend >= 10000) {
      tierKey = 'BLACK_ONYX';
      tierName = 'Black Onyx Circle';
      cashbackRate = 0.08;
      nextTierName = 'Maximum Sovereign Tier';
      nextTierTarget = 10000;
      progressPercent = 100;
    } else if (lifetimeSpend >= 2500) {
      tierKey = 'GOLD';
      tierName = 'Gold Privilège';
      cashbackRate = 0.05;
      nextTierName = 'Black Onyx Circle';
      nextTierTarget = 10000;
      progressPercent = Math.min(100, Math.round(((lifetimeSpend - 2500) / 7500) * 100));
    }

    const perks = [
      {
        title: `${Math.round(cashbackRate * 100)}% Store Credit Cashback`,
        desc: 'Automatically credited to your LUXE Wallet on every verified delivery',
        active: true,
      },
      {
        title: 'Complimentary Serialized Authenticity Verification',
        desc: 'Archival PDF certificate & appraiser seal included with all orders',
        active: true,
      },
      {
        title: 'Complimentary White-Glove Courier Upgrades',
        desc: 'Priority air-ride climate-controlled logistics handling',
        active: tierKey === 'GOLD' || tierKey === 'BLACK_ONYX',
      },
      {
        title: 'Early 24-Hour Vault Drop Access',
        desc: 'Reserve limited allocations before public release',
        active: tierKey === 'GOLD' || tierKey === 'BLACK_ONYX',
      },
      {
        title: 'Dedicated 24/7 Personal Luxury Stylist',
        desc: 'Direct line to your bespoke private concierge advisor',
        active: tierKey === 'BLACK_ONYX',
      },
    ];

    res.json({
      tierKey,
      tierName,
      cashbackRate,
      cashbackPercent: Math.round(cashbackRate * 100),
      lifetimeSpend: parseFloat(lifetimeSpend.toFixed(2)),
      deliveredSpend: parseFloat(deliveredSpend.toFixed(2)),
      nextTierName,
      nextTierTarget,
      amountToNextTier: Math.max(0, parseFloat((nextTierTarget - lifetimeSpend).toFixed(2))),
      progressPercent,
      ordersCount: orders.length,
      perks,
    });
  } catch (err) {
    console.error('Error calculating VIP tier:', err);
    res.status(500).json({ error: 'Failed to retrieve VIP tier details.' });
  }
});

// ========================================================
// GET: Available test gift cards for testing
// GET /api/wallet/sample-codes
// ========================================================
router.get('/sample-codes', async (req, res) => {
  try {
    const cards = await prisma.giftCard.findMany({
      take: 6,
      orderBy: { amount: 'desc' },
      select: { code: true, amount: true, isRedeemed: true },
    });
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch gift card samples.' });
  }
});

export default router;
