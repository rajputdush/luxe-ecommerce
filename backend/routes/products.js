import express from 'express';
import prisma from '../prisma.js';
import { protect, adminOnly, sellerOrAdmin } from '../middleware/auth.js';

const router = express.Router();

// Helper to ensure frontend compatibility (_id alias for id)
const formatProduct = (p) => {
  const allOffers = p.variants?.flatMap((v) => v.offers || []).filter((o) => o.isActive) || [];
  const inStockOffers = allOffers.filter((o) => o.stock > 0);
  const winningOffer = (inStockOffers.length > 0 ? inStockOffers : allOffers).sort((a, b) => Number(a.basePrice) - Number(b.basePrice))[0];
  const lowestPrice = winningOffer ? Number(winningOffer.basePrice) : p.price;

  // Dynamic stock resolution:
  // If merchant offers exist on a variant, stock is determined by the offers.
  // Otherwise, fallback to warehouse inventory.
  const totalStock = p.variants?.reduce((sum, v) => {
    const activeOffers = (v.offers || []).filter((o) => o.isActive);
    if (activeOffers.length > 0) {
      return sum + activeOffers.reduce((oSum, o) => oSum + (Number(o.stock) || 0), 0);
    }
    return sum + (v.inventory?.stock || 0);
  }, 0) ?? 0;

  return {
    ...p,
    _id: p.id,
    price: lowestPrice,
    hasExpressDelivery: p.variants?.some((v) => v.offers?.some((o) => o.fulfillmentType === 'WAREHOUSE')) || false,
    stock: totalStock,
    variants: p.variants?.map((v) => ({ ...v, _id: v.id })),
    reviews: p.reviews?.map((r) => ({
      ...r,
      _id: r.id,
      isVerifiedPurchase: !!r.orderId,
      images: r.images || [],
      videos: r.videos || [],
      helpfulCount: r.helpfulCount || 0,
    })),
  };
};

// GET /api/products - with filtering, multi-seller, sorting, pagination
router.get('/', async (req, res) => {
  try {
    const {
      category,
      brand,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      luxeExpress,
      search,
      sort,
      page = 1,
      limit = 12,
      featured,
      merchantId,
    } = req.query;

    const where = {};

    if (category) {
      where.category = { equals: category, mode: 'insensitive' };
    }
    if (brand) {
      where.brand = { contains: brand, mode: 'insensitive' };
    }
    if (featured === 'true') {
      where.featured = true;
    }
    if (merchantId) {
      where.merchantId = merchantId;
    }
    if (minRating) {
      where.rating = { gte: parseFloat(minRating) };
    }
    if (inStock === 'true') {
      where.variants = {
        some: {
          OR: [
            { inventory: { stock: { gt: 0 } } },
            { offers: { some: { isActive: true, stock: { gt: 0 } } } },
          ],
        },
      };
    }
    if (luxeExpress === 'true') {
      where.variants = {
        some: {
          offers: {
            some: { fulfillmentType: 'WAREHOUSE', isActive: true, stock: { gt: 0 } },
          },
        },
      };
    }
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
        { tags: { has: search.toLowerCase() } },
      ];
    }

    const sortMap = {
      'price-asc': { price: 'asc' },
      'price-desc': { price: 'desc' },
      newest: { createdAt: 'desc' },
      rating: { rating: 'desc' },
      popular: { sold: 'desc' },
    };

    const take = parseInt(limit, 10);
    const skip = (parseInt(page, 10) - 1) * take;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: sortMap[sort] || { createdAt: 'desc' },
        skip,
        take,
        include: {
          merchant: { select: { id: true, businessName: true, slug: true, logo: true } },
          variants: {
            include: {
              inventory: true,
              offers: {
                where: { isActive: true },
                orderBy: { basePrice: 'asc' },
              },
            },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    const formatted = products.map(formatProduct);

    res.json({
      products: formatted,
      total,
      pages: Math.ceil(total / take),
      page: parseInt(page, 10),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id
// GET /api/products/:id - Decoupled Catalog & Buy Box Engine + Active Promotions
router.get('/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        merchant: { select: { id: true, businessName: true, slug: true, logo: true, commissionRate: true } },
        variants: {
          include: {
            inventory: true,
            offers: {
              where: {
                isActive: true,
              },
              orderBy: { basePrice: 'asc' }, // Lowest basePrice wins Buy Box
            },
          },
        },
        reviews: {
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Collect all unique seller IDs from all offers to fetch merchant info
    const allSellerIds = [
      ...new Set(
        product.variants?.flatMap((v) => v.offers?.map((o) => o.sellerId) || []) || []
      ),
    ];

    const offerMerchants = await prisma.merchant.findMany({
      where: { id: { in: allSellerIds } },
      select: { id: true, businessName: true, slug: true, logo: true, commissionRate: true },
    });
    const merchantMap = Object.fromEntries(offerMerchants.map((m) => [m.id, m]));

    // Format variants with Buy Box winner and competing marketplace offers
    let lowestPrice = product.price;

    const formattedVariants = product.variants?.map((v) => {
      const allOffers = (v.offers || []).map((o, idx) => {
        const merchant = merchantMap[o.sellerId] || null;
        return {
          id: o.id,
          sellerId: o.sellerId,
          sellerName: merchant?.businessName || (o.sellerId === product.merchantId ? product.merchant?.businessName : 'Verified Marketplace Merchant'),
          sellerSlug: merchant?.slug || '',
          sellerLogo: merchant?.logo || null,
          sellerRating: 4.9,
          basePrice: Number(o.basePrice),
          stock: o.stock,
          fulfillmentType: o.fulfillmentType,
          isBuyBoxWinner: idx === 0,
        };
      });

      const winningOffer = allOffers[0] || null;

      if (winningOffer && winningOffer.basePrice < lowestPrice) {
        lowestPrice = winningOffer.basePrice;
      }

      return {
        ...v,
        _id: v.id,
        buyBoxOffer: winningOffer,
        offers: allOffers,
      };
    });

    // Query active platform bank promotions whose minOrderValue <= product price
    const now = new Date();
    const promotions = await prisma.promotion.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        expiresAt: { gte: now },
        minOrderValue: { lte: lowestPrice },
      },
      select: {
        id: true,
        title: true,
        bankName: true,
        discountType: true,
        discountValue: true,
        maxDiscount: true,
        minOrderValue: true,
        eligibleBins: true,
      },
      orderBy: { discountValue: 'desc' },
    });

    const formattedPromotions = promotions.map((p) => ({
      id: p.id,
      title: p.title,
      bankName: p.bankName,
      discountType: p.discountType,
      discountValue: Number(p.discountValue),
      maxDiscount: p.maxDiscount ? Number(p.maxDiscount) : null,
      minOrderValue: Number(p.minOrderValue),
      eligibleBins: p.eligibleBins,
    }));

    const result = {
      ...formatProduct(product),
      variants: formattedVariants,
      specifications: product.specifications || {},
      richContent: product.richContent || [],
      applicablePromotions: formattedPromotions,
    };

    res.json(result);
  } catch (err) {
    console.error('Error fetching PDP & Buy Box:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/products/:id/rich-content - Seller/Admin A+ Content Module Updater
router.put('/:id/rich-content', protect, sellerOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { richContent, specifications } = req.body;

    if (richContent !== undefined && !Array.isArray(richContent)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payload: richContent must be an array of module blocks.',
      });
    }

    if (Array.isArray(richContent)) {
      const ALLOWED_MODULE_TYPES = ['hero_banner', 'feature_grid', 'comparison_table'];

      for (let i = 0; i < richContent.length; i++) {
        const block = richContent[i];
        if (!block.id || !block.type || typeof block.order !== 'number' || !block.data) {
          return res.status(400).json({
            success: false,
            message: `Block at index ${i} is missing required fields: id, type, order, data.`,
          });
        }
        if (!ALLOWED_MODULE_TYPES.includes(block.type)) {
          return res.status(400).json({
            success: false,
            message: `Unsupported module type "${block.type}" at index ${i}. Allowed: ${ALLOWED_MODULE_TYPES.join(', ')}.`,
          });
        }
      }
    }

    const updateData = {};
    if (richContent !== undefined) updateData.richContent = richContent;
    if (specifications !== undefined) updateData.specifications = specifications;

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        richContent: true,
        specifications: true,
        updatedAt: true,
      },
    });

    res.json({
      success: true,
      message: 'Product A+ content and specifications updated.',
      data: updated,
    });
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    console.error('Error updating rich content:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/products (seller or admin)
router.post('/', protect, sellerOrAdmin, async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      originalPrice,
      category,
      brand,
      images = [],
      featured = false,
      tags = [],
      stock = 10,
      variants,
    } = req.body;

    // Determine merchantId: If user is seller, use their merchant profile; if admin, can assign or use first merchant
    let merchantId = req.user.merchant?.id;
    if (!merchantId) {
      const defaultMerchant = await prisma.merchant.findFirst();
      merchantId = defaultMerchant?.id;
    }

    if (!merchantId) {
      return res.status(400).json({ message: 'No active merchant associated with this account' });
    }

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name,
          description,
          price: parseFloat(price),
          originalPrice: originalPrice ? parseFloat(originalPrice) : null,
          category,
          brand,
          images: Array.isArray(images) ? images : [images],
          featured: Boolean(featured),
          tags: Array.isArray(tags) ? tags : [],
          merchantId,
        },
      });

      // Create default variant or custom variants
      if (variants && variants.length > 0) {
        for (const v of variants) {
          const variant = await tx.productVariant.create({
            data: {
              productId: product.id,
              sku: v.sku || `${product.id.slice(-6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
              title: v.title || 'Standard',
              price: parseFloat(v.price || price),
              originalPrice: v.originalPrice ? parseFloat(v.originalPrice) : null,
              attributes: v.attributes || null,
            },
          });
          await tx.inventory.create({
            data: {
              variantId: variant.id,
              stock: parseInt(v.stock || stock, 10),
            },
          });
        }
      } else {
        const defaultVariant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: `SKU-${product.id.slice(-6).toUpperCase()}`,
            title: 'Standard',
            price: parseFloat(price),
            originalPrice: originalPrice ? parseFloat(originalPrice) : null,
          },
        });
        await tx.inventory.create({
          data: {
            variantId: defaultVariant.id,
            stock: parseInt(stock, 10) || 0,
          },
        });
      }

      return tx.product.findUnique({
        where: { id: product.id },
        include: {
          merchant: true,
          variants: { include: { inventory: true } },
        },
      });
    });

    res.status(201).json(formatProduct(created));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/products/:id (seller or admin)
router.put('/:id', protect, sellerOrAdmin, async (req, res) => {
  try {
    const { name, description, price, originalPrice, category, brand, images, featured, tags, stock } = req.body;

    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { variants: { include: { inventory: true } } },
    });
    if (!existing) return res.status(404).json({ message: 'Product not found' });

    // Authorization: Sellers can only edit their own products
    if (req.user.role === 'SELLER' && req.user.merchant?.id !== existing.merchantId) {
      return res.status(403).json({ message: 'Not authorized to edit this product' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: req.params.id },
        data: {
          ...(name && { name }),
          ...(description && { description }),
          ...(price !== undefined && { price: parseFloat(price) }),
          ...(originalPrice !== undefined && { originalPrice: originalPrice ? parseFloat(originalPrice) : null }),
          ...(category && { category }),
          ...(brand && { brand }),
          ...(images && { images: Array.isArray(images) ? images : [images] }),
          ...(featured !== undefined && { featured: Boolean(featured) }),
          ...(tags && { tags: Array.isArray(tags) ? tags : [] }),
        },
      });

      // If stock was provided and there is a variant, update all variants inventory AND active seller offers
      if (stock !== undefined && existing.variants.length > 0) {
        const numStock = parseInt(stock, 10);
        const variantIds = existing.variants.map((v) => v.id);
        for (const vId of variantIds) {
          await tx.inventory.upsert({
            where: { variantId: vId },
            update: { stock: numStock },
            create: { variantId: vId, stock: numStock },
          });
        }
        await tx.sellerOffer.updateMany({
          where: { variantId: { in: variantIds } },
          data: { stock: numStock },
        });
      }

      return tx.product.findUnique({
        where: { id: req.params.id },
        include: {
          merchant: true,
          variants: {
            include: {
              inventory: true,
              offers: { where: { isActive: true } },
            },
          },
        },
      });
    });

    res.json(formatProduct(updated));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/products/:id (seller or admin)
router.delete('/:id', protect, sellerOrAdmin, async (req, res) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Product not found' });

    if (req.user.role === 'SELLER' && req.user.merchant?.id !== existing.merchantId) {
      return res.status(403).json({ message: 'Not authorized to delete this product' });
    }

    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products/:id/reviews
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const { rating, comment, images = [], videos = [] } = req.body;
    if (!rating || !comment) {
      return res.status(400).json({ message: 'Rating and comment are required' });
    }

    const productId = req.params.id;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Check if user has purchased this product (Verified Purchase)
    const verifiedOrder = await prisma.order.findFirst({
      where: {
        userId: req.user.id,
        items: { some: { variant: { productId } } },
        paymentStatus: 'PAID',
      },
    });

    const existingReview = await prisma.review.findUnique({
      where: {
        productId_userId: { productId, userId: req.user.id },
      },
    });

    const cleanImages = Array.isArray(images) ? images.filter(Boolean) : [];
    const cleanVideos = Array.isArray(videos) ? videos.filter(Boolean) : [];

    await prisma.$transaction(async (tx) => {
      if (existingReview) {
        await tx.review.update({
          where: { id: existingReview.id },
          data: {
            rating: parseInt(rating, 10),
            comment,
            images: cleanImages,
            videos: cleanVideos,
            orderId: verifiedOrder ? verifiedOrder.id : existingReview.orderId,
          },
        });
      } else {
        await tx.review.create({
          data: {
            productId,
            userId: req.user.id,
            name: req.user.name,
            rating: parseInt(rating, 10),
            comment,
            images: cleanImages,
            videos: cleanVideos,
            orderId: verifiedOrder ? verifiedOrder.id : null,
          },
        });
      }

      // Recalculate average rating & review count
      const aggregations = await tx.review.aggregate({
        where: { productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: productId },
        data: {
          rating: parseFloat((aggregations._avg.rating || 0).toFixed(1)),
          numReviews: aggregations._count.rating,
        },
      });
    });

    const updated = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        merchant: true,
        variants: {
          include: {
            inventory: true,
            offers: {
              where: { isActive: true, stock: { gt: 0 } },
              orderBy: { basePrice: 'asc' },
            },
          },
        },
        reviews: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    res.status(201).json(formatProduct(updated));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products/:id/reviews/:reviewId/helpful - Upvote review helpfulness
router.post('/:id/reviews/:reviewId/helpful', async (req, res) => {
  try {
    const { reviewId } = req.params;
    const review = await prisma.review.update({
      where: { id: reviewId },
      data: {
        helpfulCount: { increment: 1 },
      },
    });

    res.json({
      success: true,
      reviewId: review.id,
      helpfulCount: review.helpfulCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
