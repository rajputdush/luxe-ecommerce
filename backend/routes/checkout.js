import express from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../prisma.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/checkout/admin/promotions
 * Returns all promotions for the Admin Manager (active & inactive)
 */
router.get('/admin/promotions', protect, adminOnly, async (req, res) => {
  try {
    const promotions = await prisma.promotion.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const formatted = promotions.map((p) => ({
      ...p,
      discountValue: Number(p.discountValue),
      maxDiscount: p.maxDiscount ? Number(p.maxDiscount) : null,
      minOrderValue: Number(p.minOrderValue),
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Error fetching admin promotions:', error);
    res.status(500).json({ message: 'Failed to fetch admin promotions' });
  }
});

/**
 * POST /api/checkout/admin/promotions
 * Create a new bank promotion
 */
router.post('/admin/promotions', protect, adminOnly, async (req, res) => {
  try {
    const {
      title,
      bankName,
      discountType,
      discountValue,
      maxDiscount,
      minOrderValue = 0,
      eligibleBins = [],
      startsAt,
      expiresAt,
      isActive = true,
    } = req.body;

    if (!title || !bankName || !discountType || discountValue === undefined) {
      return res.status(400).json({ message: 'Missing required promotion fields.' });
    }

    const cleanBins = Array.isArray(eligibleBins)
      ? eligibleBins.map((b) => String(b).trim()).filter(Boolean)
      : String(eligibleBins).split(',').map((b) => b.trim()).filter(Boolean);

    const newPromo = await prisma.promotion.create({
      data: {
        title,
        bankName,
        discountType: discountType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FLAT',
        discountValue: parseFloat(discountValue),
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null,
        minOrderValue: parseFloat(minOrderValue) || 0,
        eligibleBins: cleanBins,
        startsAt: startsAt ? new Date(startsAt) : new Date(),
        expiresAt: expiresAt ? new Date(expiresAt) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        isActive: Boolean(isActive),
      },
    });

    res.status(201).json({
      success: true,
      data: {
        ...newPromo,
        discountValue: Number(newPromo.discountValue),
        maxDiscount: newPromo.maxDiscount ? Number(newPromo.maxDiscount) : null,
        minOrderValue: Number(newPromo.minOrderValue),
      },
    });
  } catch (error) {
    console.error('Error creating promotion:', error);
    res.status(500).json({ message: error.message || 'Failed to create promotion' });
  }
});

/**
 * PUT /api/checkout/admin/promotions/:id
 * Update promotion details or toggle active status
 */
router.put('/admin/promotions/:id', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      bankName,
      discountType,
      discountValue,
      maxDiscount,
      minOrderValue,
      eligibleBins,
      startsAt,
      expiresAt,
      isActive,
    } = req.body;

    const dataToUpdate = {};
    if (title !== undefined) dataToUpdate.title = title;
    if (bankName !== undefined) dataToUpdate.bankName = bankName;
    if (discountType !== undefined) dataToUpdate.discountType = discountType;
    if (discountValue !== undefined) dataToUpdate.discountValue = parseFloat(discountValue);
    if (maxDiscount !== undefined) dataToUpdate.maxDiscount = maxDiscount ? parseFloat(maxDiscount) : null;
    if (minOrderValue !== undefined) dataToUpdate.minOrderValue = parseFloat(minOrderValue);
    if (eligibleBins !== undefined) {
      dataToUpdate.eligibleBins = Array.isArray(eligibleBins)
        ? eligibleBins.map((b) => String(b).trim()).filter(Boolean)
        : String(eligibleBins).split(',').map((b) => b.trim()).filter(Boolean);
    }
    if (startsAt !== undefined) dataToUpdate.startsAt = new Date(startsAt);
    if (expiresAt !== undefined) dataToUpdate.expiresAt = new Date(expiresAt);
    if (isActive !== undefined) dataToUpdate.isActive = Boolean(isActive);

    const updated = await prisma.promotion.update({
      where: { id },
      data: dataToUpdate,
    });

    res.json({
      success: true,
      data: {
        ...updated,
        discountValue: Number(updated.discountValue),
        maxDiscount: updated.maxDiscount ? Number(updated.maxDiscount) : null,
        minOrderValue: Number(updated.minOrderValue),
      },
    });
  } catch (error) {
    console.error('Error updating promotion:', error);
    res.status(500).json({ message: error.message || 'Failed to update promotion' });
  }
});

/**
 * DELETE /api/checkout/admin/promotions/:id
 * Delete a promotion
 */
router.delete('/admin/promotions/:id', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.promotion.delete({ where: { id } });
    res.json({ success: true, message: 'Promotion deleted successfully.' });
  } catch (error) {
    console.error('Error deleting promotion:', error);
    res.status(500).json({ message: 'Failed to delete promotion' });
  }
});

/**
 * GET /api/checkout/promotions
 * Returns currently active bank promotions
 */
router.get('/promotions', async (req, res) => {
  try {
    const now = new Date();
    const minOrder = req.query.minOrder ? parseFloat(req.query.minOrder) : null;

    const where = {
      isActive: true,
      startsAt: { lte: now },
      expiresAt: { gte: now },
    };

    if (minOrder !== null && !isNaN(minOrder)) {
      where.minOrderValue = { lte: minOrder };
    }

    const promotions = await prisma.promotion.findMany({
      where,
      orderBy: { discountValue: 'desc' },
    });

    const formatted = promotions.map((p) => ({
      id: p.id,
      title: p.title,
      bankName: p.bankName,
      discountType: p.discountType,
      discountValue: Number(p.discountValue),
      maxDiscount: p.maxDiscount ? Number(p.maxDiscount) : null,
      minOrderValue: Number(p.minOrderValue),
      eligibleBins: p.eligibleBins,
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Error fetching promotions:', error);
    res.status(500).json({ message: 'Failed to fetch promotions' });
  }
});

/**
 * POST /api/checkout/validate-card-discount
 * Validates Bank Identification Number (BIN) against active promotions
 * and performs strict Decimal arithmetic to compute discounts.
 */
router.post('/validate-card-discount', async (req, res) => {
  try {
    const { promoId, cardNumber, cartTotal } = req.body;

    // 1. Basic Defensive Validations
    if (!cardNumber || cartTotal === undefined || cartTotal === null) {
      return res.status(400).json({
        success: false,
        message: 'Missing required parameters: cardNumber and cartTotal are required.',
      });
    }

    const numericCartTotal = new Prisma.Decimal(cartTotal);
    if (numericCartTotal.isNegative() || numericCartTotal.isZero()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid cart total: value must be greater than zero.',
      });
    }

    // 2. Sanitize and Extract 6-digit BIN
    const sanitizedCard = String(cardNumber).replace(/\D/g, '');
    if (sanitizedCard.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Invalid card number: at least 6 digits are required to evaluate BIN eligibility.',
      });
    }
    const cardBin = sanitizedCard.substring(0, 6);

    // 3. Query Promotion using PostgreSQL Array containment & date windows
    const now = new Date();
    const promotion = await prisma.promotion.findFirst({
      where: {
        ...(promoId ? { id: promoId } : {}),
        isActive: true,
        startsAt: { lte: now },
        expiresAt: { gte: now },
        eligibleBins: {
          has: cardBin, // Native PostgreSQL array check: cardBin = ANY(eligibleBins)
        },
      },
    });

    if (!promotion) {
      return res.json({
        success: false,
        cardBin,
        message: 'Standard card (no active bank offer for this card).',
      });
    }

    // 4. Validate Minimum Order Value
    if (numericCartTotal.lessThan(promotion.minOrderValue)) {
      return res.status(422).json({
        success: false,
        message: `Minimum order value of $${Number(promotion.minOrderValue).toFixed(2)} is required for this offer.`,
      });
    }

    // 5. Calculate Discount with Decimal Precision
    let discountAmount = new Prisma.Decimal(0);

    if (promotion.discountType === 'FLAT') {
      discountAmount = promotion.discountValue;
    } else if (promotion.discountType === 'PERCENTAGE') {
      discountAmount = numericCartTotal.mul(promotion.discountValue).div(100);

      if (promotion.maxDiscount && discountAmount.greaterThan(promotion.maxDiscount)) {
        discountAmount = promotion.maxDiscount;
      }
    }

    // Ensure discount never exceeds the total order value
    if (discountAmount.greaterThan(numericCartTotal)) {
      discountAmount = numericCartTotal;
    }

    const finalPayable = numericCartTotal.minus(discountAmount);

    return res.status(200).json({
      success: true,
      cardBin,
      discountAmount: Number(discountAmount.toFixed(2)),
      finalPayable: Number(finalPayable.toFixed(2)),
      appliedPromoTitle: promotion.title,
    });
  } catch (error) {
    console.error('Error validating card discount:', error);
    return res.status(500).json({ success: false, message: 'Server error while evaluating promotion.' });
  }
});

export default router;
