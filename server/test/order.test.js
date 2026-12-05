const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const dbPath = require.resolve('../src/config/db');
const razorpayPath = require.resolve('../src/config/razorpay');
let order;
let payment;
let deletedCartRows;
let restockedQuantity;
let gatewayPayments;
let gatewayOrder;
let paymentLookupError;
const events = new Map();
const prisma = {
  order: {
    findUnique: async ({ where }) => {
      const found = where.id === order.id || (where.razorpayOrderId && where.razorpayOrderId === order.razorpayOrderId);
      return found && (!where.userId || where.userId === order.userId) ? { ...order } : null;
    },
    updateMany: async ({ where, data }) => {
      const statuses = where.status.in || [where.status];
      if (where.id !== order.id || !statuses.includes(order.status)) return { count: 0 };
      if (where.stockReleasedAt === null && order.stockReleasedAt) return { count: 0 };
      if (where.stockReleasedAt?.not === null && !order.stockReleasedAt) return { count: 0 };
      for (const field of ['userId', 'razorpayOrderId', 'gatewayCreateStartedAt', 'razorpayPaymentId', 'razorpaySignature']) {
        if (where[field] !== undefined && where[field] !== (order[field] ?? null)) return { count: 0 };
      }
      Object.assign(order, data);
      return { count: 1 };
    },
  },
  cartItem: { deleteMany: async () => { deletedCartRows += 1; return { count: 1 }; } },
  product: { update: async ({ data }) => { restockedQuantity += data.availableStock.increment; } },
  capturedPaymentEvent: {
    createMany: async ({ data, skipDuplicates }) => {
      assert.equal(skipDuplicates, true);
      if (!events.has(data.paymentId)) events.set(data.paymentId, { ...data, state: 'PENDING', createdAt: new Date() });
    },
    findUniqueOrThrow: async ({ where }) => events.get(where.paymentId),
    updateMany: async ({ where, data }) => {
      const event = events.get(where.paymentId);
      if (event?.state !== where.state) return { count: 0 };
      Object.assign(event, data);
      return { count: 1 };
    },
  },
  $transaction: async (fn) => fn(prisma),
};
const gateway = {
  payments: { fetch: async () => payment },
  orders: {
    fetchPayments: async () => {
      if (paymentLookupError) throw paymentLookupError;
      return { items: gatewayPayments };
    },
    fetch: async () => gatewayOrder,
  },
};
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: prisma };
require.cache[razorpayPath] = {
  id: razorpayPath, filename: razorpayPath, loaded: true,
  exports: { razorpayInstance: gateway, key_id: 'rzp_test_example', key_secret: 'test-secret' },
};
const controller = require('../src/controllers/orderController');
const { getOrderPlanDuration } = require('../src/utils/productOptions');

const response = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
  sendStatus(code) { this.statusCode = code; return this; },
});
const request = (body, userId = 'customer-1') => ({ body, user: { id: userId }, get: () => null });
const signatureFor = (orderId, paymentId) => crypto.createHmac('sha256', 'test-secret').update(`${orderId}|${paymentId}`).digest('hex');

test.beforeEach(() => {
  order = {
    id: 'local-order-1', userId: 'customer-1', status: 'PENDING',
    razorpayOrderId: 'order_real_1', totalAmount: 3200, currency: 'INR',
    cartSnapshot: [{ id: 'cart-1', quantity: 1 }], items: [],
  };
  payment = { id: 'pay_1', order_id: 'order_real_1', amount: 320000, currency: 'INR', status: 'captured' };
  deletedCartRows = 0;
  restockedQuantity = 0;
  gatewayPayments = [];
  gatewayOrder = { id: order.razorpayOrderId, status: 'created', amount_paid: 0 };
  paymentLookupError = null;
  events.clear();
});

test('rejects incomplete payment evidence', async () => {
  const res = response();
  await controller.verifyPayment(request({ orderId: order.id }), res);
  assert.equal(res.statusCode, 400);
  assert.equal(order.status, 'PENDING');
});

test('new orders record the default SIM choice for quick-add GPS devices and preserve explicit choices', () => {
  const gps = { category: 'vehicle-gps' };
  const dashcam = { category: 'dash-cameras', specs: { connectivity: 'Wi-Fi (No SIM Required)' } };
  assert.equal(getOrderPlanDuration(gps, '1 Year'), '1 Year · Without SIM');
  for (const sim of ['Without SIM', 'Vodafone SIM', 'Airtel SIM']) {
    assert.equal(getOrderPlanDuration(gps, `1 Year · ${sim}`), `1 Year · ${sim}`);
  }
  assert.equal(getOrderPlanDuration(dashcam, '1 Year'), '1 Year');
});

test('pauses checkout before creating any order when payments are disabled', async () => {
  process.env.PAYMENTS_ENABLED = 'false';
  try {
    const res = response();
    await controller.createOrder(request({}), res);
    assert.equal(res.statusCode, 503);
    assert.match(res.body.message, /temporarily unavailable/);
    assert.equal(order.status, 'PENDING');
  } finally {
    delete process.env.PAYMENTS_ENABLED;
  }
});

test('rejects another customer and a mismatched Razorpay order', async () => {
  const body = { orderId: order.id, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id,
    razorpaySignature: signatureFor(order.razorpayOrderId, payment.id) };
  const other = response();
  await controller.verifyPayment(request(body, 'customer-2'), other);
  assert.equal(other.statusCode, 403);
  const wrong = response();
  await controller.verifyPayment(request({ ...body, razorpayOrderId: 'order_other' }), wrong);
  assert.equal(wrong.statusCode, 400);
  assert.equal(order.status, 'PENDING');
});

test('refuses to disclose another customer’s order', async () => {
  const res = response();
  await controller.getOrderById({ params: { id: order.id }, user: { id: 'customer-2', role: 'CUSTOMER' } }, res);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.order, undefined);
});

test('requires the captured amount and only clears the matching cart snapshot', async () => {
  const body = { orderId: order.id, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id,
    razorpaySignature: signatureFor(order.razorpayOrderId, payment.id) };
  payment.amount = 100;
  const wrongAmount = response();
  await controller.verifyPayment(request(body), wrongAmount);
  assert.equal(wrongAmount.statusCode, 400);
  payment.amount = 320000;
  const paid = response();
  await controller.verifyPayment(request(body), paid);
  assert.equal(paid.statusCode, 200);
  assert.equal(order.status, 'PAID');
  assert.equal(deletedCartRows, 1);
  const repeat = response();
  await controller.verifyPayment(request(body), repeat);
  assert.equal(repeat.statusCode, 200);
  assert.equal(deletedCartRows, 1);
});

test('requires a signed captured-payment webhook', async () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'webhook-test-secret';
  const raw = Buffer.from(JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: payment } } }));
  const bad = response();
  await controller.paymentWebhook({ body: raw, get: () => 'bad' }, bad);
  assert.equal(bad.statusCode, 400);
  assert.equal(order.status, 'PENDING');
  const sig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');
  const good = response();
  await controller.paymentWebhook({ body: raw, get: () => sig }, good);
  assert.equal(good.statusCode, 200);
  assert.equal(order.status, 'PAID');
  const repeat = response();
  await controller.paymentWebhook({ body: raw, get: () => sig }, repeat);
  assert.equal(repeat.statusCode, 200);
  assert.equal(deletedCartRows, 1);
  const conflict = response();
  const conflictingBody = Buffer.from(JSON.stringify({
    event: 'payment.captured', payload: { payment: { entity: { ...payment, id: 'pay_different' } } },
  }));
  const conflictingSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(conflictingBody).digest('hex');
  await controller.paymentWebhook({ body: conflictingBody, get: () => conflictingSig }, conflict);
  assert.equal(conflict.statusCode, 200);
  assert.equal(events.get('pay_different').state, 'REVIEW');
  assert.equal(order.razorpayPaymentId, payment.id);
  assert.equal(deletedCartRows, 1);
});

test('a capture after stock was released is recorded for review without clearing the cart', async () => {
  order.status = 'CANCELLED';
  order.stockReleasedAt = new Date();
  const raw = Buffer.from(JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: payment } } }));
  const signature = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');
  const res = response();
  await controller.paymentWebhook({ body: raw, get: () => signature }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(order.status, 'PAYMENT_REVIEW');
  assert.equal(order.razorpayPaymentId, payment.id);
  assert.equal(events.get(payment.id).state, 'REVIEW');
  assert.equal(deletedCartRows, 0);
});

const cancel = async (userId = order.userId) => {
  const res = response();
  await controller.cancelOrder({ params: { id: order.id }, user: { id: userId } }, res);
  return res;
};

test('a customer can cancel their unpaid order and concurrent repeats release stock once', async () => {
  order.reservedStock = [{ productId: 'product-1', quantity: 2 }];
  const [first, repeated] = await Promise.all([cancel(), cancel()]);
  assert.equal(first.statusCode, 200);
  assert.equal(repeated.statusCode, 200);
  assert.equal(order.status, 'CANCELLED');
  assert.ok(order.stockReleasedAt instanceof Date);
  assert.equal(restockedQuantity, 2);
  assert.equal(deletedCartRows, 0);
});

test('cancellation blocks other customers and orders with successful or active payments', async () => {
  assert.equal((await cancel('customer-2')).statusCode, 404);
  gatewayPayments = [{ status: 'authorized' }];
  assert.equal((await cancel()).statusCode, 409);
  gatewayPayments = [];
  gatewayOrder = { ...gatewayOrder, status: 'paid', amount_paid: 320000 };
  assert.equal((await cancel()).statusCode, 409);
  assert.equal(order.status, 'PENDING');
  assert.equal(restockedQuantity, 0);
});

test('cancellation fails safely when the provider is unavailable or a checkout is still being created', async () => {
  paymentLookupError = new Error('Simulated payment lookup failure');
  assert.equal((await cancel()).statusCode, 503);
  order.razorpayOrderId = null;
  order.stockHoldUntil = new Date();
  order.gatewayCreateStartedAt = new Date();
  assert.equal((await cancel()).statusCode, 409);
  assert.equal(order.status, 'PENDING');
  order.gatewayCreateStartedAt = null;
  assert.equal((await cancel()).statusCode, 200);
  assert.equal(order.status, 'CANCELLED');
});

test('an order Razorpay cannot look up stays pending and directs the customer to support', async () => {
  paymentLookupError = { statusCode: 400, error: { code: 'BAD_REQUEST_ERROR' } };
  const res = await cancel();
  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /Contact support/);
  assert.equal(order.status, 'PENDING');
  assert.equal(restockedQuantity, 0);
});
