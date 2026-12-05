const crypto = require('crypto');
const prisma = require('../config/db');
const { parsePagination } = require('../utils/pagination');
const { razorpayInstance, key_id, key_secret } = require('../config/razorpay');
const audit = require('../services/securityAudit');
const { getOrderPlanDuration, isValidProductPlan } = require('../utils/productOptions');
const { reserveStock, cancelPendingOrder, StockUnavailableError } = require('../services/checkoutStock');
const {
  paymentStates, holdDurationMs, startGatewayOrder, settleCapturedPayment, applyCapturedEvent, withPaymentDeadline,
  isGatewayOrderUnpaid,
} = require('../services/checkoutPayments');

const moneyPaise = (price) => Math.round(price * 100);
const publicOrder = ({ checkoutKey, checkoutOwnerId, cartSnapshot, reservedStock, gatewayCreateStartedAt,
  nextPaymentCheckAt, razorpaySignature, ...order }) => order;
const canRequestCancellation = (order) => order.status === 'PENDING' &&
  !order.razorpayPaymentId && !order.razorpaySignature && Boolean(
    order.razorpayOrderId || (order.stockHoldUntil && !order.gatewayCreateStartedAt),
  );
const safeAddress = (user, custom) => {
  const input = custom && typeof custom === 'object' && !Array.isArray(custom) ? custom : {};
  const value = (key, fallback) => typeof input[key] === 'string' && input[key].trim()
    ? input[key].trim() : fallback;
  const address = {
    fullName: value('fullName', user.fullName),
    mobileNumber: user.mobileNumber,
    addressLine1: value('addressLine1', user.addressLine1),
    addressLine2: typeof input.addressLine2 === 'string' ? input.addressLine2.trim() : user.addressLine2 || '',
    city: value('city', user.city),
    pincode: value('pincode', user.pincode),
  };
  return address.fullName && address.addressLine1 && address.city && /^\d{6}$/.test(address.pincode)
    ? address : null;
};

const checkoutResponse = (order, user) => ({
  success: true,
  orderId: order.id,
  orderNumber: order.orderNumber,
  checkoutKey: order.checkoutKey,
  stockHoldUntil: order.stockHoldUntil,
  amount: order.totalAmount,
  currency: order.currency,
  razorpayOrderId: order.razorpayOrderId,
  keyId: key_id,
  customer: { name: user.fullName, contact: user.mobileNumber, address: order.shippingAddress },
});

async function respondToCheckout(order, req, res) {
  if (order.userId !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied.' });
  if (paymentStates.includes(order.status) || order.status === 'PAYMENT_REVIEW') {
    return res.json({ success: true, orderId: order.id, showOrderStatus: true });
  }
  if (order.status !== 'PENDING') {
    return res.status(409).json({ success: false, code: 'CHECKOUT_ENDED', message: 'This checkout has ended. Review your cart and retry.' });
  }
  if (order.razorpaySignature) {
    return res.json({ success: true, orderId: order.id, showOrderStatus: true, paymentPending: true });
  }
  if (order.stockHoldUntil && Array.isArray(order.cartSnapshot)) {
    const cartItems = await prisma.cartItem.findMany({
      where: { userId: req.user.id }, select: { id: true, quantity: true, planDuration: true },
    });
    const currentItems = new Map(cartItems.map((item) => [item.id, item]));
    const matchingCart = cartItems.length === order.cartSnapshot.length && order.cartSnapshot.every((item) => {
      const current = currentItems.get(item.id);
      return current?.quantity === item.quantity && (!item.planDuration || current.planDuration === item.planDuration);
    });
    const address = safeAddress(req.user, req.body.customAddress);
    const matchingAddress = address && Object.keys(address).every((key) => address[key] === order.shippingAddress[key]);
    if (!matchingCart || !matchingAddress) {
      return res.status(409).json({
        success: false, message: 'A checkout is already open for your previous cart or address. Restore those details to resume, or try after it expires.',
      });
    }
  }

  if (!order.razorpayOrderId && order.stockHoldUntil && !order.gatewayCreateStartedAt) {
    try {
      order = await startGatewayOrder(order);
    } catch (error) {
      console.error('Gateway order setup pending:', error.code || error.statusCode || error.name);
    }
  }
  if (order.status === 'PENDING' && order.razorpayOrderId && (!order.stockHoldUntil || order.stockHoldUntil > new Date())) {
    return res.json(checkoutResponse(order, req.user));
  }
  return res.status(202).json({
    success: false, pending: true, checkoutKey: order.checkoutKey, orderId: order.id,
    message: 'Your order is being checked. Please retry this checkout shortly.',
  });
}

async function findCheckout(checkoutKey, userId) {
  return await prisma.order.findUnique({ where: { checkoutKey } }) ||
    await prisma.order.findUnique({ where: { checkoutOwnerId: userId } });
}

exports.createOrder = async (req, res) => {
  try {
    if (process.env.PAYMENTS_ENABLED !== 'true') {
      return res.status(503).json({ success: false, message: 'Online payments are temporarily unavailable.' });
    }
    if (!razorpayInstance || !key_id || !key_secret) {
      return res.status(503).json({ success: false, message: 'Payment gateway is not configured.' });
    }
    const checkoutKey = req.body.checkoutKey;
    if (typeof checkoutKey !== 'string' || !/^[0-9a-f-]{36}$/i.test(checkoutKey)) {
      return res.status(400).json({ success: false, message: 'Invalid checkout request.' });
    }
    const existing = await findCheckout(checkoutKey, req.user.id);
    if (existing) return await respondToCheckout(existing, req, res);

    const cartItems = await prisma.cartItem.findMany({
      where: { userId: req.user.id }, include: { product: true },
    });
    if (!cartItems.length) return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    for (const item of cartItems) {
      const price = item.product.sellingPrice;
      if (!item.product.inStock || !isValidProductPlan(item.product, item.planDuration) ||
          !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 100 ||
          !Number.isFinite(price) || price <= 0 || Math.abs(moneyPaise(price) - price * 100) > 0.000001) {
        return res.status(400).json({ success: false, message: 'Your cart contains an unavailable or invalid item. Please review it.' });
      }
    }
    const amountPaise = cartItems.reduce((sum, item) => sum + moneyPaise(item.product.sellingPrice) * item.quantity, 0);
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 100 || amountPaise > 2147483647) {
      return res.status(400).json({ success: false, message: 'Invalid order total.' });
    }
    const shippingAddress = safeAddress(req.user, req.body.customAddress);
    if (!shippingAddress) return res.status(400).json({ success: false, message: 'Enter a valid shipping address and PIN.' });

    const now = Date.now();
    let order;
    try {
      order = await prisma.$transaction(async (tx) => tx.order.create({ data: {
        checkoutKey,
        checkoutOwnerId: req.user.id,
        orderNumber: `ADV-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        userId: req.user.id,
        totalAmount: amountPaise / 100,
        currency: 'INR',
        status: 'PENDING',
        shippingAddress,
        reservedStock: await reserveStock(tx, cartItems),
        stockHoldUntil: new Date(now + holdDurationMs),
        nextPaymentCheckAt: new Date(now + 30_000),
        cartSnapshot: cartItems.map((item) => ({ id: item.id, quantity: item.quantity, planDuration: item.planDuration })),
        items: { create: cartItems.map((item) => ({
          productId: item.productId,
          productTitle: item.product.title,
          planDuration: getOrderPlanDuration(item.product, item.planDuration),
          unitPrice: item.product.sellingPrice,
          quantity: item.quantity,
          subtotal: moneyPaise(item.product.sellingPrice) * item.quantity / 100,
        })) },
      } }));
    } catch (error) {
      if (error.code !== 'P2002' && !(error instanceof StockUnavailableError)) throw error;
      order = await findCheckout(checkoutKey, req.user.id);
      if (!order && error instanceof StockUnavailableError) {
        return res.status(409).json({ success: false, message: error.message });
      }
      if (!order) throw error;
    }
    return await respondToCheckout(order, req, res);
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ success: false, message: 'Checkout already started. Please retry.' });
    console.error('Create order error:', error.code || error.name);
    return res.status(500).json({ success: false, message: 'Failed to create order.' });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    if (![orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature].every((value) => typeof value === 'string' && value)) {
      return res.status(400).json({ success: false, message: 'Payment details are incomplete.' });
    }
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.userId !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied.' });
    if (order.status === 'PAYMENT_REVIEW') {
      return res.status(202).json({ success: false, pending: true, message: 'Your payment is under review. Check your order status.' });
    }
    if (order.razorpayPaymentId) {
      return order.razorpayPaymentId === razorpayPaymentId
        ? res.json({ success: true, order: publicOrder(order) })
        : res.status(409).json({ success: false, message: 'Order was already paid.' });
    }
    if (!['PENDING', 'CANCELLED'].includes(order.status) || !order.razorpayOrderId || order.razorpayOrderId !== razorpayOrderId || !razorpayInstance) {
      return res.status(400).json({ success: false, message: 'Payment does not match this order.' });
    }
    const expected = crypto.createHmac('sha256', key_secret)
      .update(`${order.razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
    if (!/^[a-f0-9]{64}$/i.test(razorpaySignature) ||
        !crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(razorpaySignature, 'hex'))) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' });
    }
    if (order.stockHoldUntil) {
      await prisma.order.updateMany({
        where: { id: order.id, status: 'PENDING', razorpaySignature: null },
        data: { razorpaySignature, nextPaymentCheckAt: new Date() },
      });
    }
    const payment = await withPaymentDeadline(() => razorpayInstance.payments.fetch(razorpayPaymentId));
    if (payment.id !== razorpayPaymentId || payment.order_id !== order.razorpayOrderId ||
        payment.amount !== moneyPaise(order.totalAmount) || payment.currency !== order.currency) {
      return res.status(400).json({ success: false, message: 'Payment amount or order does not match.' });
    }
    if (payment.status !== 'captured') {
      return res.status(202).json({ success: false, pending: true, message: 'Payment is awaiting capture. Your order will update automatically.' });
    }
    const updated = await settleCapturedPayment(order, payment, razorpaySignature);
    if (updated?.status === 'PAYMENT_REVIEW') {
      audit('payment_needs_reconciliation', { route: '/api/orders/verify' });
      return res.status(202).json({ success: false, pending: true, message: 'Your payment is under review. Check your order status.' });
    }
    if (updated?.razorpayPaymentId !== razorpayPaymentId) {
      audit('payment_needs_reconciliation', { route: '/api/orders/verify' });
      return res.status(409).json({ success: false, message: 'Payment needs reconciliation. Check your order status.' });
    }
    return res.json({ success: true, message: 'Payment verified.', order: publicOrder(updated) });
  } catch (error) {
    console.error('Verify payment error:', error.statusCode || error.code || error.name || 'unknown');
    return res.status(502).json({ success: false, message: 'Could not verify payment. Please check your order shortly.' });
  }
};

exports.paymentWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.get('x-razorpay-signature');
    if (!secret || !Buffer.isBuffer(req.body) || !signature || !/^[a-f0-9]{64}$/i.test(signature)) {
      return res.sendStatus(400);
    }
    const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'))) return res.sendStatus(400);
    const event = JSON.parse(req.body.toString('utf8'));
    if (event.event !== 'payment.captured') return res.sendStatus(200);
    const payment = event.payload?.payment?.entity;
    if (typeof payment?.id !== 'string' || !payment.id || typeof payment?.order_id !== 'string' || !payment.order_id ||
        payment.status !== 'captured' || !Number.isInteger(payment.amount) || payment.amount < 1 ||
        payment.amount > 2147483647 || typeof payment.currency !== 'string') return res.sendStatus(400);
    await prisma.capturedPaymentEvent.createMany({
      data: { paymentId: payment.id, gatewayOrderId: payment.order_id, amount: payment.amount, currency: payment.currency },
      skipDuplicates: true,
    });
    const saved = await prisma.capturedPaymentEvent.findUniqueOrThrow({ where: { paymentId: payment.id } });
    if (saved.state === 'PENDING') await applyCapturedEvent(saved).catch((error) => {
      console.error('Payment event queued for retry:', error.code || error.name);
    });
    return res.sendStatus(200);
  } catch (error) {
    console.error('Payment webhook error:', error.code || error.name);
    return res.sendStatus(500);
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id }, include: { items: { include: { product: true } } },
    });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    return res.json({ success: true, order: publicOrder(order) });
  } catch (error) {
    console.error('Get order error:', error.code || error.name);
    return res.status(500).json({ success: false, message: 'Failed to retrieve order.' });
  }
};

exports.cancelOrder = async (req, res) => {
  const paymentCheckUnavailable = () => res.status(503).json({
    success: false, message: 'Could not check your payment status. Try again shortly.',
  });
  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id, userId: req.user.id } });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.status === 'CANCELLED') return res.json({ success: true, status: 'CANCELLED' });
    if (!canRequestCancellation(order)) {
      return res.status(409).json({ success: false, message: 'This order cannot be cancelled online. Check its status or contact support.' });
    }

    if (order.razorpayOrderId) {
      if (!razorpayInstance) return paymentCheckUnavailable();
      try {
        if (!(await isGatewayOrderUnpaid(order.razorpayOrderId))) {
          return res.status(409).json({ success: false, message: 'This order already has a payment or a payment in progress. Check its status or contact support.' });
        }
      } catch (error) {
        console.error('Cancellation payment check failed:', order.orderNumber, error.statusCode || error.code || error.name);
        if ([400, 401, 403, 404].includes(error.statusCode)) {
          return res.status(409).json({
            success: false, message: 'We could not verify payment for this order. Contact support with your order number to request cancellation.',
          });
        }
        return paymentCheckUnavailable();
      }
    }

    const cancelled = await cancelPendingOrder(order);
    if (!cancelled) {
      const latest = await prisma.order.findUnique({ where: { id: order.id, userId: req.user.id }, select: { status: true } });
      if (latest?.status !== 'CANCELLED') {
        return res.status(409).json({ success: false, message: 'This order changed while cancellation was being checked. Refresh your orders and try again.' });
      }
    }
    return res.json({ success: true, status: 'CANCELLED' });
  } catch (error) {
    console.error('Cancel order failed:', error.code || error.name);
    return res.status(500).json({ success: false, message: 'Could not cancel this order. Please try again.' });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    let pagination;
    try { pagination = parsePagination(req.query, { defaultLimit: 10, maxLimit: 50 }); }
    catch (error) { return res.status(400).json({ success: false, message: error.message }); }
    const where = { userId: req.user.id };
    const [orders, totalCount] = await Promise.all([
      prisma.order.findMany({
        where,
        select: {
          id: true, orderNumber: true, totalAmount: true, currency: true,
          status: true, createdAt: true, trackingNumber: true, courierName: true,
          razorpayOrderId: true, razorpayPaymentId: true, razorpaySignature: true,
          stockHoldUntil: true, gatewayCreateStartedAt: true,
          items: { select: { id: true, productTitle: true, planDuration: true, quantity: true, unitPrice: true, subtotal: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: pagination.limit,
        skip: pagination.skip,
      }),
      prisma.order.count({ where }),
    ]);
    const orderHistory = orders.map((order) => {
      const { razorpayOrderId, razorpayPaymentId, stockHoldUntil, ...details } = publicOrder(order);
      return { ...details, canCancel: canRequestCancellation(order) && (!razorpayOrderId || Boolean(razorpayInstance)) };
    });
    return res.json({ success: true, orders: orderHistory, totalCount, page: pagination.page,
      totalPages: Math.max(1, Math.ceil(totalCount / pagination.limit)),
      hasNextPage: pagination.page * pagination.limit < totalCount });
  } catch (error) {
    console.error('Get orders error:', error.code || error.name);
    return res.status(500).json({ success: false, message: 'Failed to retrieve orders.' });
  }
};
