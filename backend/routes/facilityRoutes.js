const express = require('express');
const { getFacilities, createFacility } = require('../controllers/facilityController');
const { protectAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protectAdmin);

router.get('/', getFacilities);
router.post('/', createFacility);

module.exports = router;
