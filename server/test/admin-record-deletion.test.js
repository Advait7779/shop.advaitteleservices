const test = require('node:test');
const assert = require('node:assert/strict');

const dbPath = require.resolve('../src/config/db');
const prisma = { order: {}, capturedPaymentEvent: {}, user: {} };
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: prisma };

const { deleteTestOrderAdmin, getAllOrdersAdmin } = require('../src/controllers/adminOrderController');
const { deleteCustomerAdmin } = require('../src/controllers/adminCustomerController');
const { requirePermission } = require('../src/middleware/authMiddleware');

const response = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const pendingLegacyOrder = {
  status: 'PENDING', updatedAt: new Date('2026-11-26T10:00:00Z'), razorpayOrderId: 'order_test',
  razorpayPaymentId: null, razorpaySignature: null, gatewayCreateStartedAt: null,
  stockHoldUntil: null, stockReleasedAt: null,
};

async function deleteOrder(verifiedUnpaid) {
  const res = response();
  await deleteTestOrderAdmin({ params: { id: 'order-id' }, body: { verifiedUnpaid } }, res);
  return res;
}

test('only owners have permission to delete test records', () => {
  const permission = requirePermission('delete-test-records');
  for (const adminAccess of ['SUPPORT', 'CATALOG', 'FULFILLMENT']) {
    const res = response();
    permission({ user: { adminAccess } }, res, () => assert.fail('Staff was granted deletion access'));
    assert.equal(res.statusCode, 403);
  }
  assert.equal(permission({ user: { adminAccess: 'OWNER' } }, response(), () => 'allowed'), 'allowed');
});

test('owner order list exposes deletion eligibility without exposing payment identifiers', async () => {
  prisma.order.findMany = async () => [pendingLegacyOrder];
  prisma.order.count = async () => 1;
  const res = response();
  await getAllOrdersAdmin({ query: {}, user: { role: 'ADMIN', adminAccess: 'OWNER' } }, res);
  assert.equal(res.statusCode, 200);
  const [order] = res.body.orders;
  assert.equal(order.canDeleteTestOrder, true);
  assert.equal(order.needsPaymentConfirmation, true);
  for (const field of ['razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature']) {
    assert.equal(Object.hasOwn(order, field), false);
  }
});

test('an older gateway order can be deleted only after verification and without captured event evidence', async () => {
  prisma.order.findUnique = async () => pendingLegacyOrder;
  prisma.order.deleteMany = async () => assert.fail('Unverified order deletion');
  prisma.capturedPaymentEvent.findFirst = async () => null;
  assert.equal((await deleteOrder()).statusCode, 409);

  prisma.capturedPaymentEvent.findFirst = async () => ({ paymentId: 'pay_test' });
  assert.equal((await deleteOrder(true)).statusCode, 409);

  prisma.capturedPaymentEvent.findFirst = async () => null;
  prisma.order.deleteMany = async ({ where }) => {
    assert.equal(where.id, 'order-id');
    assert.equal(where.updatedAt, pendingLegacyOrder.updatedAt);
    assert.equal(where.razorpayPaymentId, null);
    return { count: 1 };
  };
  assert.equal((await deleteOrder(true)).statusCode, 200);
});

test('paid orders and orders with reserved stock remain protected even with confirmation', async () => {
  prisma.order.deleteMany = async () => assert.fail('Protected order deletion');
  for (const fields of [{ status: 'PAID' }, { razorpayPaymentId: 'pay_test' }, { stockHoldUntil: new Date() }]) {
    prisma.order.findUnique = async () => ({ ...pendingLegacyOrder, ...fields });
    assert.equal((await deleteOrder(true)).statusCode, 409);
  }
});

test('customer deletion is scoped to customer accounts without linked orders', async () => {
  const req = { params: { id: 'customer-id' } };
  prisma.user.deleteMany = async ({ where }) => {
    assert.deepEqual(where, { id: 'customer-id', role: 'CUSTOMER', orders: { none: {} } });
    return { count: 0 };
  };
  prisma.user.count = async () => 1;
  const blocked = response();
  await deleteCustomerAdmin(req, blocked);
  assert.equal(blocked.statusCode, 409);
  prisma.user.deleteMany = async () => ({ count: 1 });
  const deleted = response();
  await deleteCustomerAdmin(req, deleted);
  assert.equal(deleted.statusCode, 200);
});
