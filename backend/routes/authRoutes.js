const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { login, getProfile, logout } = require('../controllers/authController');
const { protectAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});

router.post('/login', loginLimiter, login);
router.get('/profile', protectAdmin, getProfile);
router.post('/logout', protectAdmin, logout);

module.exports = router;
