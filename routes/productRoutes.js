const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { body, param } = require('express-validator');
const Product = require('../models/Product');
const { CATEGORIES } = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext) ? ext : '.png';
    cb(null, `product-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.mimetype)) {
      const err = new Error('Only PNG, JPG, WEBP, or SVG images are allowed.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

// GET /api/products/categories
router.get('/categories', async (req, res, next) => {
  try {
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, minPrice: { $min: '$price' } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c]));

    const categories = CATEGORIES.map((name) => ({
      name,
      count: countMap.get(name)?.count || 0,
      minPrice: countMap.get(name)?.minPrice || 0,
    }));

    return res.json({ success: true, categories });
  } catch (err) {
    return next(err);
  }
});

// POST /api/products/upload (Admin image upload)
router.post('/upload', protect, adminOnly, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image file provided.' });
  }
  return res.status(201).json({
    success: true,
    imageUrl: `/uploads/${req.file.filename}`,
    message: 'Image uploaded successfully.',
  });
});

// GET /api/products
router.get('/', async (req, res, next) => {
  try {
    const {
      search,
      category,
      sort = 'newest',
      featured,
      offers,
      minPrice,
      maxPrice,
      inStock,
      limit = 50,
      page = 1,
    } = req.query;

    const filter = {};

    if (search && String(search).trim()) {
      const safeTerm = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safeTerm, 'i');
      filter.$or = [{ name: regex }, { description: regex }, { brand: regex }, { category: regex }];
    }

    if (category && category !== 'all' && category !== 'All') {
      filter.category = String(category).trim();
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (offers === 'true') {
      filter.isOffer = true;
    }

    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== '' && minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== '' && maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
        filter.price.$lte = Number(maxPrice);
      }
      if (Object.keys(filter.price).length === 0) {
        delete filter.price;
      }
    }

    let sortObj = { createdAt: -1 };
    switch (sort) {
      case 'price_asc':
        sortObj = { price: 1, name: 1 };
        break;
      case 'price_desc':
        sortObj = { price: -1, name: 1 };
        break;
      case 'rating':
        sortObj = { rating: -1, numReviews: -1 };
        break;
      case 'name_asc':
        sortObj = { name: 1 };
        break;
      case 'popular':
        sortObj = { numReviews: -1, rating: -1 };
        break;
      default:
        sortObj = { featured: -1, createdAt: -1 };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortObj).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      count: products.length,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      products,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/products/:id
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid product ID.')],
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }

      const related = await Product.find({
        category: product.category,
        _id: { $ne: product._id },
      })
        .sort({ rating: -1 })
        .limit(4);

      return res.json({
        success: true,
        product,
        related,
      });
    } catch (err) {
      return next(err);
    }
  }
);

const productValidators = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 140 })
    .withMessage('Product name must be between 2 and 140 characters.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters.'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be a positive number.'),
  body('originalPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Original price must be 0 or greater.'),
  body('category').isIn(CATEGORIES).withMessage('Please select a valid category.'),
  body('brand').optional().trim().isLength({ max: 60 }),
  body('image').trim().notEmpty().withMessage('Product image URL is required.'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer.'),
  body('rating').optional().isFloat({ min: 0, max: 5 }),
  body('featured').optional().isBoolean(),
  body('isOffer').optional().isBoolean(),
  body('badge').optional().trim().isLength({ max: 30 }),
];

// POST /api/products (Admin)
router.post('/', protect, adminOnly, productValidators, handleValidation, async (req, res, next) => {
  try {
    const payload = {
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      originalPrice: req.body.originalPrice ? Number(req.body.originalPrice) : null,
      category: req.body.category,
      brand: req.body.brand || 'NovaMart',
      image: req.body.image,
      images: Array.isArray(req.body.images) && req.body.images.length ? req.body.images : [req.body.image],
      stock: Number(req.body.stock),
      rating: req.body.rating !== undefined ? Number(req.body.rating) : 4.5,
      numReviews: req.body.numReviews !== undefined ? Number(req.body.numReviews) : 0,
      featured: Boolean(req.body.featured),
      isOffer: Boolean(req.body.isOffer),
      badge: req.body.badge || '',
      specs: Array.isArray(req.body.specs)
        ? req.body.specs.filter((s) => s && s.label && s.value)
        : [],
    };

    const product = await Product.create(payload);
    return res.status(201).json({
      success: true,
      message: 'Product added successfully.',
      product,
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/products/:id (Admin)
router.put(
  '/:id',
  protect,
  adminOnly,
  [param('id').isMongoId().withMessage('Invalid product ID.'), ...productValidators],
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }

      product.name = req.body.name;
      product.description = req.body.description;
      product.price = Number(req.body.price);
      product.originalPrice = req.body.originalPrice ? Number(req.body.originalPrice) : null;
      product.category = req.body.category;
      product.brand = req.body.brand || product.brand || 'NovaMart';
      product.image = req.body.image;
      product.images = Array.isArray(req.body.images) && req.body.images.length ? req.body.images : [req.body.image];
      product.stock = Number(req.body.stock);
      if (req.body.rating !== undefined) product.rating = Number(req.body.rating);
      product.featured = Boolean(req.body.featured);
      product.isOffer = Boolean(req.body.isOffer);
      product.badge = req.body.badge || '';
      if (Array.isArray(req.body.specs)) {
        product.specs = req.body.specs.filter((s) => s && s.label && s.value);
      }

      await product.save();
      return res.json({
        success: true,
        message: 'Product updated successfully.',
        product,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/products/:id (Admin)
router.delete(
  '/:id',
  protect,
  adminOnly,
  [param('id').isMongoId().withMessage('Invalid product ID.')],
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findByIdAndDelete(req.params.id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      return res.json({
        success: true,
        message: `"${product.name}" has been deleted.`,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
