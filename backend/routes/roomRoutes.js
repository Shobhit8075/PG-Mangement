const express = require('express');
const { getRoomTypes } = require('../controllers/roomController');
const { protectAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protectAdmin);

router.get('/types', getRoomTypes);

module.exports = router;
