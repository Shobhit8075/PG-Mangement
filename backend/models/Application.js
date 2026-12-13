const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    pgId: { type: mongoose.Schema.Types.ObjectId, ref: 'PG', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    applicantName: { type: String, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    mobileNumber: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    fatherName: { type: String, required: true, trim: true, maxlength: 100 },
    preferredSharing: { type: String, trim: true, default: 'Double Sharing' },
    aadhaarFront: { type: String, default: null, select: false },
    aadhaarBack: { type: String, default: null, select: false },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  },
  { timestamps: true }
);

applicationSchema.pre('save', function syncLegacyFields() {
  if (this.name && !this.applicantName) this.applicantName = this.name;
  if (this.mobileNumber && !this.phone) this.phone = this.mobileNumber;
});

module.exports = mongoose.model('Application', applicationSchema);
