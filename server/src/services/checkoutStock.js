const prisma = require('../config/db');

class StockUnavailableError extends Error {}

async function reserveStock(tx, cartItems) {
  const quantities = new Map();
  for (const { product, quantity } of cartItems) {
    const previous = quantities.get(product.id)?.quantity || 0;
    quantities.set(product.id, { product, quantity: previous + quantity });
  }

  const reservations = [];
  // Every checkout and release locks products in the same order.
  for (const productId of [...quantities.keys()].sort()) {
    const { product, quantity } = quantities.get(productId);
    const tracked = product.availableStock != null;
    const updated = await tx.product.updateMany({
      where: {
        id: productId,
        inStock: true,
        sellingPrice: product.sellingPrice,
        availableStock: tracked ? { gte: quantity } : null,
      },
      data: { availableStock: tracked ? { decrement: quantity } : null },
    });
    if (!updated.count) throw new StockUnavailableError(`${product.title} changed or has insufficient stock. Review your cart and try again.`);
    if (tracked) reservations.push({ productId, quantity });
  }
  return reservations;
}

async function cancelPendingOrder(order, { expiredOnly = false } = {}) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const released = await tx.order.updateMany({
      where: {
        id: order.id, userId: order.userId, status: 'PENDING', stockReleasedAt: null,
        razorpayOrderId: order.razorpayOrderId, gatewayCreateStartedAt: order.gatewayCreateStartedAt,
        razorpayPaymentId: null,
        ...(expiredOnly ? { stockHoldUntil: { lte: now } } : { razorpaySignature: null }),
      },
      data: { status: 'CANCELLED', stockReleasedAt: now, checkoutOwnerId: null, nextPaymentCheckAt: null },
    });
    if (!released.count) return false;
    for (const { productId, quantity } of order.reservedStock || []) {
      await tx.product.update({ where: { id: productId }, data: { availableStock: { increment: quantity } } });
    }
    return true;
  });
}

module.exports = { reserveStock, cancelPendingOrder, StockUnavailableError };
