const mongoose = require('mongoose');

const facilitySchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

facilitySchema.index({ adminId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Facility', facilitySchema);
