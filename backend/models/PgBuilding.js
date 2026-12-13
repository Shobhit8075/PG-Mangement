const mongoose = require("mongoose");

const pgBuildingSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    slug: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    address: { type: String, default: "", trim: true },
    city: { type: String, default: "", trim: true },
    area: { type: String, default: "", trim: true },
    type: {
      type: String,
      enum: ["Boys", "Girls", "Co-living"],
      default: "Co-living",
    },
    totalBeds: { type: Number, default: 0, min: 0 },
    occupiedBeds: { type: Number, default: 0, min: 0 },
    minRent: { type: Number, default: 0, min: 0 },
    maxRent: { type: Number, default: 0, min: 0 },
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
    ret.slug = ret.slug || ret.id.toLowerCase();
    ret.address =
      ret.address || [ret.area, ret.city].filter(Boolean).join(", ");
    ret.createdAt =
      ret.createdAtDate ||
      (ret.createdAt ? String(ret.createdAt).slice(0, 10) : "");
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("PgBuilding", pgBuildingSchema);
