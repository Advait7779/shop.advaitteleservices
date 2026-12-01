const { summarizeReviews } = require('../utils/productOptions');

const DEFAULT_CATEGORIES = [
  { id: 'vehicle-gps', label: 'Vehicle GPS', sortOrder: 0 },
  { id: 'magnetic-trackers', label: 'Magnetic Trackers', sortOrder: 1 },
  { id: 'fuel-sensors', label: 'Fuel Sensors', sortOrder: 2 },
  { id: 'personal-gps', label: 'Personal GPS', sortOrder: 3 },
  { id: 'cctv', label: 'CCTV', sortOrder: 4 },
  { id: 'solar-cctv', label: 'Solar CCTV', sortOrder: 5 },
  { id: 'dash-cameras', label: 'Dashcam', sortOrder: 6 },
  { id: 'security-doors', label: 'Security Doors', sortOrder: 7 },
];

// Built-in SKUs that moved out of legacy categories into dedicated categories on upgrade.
const BUILT_IN_CATEGORY_MIGRATIONS = [
  { slug: '4g-ai-gps-dashcam', fromCategory: 'vehicle-gps', toCategory: 'dash-cameras' },
  { slug: 'cp-plus-4ch-cctv-kit', fromCategory: 'solar-cctv', toCategory: 'cctv' },
  { slug: 'cp-plus-8ch-cctv-kit', fromCategory: 'solar-cctv', toCategory: 'cctv' },
];

/**
 * Ensures built-in categories, new seeded SKUs, legacy category migrations,
 * and initial product reviews exist idempotently without overwriting admin prices.
 */
async function syncBuiltInCatalog(prisma, { products, reviewsBySlug = {}, syncProductInfo = false }) {
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.productCategory.upsert({
      where: { id: cat.id },
      create: cat,
      update: { label: cat.label, sortOrder: cat.sortOrder },
    });
  }

  const created = await prisma.product.createMany({
    data: products,
    skipDuplicates: true,
  });

  for (const migration of BUILT_IN_CATEGORY_MIGRATIONS) {
    await prisma.product.updateMany({
      where: { slug: migration.slug, category: migration.fromCategory },
      data: { category: migration.toCategory },
    });
  }

  if (syncProductInfo) {
    for (const product of products) {
      await prisma.product.updateMany({
        where: { slug: product.slug },
        data: {
          category: product.category,
          primaryImage: product.primaryImage,
          galleryImages: product.galleryImages,
          subtitle: product.subtitle,
          description: product.description,
          features: product.features,
          specs: product.specs,
          whatsInBox: product.whatsInBox,
          manufacturerInfo: product.manufacturerInfo,
        },
      });
    }
  }

  let addedReviews = 0;
  for (const product of products) {
    const dbProduct = await prisma.product.findUnique({ where: { slug: product.slug } });
    if (!dbProduct) continue;

    const existingReviews = await prisma.productReview.count({ where: { productId: dbProduct.id } });
    const seedReviews = reviewsBySlug[product.slug] || [];
    if (existingReviews === 0 && seedReviews.length > 0) {
      const now = Date.now();
      await prisma.productReview.createMany({
        data: seedReviews.map((entry, idx) => ({
          productId: dbProduct.id,
          reviewerName: entry.reviewerName,
          reviewerCity: entry.reviewerCity || null,
          vehicleOrUse: entry.vehicleOrUse || null,
          rating: entry.rating,
          title: entry.title,
          comment: entry.comment,
          verifiedPurchase: entry.verifiedPurchase !== false,
          createdAt: new Date(now - (entry.daysAgo || (idx + 1) * 14) * 86400 * 1000),
        })),
      });
      addedReviews += seedReviews.length;
    }

    const allReviews = await prisma.productReview.findMany({
      where: { productId: dbProduct.id },
      select: { rating: true },
    });
    if (allReviews.length > 0) {
      const { average, total } = summarizeReviews(allReviews);
      await prisma.product.update({
        where: { id: dbProduct.id },
        data: { rating: average, reviewCount: total },
      });
    }
  }

  return {
    totalProducts: products.length,
    newlyAdded: created.count,
    addedReviews,
  };
}

module.exports = {
  DEFAULT_CATEGORIES,
  BUILT_IN_CATEGORY_MIGRATIONS,
  syncBuiltInCatalog,
};
