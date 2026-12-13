const express = require('express');
const {
  getHomeDashboard,
  getNotifications,
  markNotificationsRead,
} = require('../controllers/dashboardController');
const { protectAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protectAdmin);

router.get('/home', getHomeDashboard);
router.get('/notifications', getNotifications);
router.patch('/notifications/read', markNotificationsRead);

module.exports = router;
