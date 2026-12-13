const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const getPhoneCandidates = (value) => {
  const digits = value.replace(/\D/g, '');
  const isValid = digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
  if (!isValid) return null;

  const last10 = digits.slice(-10);
  return [...new Set([value, digits, last10, `91${last10}`, `+91${last10}`])];
};

const formatAdmin = (admin) => ({
  id: admin._id,
  name: admin.name,
  email: admin.email,
  phone: admin.phone,
  publicCode: admin.publicCode,
  isActive: admin.isActive !== false,
  createdAt: admin.createdAt,
});

const signAdminToken = (adminId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id: adminId.toString(), role: 'admin' }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const login = async (req, res, next) => {
  try {
    const { identifier, email, phone, password } = req.body;
    const rawInput = String(identifier ?? email ?? phone ?? '').trim();

    if (!rawInput || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone number and password are required.',
      });
    }

    let query = null;
    if (isValidEmail(rawInput)) {
      query = { email: rawInput.toLowerCase() };
    } else {
      const phones = getPhoneCandidates(rawInput);
      if (phones) {
        query = { phone: { $in: phones } };
      }
    }

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address or 10-digit phone number.',
      });
    }

    const admin = await Admin.findOne(query).select('+passwordHash');
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/phone or password.',
      });
    }

    const isMatch = await bcrypt.compare(String(password), admin.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/phone or password.',
      });
    }

    if (admin.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact Super Admin.',
      });
    }

    const token = signAdminToken(admin._id);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        token,
        admin: formatAdmin(admin),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getProfile = (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Profile fetched successfully',
    data: {
      admin: formatAdmin(req.admin),
    },
  });
};

const logout = (_req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

module.exports = {
  login,
  getProfile,
  logout,
};
