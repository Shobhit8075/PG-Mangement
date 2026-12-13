const mongoose = require('mongoose');

const ROOM_TYPES = ['Single Sharing', 'Double Sharing', 'Triple Sharing'];

const facilitySnapshotSchema = new mongoose.Schema(
  {
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility' },
    name: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    pgId: { type: mongoose.Schema.Types.ObjectId, ref: 'PG', required: true, index: true },
    roomNumber: { type: String, required: true, trim: true },
    roomType: {
      type: String,
      enum: ROOM_TYPES,
      default: 'Single Sharing',
    },
    bedCapacity: { type: Number, min: 1 },
    totalBeds: { type: Number, required: true, min: 1 },
    roomRentOnly: { type: Number, min: 0, default: 0 },
    foodRent: { type: Number, min: 0, default: 0 },
    monthlyRent: { type: Number, required: true, min: 0 },
    facilities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Facility' }],
    facilitySnapshots: { type: [facilitySnapshotSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

roomSchema.index({ adminId: 1, pgId: 1, roomNumber: 1 }, { unique: true });
roomSchema.statics.ROOM_TYPES = ROOM_TYPES;

module.exports = mongoose.model('Room', roomSchema);
