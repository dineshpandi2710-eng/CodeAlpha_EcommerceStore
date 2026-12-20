const express = require('express');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/stats
router.get('/stats', protect, adminOnly, async (req, res, next) => {
  try {
    const [
      totalProducts,
      totalOrders,
      totalCustomers,
      revenueAgg,
      statusBreakdown,
      lowStockProducts,
      recentOrders,
      categoryStats,
    ] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Product.find({ stock: { $lte: 10 } })
        .sort({ stock: 1 })
        .limit(6)
        .select('name category stock price image'),
      Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email'),
      Product.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, avgPrice: { $avg: '$price' } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

    return res.json({
      success: true,
      stats: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders,
        totalProducts,
        totalCustomers,
        statusBreakdown: statusBreakdown.reduce((acc, row) => {
          acc[row._id] = row.count;
          return acc;
        }, {}),
        lowStockProducts,
        recentOrders,
        categoryStats,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
