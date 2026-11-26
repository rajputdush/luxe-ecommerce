import express from 'express';
import prisma from '../prisma.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Helper to format product details in wishlist
function formatWishlistItem(item) {
  const p = item.product;
  const winningOffer = p.variants?.flatMap((v) => v.offers || []).sort((a, b) => Number(a.basePrice) - Number(b.basePrice))[0];
  const lowestPrice = winningOffer ? Number(winningOffer.basePrice) : p.price;
  const totalStock = p.variants?.reduce((sum, v) => sum + (v.inventory?.stock || 0), 0) ?? 0;

  return {
    id: item.id,
    productId: item.productId,
    variantId: item.variantId || p.variants?.[0]?.id,
    createdAt: item.createdAt,
    product: {
      id: p.id,
      _id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: lowestPrice,
      originalPrice: p.originalPrice,
      images: p.images || [],
      rating: p.rating,
      numReviews: p.numReviews,
      stock: totalStock,
      inStock: totalStock > 0,
      sellerName: p.merchant?.businessName || 'LUXE Official',
    },
  };
}

// ==========================================
// 1. GET /api/wishlist - Get current user's wishlist
// ==========================================
router.get('/', protect, async (req, res) => {
  try {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.user.id },
      include: {
        product: {
          include: {
            merchant: { select: { businessName: true } },
            variants: {
              include: {
                inventory: true,
                offers: {
                  where: { isActive: true, stock: { gt: 0 } },
                  orderBy: { basePrice: 'asc' },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(items.map(formatWishlistItem));
  } catch (err) {
    console.error('Error fetching wishlist:', err);
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 2. GET /api/wishlist/ids - Lightweight list of wishlisted product IDs
// ==========================================
router.get('/ids', protect, async (req, res) => {
  try {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.user.id },
      select: { productId: true },
    });

    res.json(items.map((i) => i.productId));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 3. POST /api/wishlist/toggle - Toggle product in wishlist
// ==========================================
router.post('/toggle', protect, async (req, res) => {
  try {
    const { productId, variantId } = req.body;

    if (!productId) {
      return res.status(400).json({ message: 'Product ID is required' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId: req.user.id,
          productId,
        },
      },
    });

    if (existing) {
      await prisma.wishlistItem.delete({
        where: { id: existing.id },
      });

      const count = await prisma.wishlistItem.count({
        where: { userId: req.user.id },
      });

      return res.json({
        wishlisted: false,
        message: `Removed "${product.name}" from your wishlist`,
        count,
      });
    }

    await prisma.wishlistItem.create({
      data: {
        userId: req.user.id,
        productId,
        variantId: variantId || null,
      },
    });

    const count = await prisma.wishlistItem.count({
      where: { userId: req.user.id },
    });

    res.status(201).json({
      wishlisted: true,
      message: `Added "${product.name}" to your luxury wishlist!`,
      count,
    });
  } catch (err) {
    console.error('Error toggling wishlist item:', err);
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 4. DELETE /api/wishlist/:productId - Remove from wishlist
// ==========================================
router.delete('/:productId', protect, async (req, res) => {
  try {
    const { productId } = req.params;

    await prisma.wishlistItem.deleteMany({
      where: {
        userId: req.user.id,
        productId,
      },
    });

    const count = await prisma.wishlistItem.count({
      where: { userId: req.user.id },
    });

    res.json({
      success: true,
      message: 'Item removed from wishlist',
      count,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 5. DELETE /api/wishlist - Clear entire wishlist
// ==========================================
router.delete('/', protect, async (req, res) => {
  try {
    const deleted = await prisma.wishlistItem.deleteMany({
      where: { userId: req.user.id },
    });

    res.json({
      success: true,
      message: 'All items removed from your wishlist',
      count: 0,
      deletedCount: deleted.count,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
