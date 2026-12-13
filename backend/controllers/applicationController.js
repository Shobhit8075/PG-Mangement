const fs = require('fs');
const path = require('path');
const PG = require('../models/PG');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const { uploadDir } = require('../middleware/uploadMiddleware');

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const normalizeMobile = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return null;
};

const cleanupUploadedFiles = (files) => {
  if (!files) return;
  for (const fieldFiles of Object.values(files)) {
    for (const file of fieldFiles || []) {
      if (file?.path) fs.unlink(file.path, () => {});
    }
  }
};

const getPublicPGBySlug = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const pg = await PG.findOne({ slug }).select('name address slug').lean();

    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found or invalid link.' });
    }

    return res.status(200).json({
      success: true,
      data: {
        pg: {
          id: pg._id,
          name: pg.name,
          address: pg.address,
          slug: pg.slug,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

const submitPublicApplication = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const pg = await PG.findOne({ slug }).select('adminId name slug').lean();

    if (!pg) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({ success: false, message: 'PG not found or invalid link.' });
    }

    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const mobileNumber = normalizeMobile(req.body?.mobileNumber);
    const fatherName = String(req.body?.fatherName || '').trim();

    if (name.length < 2) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ success: false, message: 'Please enter a valid full name.' });
    }
    if (!isValidEmail(email)) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!mobileNumber) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }
    if (fatherName.length < 2) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ success: false, message: "Please enter father's name." });
    }

    const aadhaarFront = req.files?.aadhaarFront?.[0]?.filename || null;
    const aadhaarBack = req.files?.aadhaarBack?.[0]?.filename || null;

    const application = await Application.create({
      adminId: pg.adminId,
      pgId: pg._id,
      name,
      applicantName: name,
      email,
      mobileNumber,
      phone: mobileNumber,
      fatherName,
      aadhaarFront,
      aadhaarBack,
      status: 'pending',
    });

    await Notification.create({
      adminId: pg.adminId,
      title: 'New PG Application',
      message: `${name} submitted an application for ${pg.name}.`,
    });

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      data: {
        application: {
          id: application._id,
          pgName: pg.name,
          name: application.name,
          email: application.email,
          mobileNumber: application.mobileNumber,
          fatherName: application.fatherName,
          hasAadhaarFront: Boolean(aadhaarFront),
          hasAadhaarBack: Boolean(aadhaarBack),
          submittedAt: application.createdAt,
        },
      },
    });
  } catch (error) {
    cleanupUploadedFiles(req.files);
    return next(error);
  }
};

const getAadhaarDocument = async (req, res, next) => {
  try {
    const { id, side } = req.params;
    if (!['front', 'back'].includes(side)) {
      return res.status(400).json({ success: false, message: 'Invalid Aadhaar document side.' });
    }

    const field = side === 'front' ? 'aadhaarFront' : 'aadhaarBack';
    const application = await Application.findOne({ _id: id, adminId: req.adminId })
      .select(`+${field}`)
      .lean();

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    const filename = application[field];
    if (!filename) {
      return res.status(404).json({ success: false, message: 'Document not uploaded.' });
    }

    const safeFilePath = path.join(uploadDir, path.basename(filename));
    if (!fs.existsSync(safeFilePath)) {
      return res.status(404).json({ success: false, message: 'Document file missing.' });
    }

    return res.sendFile(safeFilePath);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getPublicPGBySlug,
  submitPublicApplication,
  getAadhaarDocument,
};
