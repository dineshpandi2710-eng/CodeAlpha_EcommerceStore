const express = require('express');
const crypto = require('crypto');
const { body, param } = require('express-validator');
const Order = require('../models/Order');
const { ORDER_STATUSES, PAYMENT_METHODS } = require('../models/Order');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { calculateTotals, round2 } = require('../utils/pricing');

const router = express.Router();

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `NM-${datePart}-${rand}`;
}

async function resolveCartItems(rawItems) {
  const productIds = rawItems.map((item) => item.productId || item.product || item.id);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const resolved = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const id = String(raw.productId || raw.product || raw.id);
    const quantity = Math.max(1, parseInt(raw.quantity, 10) || 1);
    const product = productMap.get(id);

    if (!product) {
      const err = new Error('One or more items in your cart are no longer available.');
      err.statusCode = 400;
      throw err;
    }

    if (product.stock < quantity) {
      const err = new Error(
        `Insufficient stock for "${product.name}". Only ${product.stock} left in stock.`
      );
      err.statusCode = 400;
      throw err;
    }

    subtotal += product.price * quantity;
    resolved.push({
      productDoc: product,
      item: {
        product: product._id,
        name: product.name,
        image: product.image,
        price: round2(product.price),
        quantity,
      },
    });
  }

  return { resolved, subtotal: round2(subtotal) };
}

// POST /api/orders/preview - calculate authoritative cart/coupon totals
router.post(
  '/preview',
  [
    body('items').isArray({ min: 1 }).withMessage('Cart items are required.'),
    body('couponCode').optional().trim(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { resolved, subtotal } = await resolveCartItems(req.body.items);
      const totals = calculateTotals(subtotal, req.body.couponCode || '');
      return res.json({
        success: true,
        items: resolved.map((r) => r.item),
        totals,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/orders - create a new order (authenticated user)
router.post(
  '/',
  protect,
  [
    body('items').isArray({ min: 1 }).withMessage('Your cart is empty.'),
    body('items.*.quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99.'),
    body('customerInfo.fullName').trim().isLength({ min: 2, max: 80 }).withMessage('Full name is required.'),
    body('customerInfo.email').trim().isEmail().withMessage('Valid email address is required.'),
    body('customerInfo.phone').trim().isLength({ min: 6, max: 25 }).withMessage('Valid phone number is required.'),
    body('shippingAddress.street').trim().isLength({ min: 4, max: 160 }).withMessage('Street address is required.'),
    body('shippingAddress.city').trim().isLength({ min: 2, max: 80 }).withMessage('City is required.'),
    body('shippingAddress.state').trim().isLength({ min: 2, max: 80 }).withMessage('State / Province is required.'),
    body('shippingAddress.postalCode').trim().isLength({ min: 3, max: 20 }).withMessage('Postal code is required.'),
    body('shippingAddress.country').trim().isLength({ min: 2, max: 80 }).withMessage('Country is required.'),
    body('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method.'),
    body('couponCode').optional().trim().isLength({ max: 30 }),
    body('notes').optional().trim().isLength({ max: 500 }),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { resolved, subtotal } = await resolveCartItems(req.body.items);
      const totals = calculateTotals(subtotal, req.body.couponCode || '');

      const paymentMethod = req.body.paymentMethod || 'Card';
      const order = await Order.create({
        orderNumber: generateOrderNumber(),
        user: req.user._id,
        items: resolved.map((r) => r.item),
        customerInfo: {
          fullName: req.body.customerInfo.fullName,
          email: req.body.customerInfo.email.toLowerCase(),
          phone: req.body.customerInfo.phone,
        },
        shippingAddress: {
          street: req.body.shippingAddress.street,
          city: req.body.shippingAddress.city,
          state: req.body.shippingAddress.state,
          postalCode: req.body.shippingAddress.postalCode,
          country: req.body.shippingAddress.country,
        },
        paymentMethod,
        paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
        couponCode: totals.couponCode,
        discountAmount: totals.discountAmount,
        subtotal: totals.subtotal,
        shippingFee: totals.shippingFee,
        tax: totals.tax,
        totalAmount: totals.totalAmount,
        notes: req.body.notes || '',
        status: 'Pending',
      });

      // Decrement product stock atomically
      await Promise.all(
        resolved.map(({ productDoc, item }) =>
          Product.findByIdAndUpdate(productDoc._id, {
            $inc: { stock: -item.quantity },
          })
        )
      );

      return res.status(201).json({
        success: true,
        message: 'Order placed successfully!',
        order,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/orders/my - logged-in user's order history
router.get('/my', protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders - admin: list all orders
router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== 'all' && ORDER_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (search && String(search).trim()) {
      const safe = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safe, 'i');
      filter.$or = [
        { orderNumber: regex },
        { 'customerInfo.fullName': regex },
        { 'customerInfo.email': regex },
      ];
    }

    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/:id - owner or admin
router.get(
  '/:id',
  protect,
  [param('id').isMongoId().withMessage('Invalid order ID.')],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id).populate('user', 'name email');
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found.' });
      }
      const isOwner = String(order.user?._id || order.user) === String(req.user._id);
      if (!isOwner && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Not authorized to view this order.' });
      }
      return res.json({ success: true, order });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/orders/:id/status - admin updates status
router.put(
  '/:id/status',
  protect,
  adminOnly,
  [
    param('id').isMongoId().withMessage('Invalid order ID.'),
    body('status').isIn(ORDER_STATUSES).withMessage('Invalid order status.'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found.' });
      }

      order.status = req.body.status;
      if (req.body.status === 'Delivered' && order.paymentStatus === 'Pending') {
        order.paymentStatus = 'Paid';
      } else if (req.body.status === 'Cancelled' && order.paymentStatus === 'Paid') {
        order.paymentStatus = 'Refunded';
      }
      await order.save();

      return res.json({
        success: true,
        message: `Order ${order.orderNumber} updated to ${order.status}.`,
        order,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
