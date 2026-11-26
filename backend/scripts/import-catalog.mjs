import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');
const inputPath = path.resolve(process.argv[2] || '/tmp/luxe-catalog-export.json');
const relativeInput = path.relative(repoRoot, inputPath);
const targetMerchantId = process.env.CATALOG_TARGET_MERCHANT_ID;

if (!relativeInput.startsWith('..') && !path.isAbsolute(relativeInput)) {
  throw new Error('Catalog exports must remain outside the repository (use /tmp).');
}
if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL explicitly to the target PostgreSQL database.');
}
if (!targetMerchantId) {
  throw new Error('Set CATALOG_TARGET_MERCHANT_ID to an existing production seller Merchant.id.');
}

const payload = JSON.parse(await readFile(inputPath, 'utf8'));
if (payload.format !== 'luxe-catalog-v1' || !Array.isArray(payload.products) || payload.products.length === 0) {
  throw new Error('Unsupported or empty catalog export.');
}

function collectRichContentImageUrls(value, key = '') {
  if (Array.isArray(value)) return value.flatMap((item) => collectRichContentImageUrls(item, key));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([childKey, child]) => collectRichContentImageUrls(child, childKey));
  }
  return typeof value === 'string' && /image|photo|picture/i.test(key) && value.trim() ? [value] : [];
}

const allImages = payload.products.flatMap((product) => [
  ...(product.images || []),
  ...product.variants.flatMap((variant) => variant.images || []),
  ...collectRichContentImageUrls(product.richContent),
]);
if (allImages.some((url) => typeof url !== 'string' || !url.startsWith('https://'))) {
  throw new Error('Every product and variant image must be a public HTTPS URL before import.');
}

const prisma = new PrismaClient();
try {
  const targetMerchant = await prisma.merchant.findUnique({
    where: { id: targetMerchantId },
    include: { user: { select: { role: true } } },
  });
  if (!targetMerchant || targetMerchant.user.role !== 'SELLER' || targetMerchant.status !== 'APPROVED') {
    throw new Error('Target merchant must exist, belong to a SELLER user, and be APPROVED.');
  }

  const sourceMerchantSlugs = [...new Set(payload.products.map((product) => product.merchantSlug))];
  const expectedVariants = payload.products.reduce((sum, product) => sum + product.variants.length, 0);
  const expectedOffers = payload.products.reduce((sum, product) => sum + product.variants.reduce((offerSum, variant) => offerSum + variant.offers.length, 0), 0);
  let inventoryCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const product of payload.products) {
      const existingById = await tx.product.findUnique({ where: { id: product.id }, select: { slug: true } });
      if (existingById && existingById.slug !== product.slug) {
        throw new Error(`Product ID collision for ${product.id}; import aborted.`);
      }
      if (product.slug) {
        const existingBySlug = await tx.product.findUnique({ where: { slug: product.slug }, select: { id: true } });
        if (existingBySlug && existingBySlug.id !== product.id) {
          throw new Error(`Product slug collision for ${product.slug}; import aborted.`);
        }
      }

      await tx.product.upsert({
        where: { id: product.id },
        create: {
          id: product.id,
          merchantId: targetMerchant.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          originalPrice: product.originalPrice,
          category: product.category,
          brand: product.brand,
          images: product.images,
          featured: product.featured,
          tags: product.tags,
          specifications: product.specifications,
          richContent: product.richContent,
          rating: 0,
          numReviews: 0,
          sold: 0,
        },
        update: {
          merchantId: targetMerchant.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          originalPrice: product.originalPrice,
          category: product.category,
          brand: product.brand,
          images: product.images,
          featured: product.featured,
          tags: product.tags,
          specifications: product.specifications,
          richContent: product.richContent,
          rating: 0,
          numReviews: 0,
          sold: 0,
        },
      });

      for (const variant of product.variants) {
        const existingVariant = await tx.productVariant.findUnique({ where: { id: variant.id }, select: { sku: true } });
        if (existingVariant && existingVariant.sku !== variant.sku) {
          throw new Error(`Variant ID collision for ${variant.id}; import aborted.`);
        }
        const existingSku = await tx.productVariant.findUnique({ where: { sku: variant.sku }, select: { id: true } });
        if (existingSku && existingSku.id !== variant.id) {
          throw new Error(`Variant SKU collision for ${variant.sku}; import aborted.`);
        }

        await tx.productVariant.upsert({
          where: { id: variant.id },
          create: {
            id: variant.id,
            productId: product.id,
            sku: variant.sku,
            title: variant.title,
            price: variant.price,
            originalPrice: variant.originalPrice,
            images: variant.images,
            attributes: variant.attributes,
          },
          update: {
            productId: product.id,
            sku: variant.sku,
            title: variant.title,
            price: variant.price,
            originalPrice: variant.originalPrice,
            images: variant.images,
            attributes: variant.attributes,
          },
        });

        await tx.inventory.upsert({
          where: { variantId: variant.id },
          create: { variantId: variant.id, stock: variant.stock, reserved: 0 },
          update: { stock: variant.stock, reserved: 0 },
        });
        inventoryCount += 1;

        for (const offer of variant.offers) {
          const existingOffer = await tx.sellerOffer.findUnique({
            where: { id: offer.id },
            select: { variantId: true, sellerId: true },
          });
          if (existingOffer && (existingOffer.variantId !== variant.id || existingOffer.sellerId !== targetMerchant.id)) {
            throw new Error(`Seller-offer ID collision for ${offer.id}; import aborted.`);
          }
          await tx.sellerOffer.upsert({
            where: { id: offer.id },
            create: {
              id: offer.id,
              variantId: variant.id,
              sellerId: targetMerchant.id,
              basePrice: offer.basePrice,
              stock: offer.stock,
              fulfillmentType: offer.fulfillmentType,
              isActive: offer.isActive,
            },
            update: {
              variantId: variant.id,
              sellerId: targetMerchant.id,
              basePrice: offer.basePrice,
              stock: offer.stock,
              fulfillmentType: offer.fulfillmentType,
              isActive: offer.isActive,
            },
          });
        }
      }
    }
  });

  console.log(JSON.stringify({
    status: 'imported',
    productCount: payload.products.length,
    variantCount: expectedVariants,
    inventoryCount,
    offerCount: expectedOffers,
    mappedSourceMerchantSlugs: sourceMerchantSlugs,
    targetMerchantId: targetMerchant.id,
    importedUserRecords: 0,
    importedCustomerOrOrderRecords: 0,
    rerunSafe: true,
  }, null, 2));
} finally {
  await prisma.$disconnect();
}
