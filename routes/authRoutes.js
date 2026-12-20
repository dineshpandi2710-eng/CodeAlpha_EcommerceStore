const express = require('express');
const { body } = require('express-validator');
const User = require('../models/User');
const {
  generateToken,
  protect,
  setAuthCookie,
  clearAuthCookie,
} = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, email, password, phone } = req.body;
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email already exists. Please log in instead.',
        });
      }

      const user = await User.create({
        name,
        email: email.toLowerCase(),
        password,
        phone: phone || '',
        role: 'user',
      });

      const token = generateToken(user._id);
      setAuthCookie(res, token);

      return res.status(201).json({
        success: true,
        message: 'Account created successfully! Welcome to NovaMart.',
        token,
        user: user.toSafeObject(),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
      }

      const token = generateToken(user._id);
      setAuthCookie(res, token);

      return res.json({
        success: true,
        message: `Welcome back, ${user.name}!`,
        token,
        user: user.toSafeObject(),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: 'You have been logged out successfully.',
  });
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeObject(),
  });
});

// PUT /api/auth/profile
router.put(
  '/profile',
  protect,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters.'),
    body('phone').optional().trim().isLength({ max: 25 }).withMessage('Phone number is too long.'),
    body('address.street').optional().trim().isLength({ max: 160 }),
    body('address.city').optional().trim().isLength({ max: 80 }),
    body('address.state').optional().trim().isLength({ max: 80 }),
    body('address.postalCode').optional().trim().isLength({ max: 20 }),
    body('address.country').optional().trim().isLength({ max: 80 }),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user._id);
      if (req.body.name !== undefined) user.name = req.body.name;
      if (req.body.phone !== undefined) user.phone = req.body.phone;
      if (req.body.address && typeof req.body.address === 'object') {
        user.address = {
          street: req.body.address.street ?? user.address?.street ?? '',
          city: req.body.address.city ?? user.address?.city ?? '',
          state: req.body.address.state ?? user.address?.state ?? '',
          postalCode: req.body.address.postalCode ?? user.address?.postalCode ?? '',
          country: req.body.address.country ?? user.address?.country ?? 'United States',
        };
      }

      await user.save();
      return res.json({
        success: true,
        message: 'Profile updated successfully.',
        user: user.toSafeObject(),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/auth/password
router.put(
  '/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long.'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = await User.findById(req.user._id).select('+password');
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect.',
        });
      }

      user.password = newPassword;
      await user.save();

      return res.json({
        success: true,
        message: 'Password changed successfully.',
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
