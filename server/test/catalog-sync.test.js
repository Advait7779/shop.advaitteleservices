const test = require('node:test');
const assert = require('node:assert/strict');
const { syncBuiltInCatalog } = require('../src/services/catalogSync');
const { isGpsProduct } = require('../src/utils/productOptions');
const seedProducts = require('../prisma/products.seed.json');

test('syncBuiltInCatalog migrates legacy categories and seeds new products without clobbering custom edits', async () => {
  const categoryStore = new Map([
    ['solar-cctv', { id: 'solar-cctv', label: 'Solar CCTV', sortOrder: 4 }],
  ]);
  const productStore = new Map([
    [
      '4g-ai-gps-dashcam',
      { id: 'p-dash', slug: '4g-ai-gps-dashcam', title: '4G AI GPS DASHCAM', category: 'vehicle-gps', sellingPrice: 14999 },
    ],
    [
      'cp-plus-4ch-cctv-kit',
      { id: 'p-4ch', slug: 'cp-plus-4ch-cctv-kit', title: 'CP PLUS 4-CHANNEL FULL CCTV SETUP', category: 'solar-cctv', sellingPrice: 10999 },
    ],
    [
      'cp-plus-8ch-cctv-kit',
      { id: 'p-8ch', slug: 'cp-plus-8ch-cctv-kit', title: 'CP PLUS 8-CHANNEL FULL CCTV SETUP', category: 'solar-cctv', sellingPrice: 18999 },
    ],
  ]);

  const fakePrisma = {
    productCategory: {
      upsert: async ({ where, create, update }) => {
        const next = categoryStore.has(where.id) ? { ...categoryStore.get(where.id), ...update } : { ...create };
        categoryStore.set(where.id, next);
        return next;
      },
    },
    product: {
      createMany: async ({ data }) => {
        let count = 0;
        for (const item of data) {
          if (!productStore.has(item.slug)) {
            productStore.set(item.slug, { id: `id-${item.slug}`, ...item });
            count += 1;
          }
        }
        return { count };
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (const row of productStore.values()) {
          if (row.slug === where.slug && (!where.category || row.category === where.category)) {
            Object.assign(row, data);
            count += 1;
          }
        }
        return { count };
      },
      findUnique: async ({ where }) => productStore.get(where.slug) || null,
      update: async () => ({}),
    },
    productReview: {
      count: async () => 1,
      findMany: async () => [],
    },
  };

  const summary = await syncBuiltInCatalog(fakePrisma, { products: seedProducts });
  assert.equal(summary.newlyAdded, seedProducts.length - 3);
  assert.equal(categoryStore.get('solar-cctv').sortOrder, 5);
  assert.equal(productStore.get('4g-ai-gps-dashcam').category, 'dash-cameras');
  assert.equal(productStore.get('4g-ai-gps-dashcam').sellingPrice, 14999);
  assert.equal(productStore.get('cp-plus-4ch-cctv-kit').category, 'cctv');
  assert.equal(productStore.get('cp-plus-8ch-cctv-kit').category, 'cctv');

  const simpleDashcam = productStore.get('simple-dashcam');
  assert.ok(simpleDashcam);
  assert.equal(simpleDashcam.category, 'dash-cameras');
  assert.equal(simpleDashcam.sellingPrice, 12000);
  assert.equal(simpleDashcam.primaryImage, '/products/simple-dashcam.jpg');
  assert.equal(isGpsProduct(simpleDashcam), false);
  assert.equal(isGpsProduct(seedProducts.find((p) => p.slug === '4g-ai-gps-dashcam')), true);
});
