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
if (!process.env.DATABASE_URL || !targetMerchantId) {
  throw new Error('Set DATABASE_URL and CATALOG_TARGET_MERCHANT_ID explicitly for the target database.');
}

const payload = JSON.parse(await readFile(inputPath, 'utf8'));
function collectRichContentImageUrls(value, key = '') {
  if (Array.isArray(value)) return value.flatMap((item) => collectRichContentImageUrls(item, key));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([childKey, child]) => collectRichContentImageUrls(child, childKey));
  }
  return typeof value === 'string' && /image|photo|picture/i.test(key) && value.trim() ? [value] : [];
}

const prisma = new PrismaClient();
try {
  const products = await prisma.product.findMany({
    where: { id: { in: payload.products.map((product) => product.id) } },
    select: {
      id: true,
      merchantId: true,
      images: true,
      richContent: true,
      variants: {
        select: {
          id: true,
          inventory: { select: { stock: true } },
          offers: { select: { id: true, sellerId: true } },
        },
      },
    },
  });
  const byId = new Map(products.map((product) => [product.id, product]));
  const errors = [];
  let variantCount = 0;
  let inventoryCount = 0;
  let offerCount = 0;

  for (const sourceProduct of payload.products) {
    const product = byId.get(sourceProduct.id);
    if (!product) {
      errors.push(`Missing product ${sourceProduct.slug || sourceProduct.id}`);
      continue;
    }
    if (product.merchantId !== targetMerchantId) errors.push(`Incorrect merchant owner for ${sourceProduct.slug || sourceProduct.id}`);
    if (product.images.some((url) => !url.startsWith('https://'))) errors.push(`Non-HTTPS product image on ${sourceProduct.slug || sourceProduct.id}`);
    if (collectRichContentImageUrls(product.richContent).some((url) => !url.startsWith('https://'))) {
      errors.push(`Non-HTTPS rich-content image on ${sourceProduct.slug || sourceProduct.id}`);
    }

    const variantsById = new Map(product.variants.map((variant) => [variant.id, variant]));
    for (const sourceVariant of sourceProduct.variants) {
      variantCount += 1;
      const variant = variantsById.get(sourceVariant.id);
      if (!variant) {
        errors.push(`Missing variant SKU ${sourceVariant.sku}`);
        continue;
      }
      if (!variant.inventory || variant.inventory.stock !== sourceVariant.stock) errors.push(`Inventory mismatch for SKU ${sourceVariant.sku}`);
      if ((variant.inventory?.reserved ?? 0) !== 0) errors.push(`Unexpected reserved stock for SKU ${sourceVariant.sku}`);
      if (sourceVariant.images.some((url) => !url.startsWith('https://'))) errors.push(`Non-HTTPS variant image on SKU ${sourceVariant.sku}`);

      const offersById = new Map(variant.offers.map((offer) => [offer.id, offer]));
      for (const sourceOffer of sourceVariant.offers) {
        offerCount += 1;
        const offer = offersById.get(sourceOffer.id);
        if (!offer || offer.sellerId !== targetMerchantId) errors.push(`Missing or incorrectly mapped seller offer for SKU ${sourceVariant.sku}`);
      }
    }
  }

  const result = {
    ok: errors.length === 0 && products.length === payload.products.length,
    productCount: products.length,
    expectedProductCount: payload.products.length,
    variantCount,
    offerCount,
    targetMerchantId,
    errors,
  };
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
