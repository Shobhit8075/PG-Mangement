const mongoose = require("mongoose");

const pgBuildingSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    ownerId: { type: String, required: true },
    ownerName: { type: String, required: true },
    city: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["Boys", "Girls", "Co-living"],
      default: "Co-living",
    },
    totalBeds: { type: Number, default: 40, min: 1 },
    occupiedBeds: { type: Number, default: 0, min: 0 },
    minRent: { type: Number, default: 7000, min: 0 },
    maxRent: { type: Number, default: 12000, min: 0 },
    amenities: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["Approved", "Pending Review", "Suspended"],
      default: "Pending Review",
    },
    rating: { type: Number, default: 4.5 },
    createdAtDate: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
    },
  },
  { timestamps: true }
);

pgBuildingSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    ret.createdAt = ret.createdAtDate || (ret.createdAt ? String(ret.createdAt).slice(0, 10) : "");
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("PgBuilding", pgBuildingSchema);
