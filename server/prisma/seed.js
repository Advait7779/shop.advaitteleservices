require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { productImageExists } = require('../src/utils/productImages');
const { syncBuiltInCatalog } = require('../src/services/catalogSync');
const products = require('./products.seed.json');
const reviewsBySlug = require('./productReviews.seed.json');

const prisma = new PrismaClient();

async function main() {
  for (const product of products) {
    const images = [product.primaryImage, ...product.galleryImages];
    for (const image of images) {
      if (!(await productImageExists(image))) {
        throw new Error(`Missing product image for ${product.slug}: ${image}`);
      }
    }
  }

  const summary = await syncBuiltInCatalog(prisma, {
    products,
    reviewsBySlug,
    syncProductInfo: process.env.SYNC_PRODUCT_INFO === 'true',
  });

  console.log(
    `Catalog synced (${summary.totalProducts} products, newly added: ${summary.newlyAdded}, newly seeded reviews: ${summary.addedReviews}).`
  );
}

main()
  .catch((error) => {
    console.error('Product seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
