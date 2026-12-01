require('dotenv').config();
require('./src/config/validateEnv')();
require('./src/config/validateUploadStorage')();
const app = require('./src/app');
const prisma = require('./src/config/db');
const { bootstrapAdmin } = require('./src/services/adminBootstrap');
const { syncBuiltInCatalog } = require('./src/services/catalogSync');
const { pruneUnusedUploads } = require('./src/services/uploadCleanup');
const { processPaymentWork } = require('./src/services/checkoutPayments');
const seedProducts = require('./prisma/products.seed.json');
const seedReviewsBySlug = require('./prisma/productReviews.seed.json');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    const adminStatus = await bootstrapAdmin(prisma);
    if (adminStatus === 'created') console.log('Administrator account created.');
    if (adminStatus === 'incomplete') console.warn('Administrator bootstrap skipped: set ADMIN_EMAIL, ADMIN_MOBILE (10 digits), and ADMIN_PASSWORD.');
    if (adminStatus === 'conflict') console.warn('Administrator bootstrap skipped: admin email or mobile is already assigned to another account.');
  } catch (error) {
    console.error('Administrator bootstrap failed:', error);
  }

  try {
    const summary = await syncBuiltInCatalog(prisma, {
      products: seedProducts,
      reviewsBySlug: seedReviewsBySlug,
      syncProductInfo: process.env.SYNC_PRODUCT_INFO === 'true',
    });
    if (summary.newlyAdded > 0 || summary.addedReviews > 0) {
      console.log(`Catalog auto-synced (+${summary.newlyAdded} products, +${summary.addedReviews} reviews).`);
    }
  } catch (error) {
    console.error('Built-in catalog sync failed:', error);
  }

  app.listen(PORT, () => {
    const recoverPayments = async () => {
      try {
        await processPaymentWork();
      } catch (error) {
        console.error('Payment recovery worker:', error.code || error.name);
      } finally {
        setTimeout(recoverPayments, 10_000).unref();
      }
    };
    recoverPayments();
    console.log(`\n======================================================`);
    console.log(`🚀 Advait Teleservices Backend running on port ${PORT}`);
    console.log(`📦 Database: PostgreSQL`);
    console.log(`📱 SMS OTP Mode: ${process.env.SMS_DEV_MODE === 'true' ? 'Development Mode' : process.env.SMS_API_KEY ? 'Advait Digital' : process.env.SMS_GATEWAY_URL ? 'External Gateway' : 'Unconfigured'}`);
    console.log(`💳 Razorpay: ${process.env.PAYMENTS_ENABLED !== 'true' ? 'Disabled' : process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_') ? 'Live' : 'Test/Unconfigured'}`);
    console.log(`======================================================\n`);
  });
}

start();

// Files left by interrupted product saves are safe to remove after one day.
const cleanOldUploads = () => pruneUnusedUploads()
  .then((removed) => { if (removed) console.log(`Removed ${removed} unused product images.`); })
  .catch((error) => console.error('Could not clean old product images:', error));
cleanOldUploads();
setInterval(cleanOldUploads, 24 * 60 * 60 * 1000).unref();

const cleanAuthRecords = async () => {
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  try {
    await Promise.all([
      prisma.authSession.deleteMany({ where: { idleUntil: { lte: now } } }),
      prisma.authRateLimit.deleteMany({ where: { expiresAt: { lte: now } } }),
      prisma.otpVerification.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - dayMs) } } }),
      prisma.otpRequestQuota.deleteMany({
        where: { day: { lt: new Date(now.getTime() - 2 * dayMs).toISOString().slice(0, 10) } },
      }),
    ]);
  } catch (error) {
    console.error('Could not clean expired authentication records:', error.code || error.name);
  }
};
cleanAuthRecords();
setInterval(cleanAuthRecords, 60 * 60 * 1000).unref();

function cleanVisitIdentifiers() {
  const before = new Date(Date.now() - 48 * 60 * 60 * 1000);
  return prisma.storefrontVisit.deleteMany({ where: { createdAt: { lt: before } } }).catch((error) => {
    console.error('Could not clean expired visit identifiers:', error.code || error.name);
  });
}
cleanVisitIdentifiers();
setInterval(cleanVisitIdentifiers, 60 * 60 * 1000).unref();
