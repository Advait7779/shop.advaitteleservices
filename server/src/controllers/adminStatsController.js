const prisma = require('../config/db');
const { parsePagination } = require('../utils/pagination');

exports.getAdminDashboardStats = async (req, res) => {
  let pagination;
  try { pagination = parsePagination(req.query ?? {}, { defaultLimit: 5, maxLimit: 50 }); }
  catch (error) { return res.status(400).json({ success: false, message: error.message }); }
  const { limit, skip } = pagination;

  try {
    const [statusCounts, stockCounts, totalCustomers, recentOrders] = await Promise.all([
      prisma.order.groupBy({
        by: ['status'],
        _count: { id: true },
        _sum: { totalAmount: true },
      }),
      prisma.product.groupBy({ by: ['inStock'], _count: { id: true } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.order.findMany({
        take: limit,
        skip,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true, orderNumber: true, totalAmount: true, status: true, createdAt: true,
          user: {
            select: { fullName: true, mobileNumber: true },
          },
          items: {
            take: 1,
            select: { productTitle: true },
          },
        },
      }),
    ]);

    const statusMap = {
      PENDING: 0,
      FAILED: 0,
      PAID: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    let totalOrders = 0;
    let totalRevenue = 0;
    statusCounts.forEach((item) => {
      statusMap[item.status] = item._count.id;
      totalOrders += item._count.id;
      if (['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(item.status)) {
        totalRevenue += item._sum.totalAmount || 0;
      }
    });
    const totalProducts = stockCounts.reduce((sum, item) => sum + item._count.id, 0);
    const inStockProducts = stockCounts.find((item) => item.inStock)?._count.id || 0;

    return res.status(200).json({
      success: true,
      totalPages: Math.max(1, Math.ceil(totalOrders / limit)),
      stats: {
        totalRevenue,
        totalOrders,
        statusCounts: statusMap,
        totalProducts,
        inStockProducts,
        outOfStockProducts: totalProducts - inStockProducts,
        totalCustomers,
        recentOrders,
      },
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve dashboard metrics.' });
  }
};
