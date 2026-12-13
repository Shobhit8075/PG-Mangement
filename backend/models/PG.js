const crypto = require('crypto');
const mongoose = require('mongoose');

const slugifyName = (name) =>
  String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'pg';

const generateSlug = (name) => `${slugifyName(name)}-${crypto.randomBytes(3).toString('hex')}`;

const pgSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, required: true, trim: true, maxlength: 250 },
    slug: { type: String, unique: true, sparse: true, index: true, lowercase: true, trim: true },
    city: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

pgSchema.pre('save', function ensureSlugAndOwner() {
  if (!this.owner && this.adminId) this.owner = this.adminId;
  if (!this.createdBy && this.adminId) this.createdBy = this.adminId;
  if (!this.slug && this.name) {
    this.slug = generateSlug(this.name);
  }
});

pgSchema.statics.generateSlug = generateSlug;

module.exports = mongoose.model('PG', pgSchema);
