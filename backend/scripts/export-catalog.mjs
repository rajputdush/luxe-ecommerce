import 'dotenv/config';
import { chmod, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prisma from '../prisma.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(backendDir, '..');
const outputPath = path.resolve(process.argv[2] || '/tmp/luxe-catalog-export.json');
const relativeOutput = path.relative(repoRoot, outputPath);

if (!relativeOutput.startsWith('..') && !path.isAbsolute(relativeOutput)) {
  throw new Error('Catalog exports must be written outside the repository (use /tmp).');
}
if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL to the local source PostgreSQL database before exporting.');
}

try {
  const products = await prisma.product.findMany({
    orderBy: { id: 'asc' },
    select: {
      id: true,
      merchantId: true,
      name: true,
      slug: true,
      description: true,
      price: true,
      originalPrice: true,
      category: true,
      brand: true,
      images: true,
      featured: true,
      tags: true,
      specifications: true,
      richContent: true,
      merchant: { select: { slug: true } },
      variants: {
        orderBy: { id: 'asc' },
        select: {
          id: true,
          sku: true,
          title: true,
          price: true,
          originalPrice: true,
          images: true,
          attributes: true,
          inventory: { select: { stock: true } },
          offers: {
            orderBy: { id: 'asc' },
            select: {
              id: true,
              sellerId: true,
              basePrice: true,
              stock: true,
              fulfillmentType: true,
              isActive: true,
            },
          },
        },
      },
    },
  });

  const ownerIds = [...new Set(products.flatMap((product) => [
    product.merchantId,
    ...product.variants.flatMap((variant) => variant.offers.map((offer) => offer.sellerId)),
  ]))];
  const owners = await prisma.merchant.findMany({
    where: { id: { in: ownerIds } },
    select: { id: true, slug: true },
  });
  const ownerSlugs = new Map(owners.map((owner) => [owner.id, owner.slug]));

  const exportProducts = products.map((product) => {
    const merchantSlug = ownerSlugs.get(product.merchantId);
    if (!merchantSlug) throw new Error(`Product ${product.id} has no exportable merchant owner.`);
    return {
      id: product.id,
      merchantSlug,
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
      variants: product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        title: variant.title,
        price: variant.price,
        originalPrice: variant.originalPrice,
        images: variant.images,
        attributes: variant.attributes,
        stock: variant.inventory?.stock ?? 0,
        offers: variant.offers.map((offer) => {
          const sellerSlug = ownerSlugs.get(offer.sellerId);
          if (!sellerSlug) throw new Error(`Seller offer ${offer.id} has no exportable merchant owner.`);
          return {
            id: offer.id,
            sellerSlug,
            basePrice: offer.basePrice.toString(),
            stock: offer.stock,
            fulfillmentType: offer.fulfillmentType,
            isActive: offer.isActive,
          };
        }),
      })),
    };
  });

  const payload = {
    format: 'luxe-catalog-v1',
    exportedAt: new Date().toISOString(),
    productCount: exportProducts.length,
    products: exportProducts,
  };
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, { mode: 0o600 });
  await chmod(outputPath, 0o600);
  console.log(JSON.stringify({
    outputPath,
    productCount: exportProducts.length,
    variantCount: exportProducts.reduce((count, product) => count + product.variants.length, 0),
    offerCount: exportProducts.reduce((count, product) => count + product.variants.reduce((sum, variant) => sum + variant.offers.length, 0), 0),
    sourceMerchantSlugs: [...new Set(exportProducts.map((product) => product.merchantSlug))],
    containsUsersOrOrders: false,
  }, null, 2));
} finally {
  await prisma.$disconnect();
}
