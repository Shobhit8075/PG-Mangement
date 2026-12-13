const mongoose = require('mongoose');

const bedSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    pgId: { type: mongoose.Schema.Types.ObjectId, ref: 'PG', required: true, index: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    bedNumber: { type: String, required: true, trim: true },
    status: { type: String, enum: ['available', 'occupied'], default: 'available', index: true },
    monthlyRent: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bed', bedSchema);
