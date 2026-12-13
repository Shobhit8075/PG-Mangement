const mongoose = require("mongoose");

const roomFacilitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    pgId: { type: String, required: true, index: true },
    ownerId: { type: String, required: true, index: true },
    roomNumber: { type: String, required: true, trim: true },
    roomType: { type: String, default: "Single Sharing", trim: true },
    bedCapacity: { type: Number, required: true, min: 1, max: 50 },
    occupiedBeds: { type: Number, default: 0, min: 0 },
    roomRentOnly: { type: Number, default: 0, min: 0 },
    foodRent: { type: Number, default: 0, min: 0 },
    facilities: { type: [roomFacilitySchema], default: [] },
  },
  { timestamps: true }
);

roomSchema.index({ pgId: 1, roomNumber: 1 }, { unique: true });

roomSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Room", roomSchema);
