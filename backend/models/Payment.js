const crypto = require('crypto');
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    pgId: { type: mongoose.Schema.Types.ObjectId, ref: 'PG', index: true },
    studentName: { type: String, required: true, trim: true },
    roomNumber: { type: String, trim: true, default: '' },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['paid', 'pending'], default: 'pending', index: true },
    paidAt: { type: Date },
    dueDate: { type: Date, required: true },
    requestKey: { type: String, default: () => crypto.randomUUID() },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
