const prisma = require('../config/db');
const { razorpayInstance } = require('../config/razorpay');
const audit = require('./securityAudit');
const { cancelPendingOrder } = require('./checkoutStock');

const paymentStates = ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
const holdDurationMs = 20 * 60_000;
const checkIntervalMs = 60_000;

async function withPaymentDeadline(operation) {
  let timer;
  try {
    return await Promise.race([
      operation(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Payment gateway timeout')), 8000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

const orderAmount = (order) => Math.round(order.totalAmount * 100);

async function getGatewayPayments(gatewayOrderId) {
  const result = await withPaymentDeadline(() => razorpayInstance.orders.fetchPayments(gatewayOrderId));
  if (!Array.isArray(result.items)) throw new Error('Missing gateway payment list');
  return result.items;
}

async function isGatewayOrderUnpaid(gatewayOrderId, payments) {
  const attempts = payments ?? await getGatewayPayments(gatewayOrderId);
  if (attempts.some((payment) => payment.status !== 'failed')) return false;
  const gatewayOrder = await withPaymentDeadline(() => razorpayInstance.orders.fetch(gatewayOrderId));
  return gatewayOrder.id === gatewayOrderId && ['created', 'attempted'].includes(gatewayOrder.status) && gatewayOrder.amount_paid === 0;
}

async function linkGatewayOrder(order, gatewayOrder) {
  if (!gatewayOrder?.id || gatewayOrder.receipt !== order.orderNumber ||
      gatewayOrder.amount !== orderAmount(order) || gatewayOrder.currency !== order.currency) {
    throw new Error('Gateway order does not match checkout');
  }
  await prisma.order.updateMany({
    where: { id: order.id, razorpayOrderId: null, status: 'PENDING' },
    data: { razorpayOrderId: gatewayOrder.id },
  });
  return prisma.order.findUnique({ where: { id: order.id } });
}

async function startGatewayOrder(order) {
  const now = new Date();
  const started = await prisma.order.updateMany({
    where: { id: order.id, status: 'PENDING', stockHoldUntil: { gt: now }, gatewayCreateStartedAt: null, razorpayOrderId: null },
    data: { gatewayCreateStartedAt: now },
  });
  if (!started.count) return prisma.order.findUnique({ where: { id: order.id } });

  const gatewayOrder = await withPaymentDeadline(() => razorpayInstance.orders.create({
    amount: orderAmount(order), currency: order.currency, receipt: order.orderNumber,
    notes: { orderNumber: order.orderNumber },
  }));
  return linkGatewayOrder(order, gatewayOrder);
}

async function settleCapturedPayment(order, payment, signature = null) {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: { id: order.id, status: { in: ['PENDING', 'CANCELLED'] }, stockReleasedAt: null },
      data: {
        status: 'PAID', razorpayPaymentId: payment.id, ...(signature ? { razorpaySignature: signature } : {}),
        checkoutOwnerId: null, nextPaymentCheckAt: null,
      },
    });
    if (claimed.count === 1) {
      for (const item of Array.isArray(order.cartSnapshot) ? order.cartSnapshot : []) {
        await tx.cartItem.deleteMany({
          where: { id: item.id, userId: order.userId, quantity: item.quantity, planDuration: item.planDuration },
        });
      }
    } else {
      await tx.order.updateMany({
        where: { id: order.id, status: { in: ['CANCELLED'] }, stockReleasedAt: { not: null }, razorpayPaymentId: null },
        data: { status: 'PAYMENT_REVIEW', razorpayPaymentId: payment.id, razorpaySignature: signature },
      });
    }
    return tx.order.findUnique({ where: { id: order.id }, include: { items: true } });
  });
}

async function applyCapturedEvent(event) {
  const order = await prisma.order.findUnique({ where: { razorpayOrderId: event.gatewayOrderId } });
  let state = 'REVIEW';
  if (!order && Date.now() - event.createdAt.getTime() < 24 * 60 * 60_000) {
    state = 'PENDING';
  } else if (order && event.amount === orderAmount(order) && event.currency === order.currency) {
    const updated = order.razorpayPaymentId ? order : await settleCapturedPayment(order, { id: event.paymentId });
    if (updated?.razorpayPaymentId === event.paymentId && paymentStates.includes(updated.status)) state = 'APPLIED';
  }

  const changed = await prisma.capturedPaymentEvent.updateMany({
    where: { paymentId: event.paymentId, state: 'PENDING' },
    data: { state, nextAttemptAt: new Date(Date.now() + checkIntervalMs) },
  });
  if (changed.count && state === 'REVIEW') audit('payment_needs_reconciliation', { route: '/api/orders/webhook' });
}

async function recoverCheckout(order) {
  const expired = order.stockHoldUntil.getTime() <= Date.now();
  if (!order.razorpayOrderId && order.gatewayCreateStartedAt) {
    const result = await withPaymentDeadline(() => razorpayInstance.orders.all({ receipt: order.orderNumber, count: 2 }));
    if (!Array.isArray(result.items)) throw new Error('Missing gateway order list');
    const matches = result.items.filter((item) => item.receipt === order.orderNumber);
    if (matches.length > 1) throw new Error('Multiple gateway orders for checkout');
    if (matches.length === 1) order = await linkGatewayOrder(order, matches[0]);
  }
  if (order.status !== 'PENDING') return;
  if (!order.razorpayOrderId) {
    if (expired) await cancelPendingOrder(order, { expiredOnly: true });
    return;
  }

  const payments = await getGatewayPayments(order.razorpayOrderId);
  const captured = payments.find((payment) => payment.status === 'captured');
  if (captured) {
    if (captured.order_id !== order.razorpayOrderId || captured.amount !== orderAmount(order) || captured.currency !== order.currency) {
      audit('payment_needs_reconciliation', { route: '/api/orders/verify' });
      return;
    }
    const updated = await settleCapturedPayment(order, captured);
    if (updated?.status === 'PAYMENT_REVIEW') audit('payment_needs_reconciliation', { route: '/api/orders/verify' });
    return;
  }
  if (expired && await isGatewayOrderUnpaid(order.razorpayOrderId, payments)) {
    await cancelPendingOrder(order, { expiredOnly: true });
  }
}

async function processPaymentWork() {
  const now = new Date();
  const events = await prisma.capturedPaymentEvent.findMany({
    where: { state: 'PENDING', nextAttemptAt: { lte: now } }, orderBy: { nextAttemptAt: 'asc' }, take: 25,
  });
  for (const event of events) {
    try {
      await applyCapturedEvent(event);
    } catch (error) {
      console.error('Payment event recovery deferred:', error.code || error.name);
      await prisma.capturedPaymentEvent.updateMany({
        where: { paymentId: event.paymentId, state: 'PENDING' },
        data: { nextAttemptAt: new Date(Date.now() + checkIntervalMs) },
      });
    }
  }
  if (!razorpayInstance) return;

  const orders = await prisma.order.findMany({
    where: { status: 'PENDING', stockHoldUntil: { not: null }, nextPaymentCheckAt: { lte: now } },
    orderBy: { nextPaymentCheckAt: 'asc' }, take: 10,
  });
  await Promise.all(orders.map(async (order) => {
    const claimed = await prisma.order.updateMany({
      where: { id: order.id, status: 'PENDING', nextPaymentCheckAt: order.nextPaymentCheckAt },
      data: { nextPaymentCheckAt: new Date(Date.now() + checkIntervalMs) },
    });
    if (!claimed.count) return;
    try {
      await recoverCheckout(order);
    } catch (error) {
      console.error('Checkout recovery deferred:', error.code || error.statusCode || error.name);
    }
  }));
}

module.exports = {
  paymentStates, holdDurationMs, startGatewayOrder, settleCapturedPayment, applyCapturedEvent,
  processPaymentWork, withPaymentDeadline, isGatewayOrderUnpaid,
};
