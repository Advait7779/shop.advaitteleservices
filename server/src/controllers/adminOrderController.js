const prisma = require('../config/db');
const smsService = require('../services/smsService');
const { parsePagination } = require('../utils/pagination');
const maskMobile = require('../utils/maskMobile');
const { adminPermissions } = require('../middleware/authMiddleware');
const publicUserFields = { id: true, fullName: true, mobileNumber: true };
const safeOrder = ({ checkoutKey, checkoutOwnerId, cartSnapshot, reservedStock, gatewayCreateStartedAt,
  nextPaymentCheckAt, razorpaySignature, ...order }) => order;

const testOrderPaymentFields = {
  razorpayOrderId: true, razorpayPaymentId: true, razorpaySignature: true,
  gatewayCreateStartedAt: true, stockHoldUntil: true, stockReleasedAt: true,
};

function canDeleteTestOrder(order) {
  if (order.razorpayPaymentId || order.razorpaySignature || order.gatewayCreateStartedAt) return false;
  if (order.stockHoldUntil) {
    return order.status === 'CANCELLED' && Boolean(order.stockReleasedAt) && !order.razorpayOrderId;
  }
  return ['PENDING', 'CANCELLED', 'FAILED'].includes(order.status);
}

// GET all orders
exports.getAllOrdersAdmin = async (req, res) => {
  try {
    const { status, search } = req.query;
    let pagination;
    try { pagination = parsePagination(req.query, { defaultLimit: 25 }); }
    catch (error) { return res.status(400).json({ success: false, message: error.message }); }
    const { page, limit, skip } = pagination;
    const canDelete = req.user?.role === 'ADMIN' && adminPermissions(req.user).includes('delete-test-records');

    let where = {};

    if (status && status !== 'ALL') {
      where.status = status.toUpperCase();
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { user: { fullName: { contains: search, mode: 'insensitive' } } },
        { user: { mobileNumber: { contains: search } } },
        { trackingNumber: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [orders, totalCount] = await Promise.all([
      prisma.order.findMany({
        where,
        select: {
          id: true, orderNumber: true, createdAt: true, totalAmount: true,
          status: true, courierName: true, trackingNumber: true,
          ...(canDelete ? testOrderPaymentFields : {}),
          user: {
            select: {
              id: true,
              fullName: true,
              mobileNumber: true,
            },
          },
          items: {
            select: { id: true, productTitle: true, planDuration: true, quantity: true },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit,
        skip,
      }),
      prisma.order.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      orders: orders.map((order) => {
        const { id, orderNumber, createdAt, totalAmount, status, courierName, trackingNumber, items, user } = order;
        return {
          id, orderNumber, createdAt, totalAmount, status, courierName, trackingNumber, items,
          user: user && { ...user, mobileNumber: maskMobile(user.mobileNumber) },
          ...(canDelete ? {
            canDeleteTestOrder: canDeleteTestOrder(order),
            needsPaymentConfirmation: Boolean(order.razorpayOrderId),
          } : {}),
        };
      }),
      totalCount,
      page,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      hasNextPage: page * limit < totalCount,
    });
  } catch (error) {
    console.error('Admin get orders error:', error.code || error.name);
    return res.status(500).json({ success: false, message: 'Failed to retrieve orders.' });
  }
};

exports.deleteTestOrderAdmin = async (req, res) => {
  const id = req.params.id;
  const protectedOrder = () => res.status(409).json({
    success: false, message: 'This order has payment activity or an active checkout and cannot be deleted.',
  });
  try {
    const order = await prisma.order.findUnique({
      where: { id },
      select: { status: true, updatedAt: true, ...testOrderPaymentFields },
    });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (!canDeleteTestOrder(order)) return protectedOrder();

    if (order.razorpayOrderId) {
      const event = await prisma.capturedPaymentEvent.findFirst({
        where: { gatewayOrderId: order.razorpayOrderId },
        select: { paymentId: true },
      });
      if (event) return protectedOrder();
      if (req.body?.verifiedUnpaid !== true) {
        return res.status(409).json({
          success: false, message: 'Verify that this test order has no authorized or captured payment in its original Razorpay account.',
        });
      }
    }

    const deleted = await prisma.order.deleteMany({
      where: {
        id, updatedAt: order.updatedAt, status: order.status,
        razorpayOrderId: order.razorpayOrderId, stockHoldUntil: order.stockHoldUntil, stockReleasedAt: order.stockReleasedAt,
        razorpayPaymentId: null, razorpaySignature: null, gatewayCreateStartedAt: null,
      },
    });
    if (!deleted.count) return res.status(409).json({
      success: false, message: 'The order changed. Refresh the list and check its status.',
    });
    return res.json({ success: true });
  } catch (error) {
    console.error('Admin delete order error:', error.code || error.name);
    return res.status(500).json({ success: false, message: 'Could not delete the order.' });
  }
};

// GET single order
exports.getOrderByIdAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        user: { select: publicUserFields },
        items: true,
      },
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    return res.status(200).json({ success: true, order: safeOrder(order) });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve order details.' });
  }
};

// UPDATE order status & tracking info
exports.updateOrderStatusAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, trackingNumber, courierName, notes } = req.body;

    const validStatuses = ['PENDING', 'FAILED', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'PAYMENT_REVIEW'];
    if (status && !validStatuses.includes(status.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      include: { user: { select: publicUserFields } },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const nextStatus = status?.toUpperCase();
    if (nextStatus === 'CANCELLED' && existing.status === 'PENDING' && existing.stockHoldUntil) {
      return res.status(409).json({ success: false, message: 'This checkout is still being checked for payment. Unpaid stock holds expire automatically.' });
    }
    const allowedTransitions = {
      PENDING: ['CANCELLED'], FAILED: ['CANCELLED'], PAID: ['PROCESSING'],
      PROCESSING: ['SHIPPED'], SHIPPED: ['DELIVERED'], DELIVERED: [], CANCELLED: [],
    };
    if (nextStatus && nextStatus !== existing.status && !allowedTransitions[existing.status]?.includes(nextStatus)) {
      return res.status(400).json({ success: false, message: `Cannot change ${existing.status} to ${nextStatus}.` });
    }
    if (nextStatus === 'SHIPPED') {
      const tracking = trackingNumber ?? existing.trackingNumber;
      const courier = courierName ?? existing.courierName;
      if (typeof tracking !== 'string' || !tracking.trim() || typeof courier !== 'string' || !courier.trim()) {
        return res.status(400).json({ success: false, message: 'Courier and tracking number are required before shipping.' });
      }
    }

    const updateData = {};
    if (nextStatus) updateData.status = nextStatus;
    if (trackingNumber !== undefined) updateData.trackingNumber = trackingNumber ? trackingNumber.trim() : null;
    if (courierName !== undefined) updateData.courierName = courierName ? courierName.trim() : null;
    if (notes !== undefined) updateData.notes = notes ? notes.trim() : null;

    const updated = await prisma.order.update({
      where: { id, status: existing.status },
      data: updateData,
      include: {
        user: { select: publicUserFields },
        items: true,
      },
    });

    // If order was marked as SHIPPED with a tracking number, notify customer
    let shipmentSmsSent = null;
    if (nextStatus === 'SHIPPED' && existing.status !== 'SHIPPED' && updated.trackingNumber && existing.user?.mobileNumber) {
      try {
        const msg = `Your Advait Teleservices order #${updated.orderNumber} has shipped via ${updated.courierName || 'Courier'}. Tracking No: ${updated.trackingNumber}. Thank you!`;
        const result = await smsService.sendCustomSms(existing.user.mobileNumber, msg);
        shipmentSmsSent = result.success;
        if (!result.success) console.warn('Shipment SMS delivery failed.');
      } catch {
        shipmentSmsSent = false;
        console.warn('Shipment SMS dispatch failed.');
      }
    }

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${updated.status}.${shipmentSmsSent === false ? ' Shipment SMS could not be delivered; contact the customer manually.' : ''}`,
      shipmentSmsSent,
      order: safeOrder(updated),
    });
  } catch (error) {
    console.error('Update order status error:', error.code || error.name);
    return res.status(500).json({ success: false, message: 'Failed to update order status.' });
  }
};
