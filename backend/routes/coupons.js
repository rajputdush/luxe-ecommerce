import express from 'express';
import prisma from '../prisma.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Helper to seed default luxury coupons if none exist
async function ensureDefaultCoupons() {
  try {
    const count = await prisma.coupon.count();
    if (count === 0) {
      const now = new Date();
      const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      const flashSaleEnd = new Date(now.getTime() + 18 * 60 * 60 * 1000 + 42 * 60 * 1000); // 18h 42m

      await prisma.coupon.createMany({
        data: [
          {
            code: 'LUXE15',
            title: '15% Off Winter Soirée',
            description: 'Exclusive 15% VIP discount on purchases over ₹100.',
            couponType: 'PERCENTAGE',
            discountValue: 15,
            minOrderValue: 100,
            maxDiscount: 150,
            isFeatured: true,
            isActive: true,
            startsAt: now,
            expiresAt: flashSaleEnd,
          },
          {
            code: 'WELCOME50',
            title: '₹50 Off Welcome Reward',
            description: 'Flat ₹50 off your luxury order over ₹250.',
            couponType: 'FLAT',
            discountValue: 50,
            minOrderValue: 250,
            isFeatured: true,
            isActive: true,
            startsAt: now,
            expiresAt: nextMonth,
          },
          {
            code: 'FREESHIP',
            title: 'Complimentary Express Courier',
            description: 'Waive the ₹9.99 premium courier shipping charge on any order.',
            couponType: 'FREE_SHIPPING',
            discountValue: 0,
            minOrderValue: 0,
            isFeatured: true,
            isActive: true,
            startsAt: now,
            expiresAt: nextMonth,
          },
          {
            code: 'VIP20',
            title: '20% High-Jewelry & Atelier',
            description: 'Save 20% on premier curated lifestyle selections over ₹300.',
            couponType: 'PERCENTAGE',
            discountValue: 20,
            minOrderValue: 300,
            maxDiscount: 250,
            isFeatured: false,
            isActive: true,
            startsAt: now,
            expiresAt: nextMonth,
          },
        ],
      });
      console.log('✔ Initialized default luxury coupons (LUXE15, WELCOME50, FREESHIP, VIP20)');
    }
  } catch (err) {
    console.error('Error seeding coupons:', err);
  }
}

// Ensure seeded on module load
ensureDefaultCoupons();

// ==========================================
// 1. GET /api/coupons/available - Public list of available coupons
// ==========================================
router.get('/available', async (req, res) => {
  try {
    await ensureDefaultCoupons();
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: [{ isFeatured: 'desc' }, { discountValue: 'desc' }],
    });

    res.json(coupons);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 2. GET /api/coupons/flash-sale - Active Flash Sale Campaign Banner
// ==========================================
router.get('/flash-sale', async (req, res) => {
  try {
    await ensureDefaultCoupons();
    const now = new Date();
    const featuredCoupon = await prisma.coupon.findFirst({
      where: {
        code: 'LUXE15',
        isActive: true,
      },
    });

    const expiresAt = featuredCoupon?.expiresAt || new Date(now.getTime() + 18 * 60 * 60 * 1000);

    res.json({
      active: true,
      code: featuredCoupon?.code || 'LUXE15',
      title: 'LUXE PRIVATE SALON SALE',
      highlight: '15% OFF ORDERS OVER ₹100',
      subtitle: 'Use code LUXE15 at checkout. Complimentary worldwide courier included.',
      expiresAt,
      discountValue: featuredCoupon?.discountValue || 15,
      minOrderValue: featuredCoupon?.minOrderValue || 100,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 3. POST /api/coupons/validate - Validate & Calculate Savings
// ==========================================
router.post('/validate', async (req, res) => {
  try {
    const { code, cartSubtotal = 0, shippingCost = 9.99 } = req.body;

    if (!code || typeof code !== 'string') {
      return res.status(400).json({ valid: false, message: 'Please enter a coupon code' });
    }

    const cleanCode = code.trim().toUpperCase();
    const now = new Date();

    const coupon = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });

    if (!coupon || !coupon.isActive) {
      return res.status(404).json({ valid: false, message: `Promo code "${cleanCode}" is invalid or expired` });
    }

    if (coupon.startsAt && coupon.startsAt > now) {
      return res.status(400).json({ valid: false, message: `Promo code "${cleanCode}" has not started yet` });
    }

    if (coupon.expiresAt && coupon.expiresAt < now) {
      return res.status(400).json({ valid: false, message: `Promo code "${cleanCode}" has expired` });
    }

    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ valid: false, message: `Promo code "${cleanCode}" has reached its maximum redemptions` });
    }

    const subtotal = parseFloat(cartSubtotal) || 0;
    if (subtotal < coupon.minOrderValue) {
      return res.status(400).json({
        valid: false,
        message: `Order subtotal must be at least ₹${coupon.minOrderValue.toFixed(2)} to use "${cleanCode}". Add ₹${(coupon.minOrderValue - subtotal).toFixed(2)} more to qualify.`,
      });
    }

    let discountAmount = 0;
    let freeShipping = false;

    if (coupon.couponType === 'PERCENTAGE') {
      let rawDiscount = (subtotal * coupon.discountValue) / 100;
      if (coupon.maxDiscount && rawDiscount > coupon.maxDiscount) {
        rawDiscount = coupon.maxDiscount;
      }
      discountAmount = Math.min(rawDiscount, subtotal);
    } else if (coupon.couponType === 'FLAT') {
      discountAmount = Math.min(coupon.discountValue, subtotal);
    } else if (coupon.couponType === 'FREE_SHIPPING') {
      freeShipping = true;
      discountAmount = 0;
    }

    discountAmount = parseFloat(discountAmount.toFixed(2));

    const successMsg = freeShipping
      ? `Coupon "${cleanCode}" applied! Free Express Courier unlocked.`
      : `Coupon "${cleanCode}" applied! You saved ₹${discountAmount.toFixed(2)}.`;

    res.json({
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        title: coupon.title,
        description: coupon.description,
        couponType: coupon.couponType,
        discountValue: coupon.discountValue,
      },
      discountAmount,
      freeShipping,
      message: successMsg,
    });
  } catch (err) {
    console.error('Error validating coupon:', err);
    res.status(500).json({ valid: false, message: err.message });
  }
});

// ==========================================
// 4. POST /api/coupons - Admin create new coupon
// ==========================================
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const {
      code,
      title,
      description = '',
      couponType = 'PERCENTAGE',
      discountValue,
      minOrderValue = 0,
      maxDiscount,
      usageLimit,
      expiresAt,
      isFeatured = false,
    } = req.body;

    if (!code || !title || discountValue === undefined) {
      return res.status(400).json({ message: 'Code, title, and discount value are required' });
    }

    const cleanCode = code.trim().toUpperCase();

    const created = await prisma.coupon.create({
      data: {
        code: cleanCode,
        title,
        description,
        couponType,
        discountValue: parseFloat(discountValue),
        minOrderValue: parseFloat(minOrderValue) || 0,
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null,
        usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isFeatured: Boolean(isFeatured),
      },
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
