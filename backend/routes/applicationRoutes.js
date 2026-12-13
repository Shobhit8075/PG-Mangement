const express = require('express');
const {
  getPublicPGBySlug,
  submitPublicApplication,
  getAadhaarDocument,
} = require('../controllers/applicationController');
const { protectAdmin } = require('../middleware/authMiddleware');
const { handleAadhaarUpload } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Public application endpoints (no admin auth required)
router.get('/public/:slug', getPublicPGBySlug);
router.post('/public/:slug', handleAadhaarUpload, submitPublicApplication);

// Protected admin document access (Aadhaar photos never exposed publicly)
router.get('/:id/aadhaar/:side', protectAdmin, getAadhaarDocument);

module.exports = router;
