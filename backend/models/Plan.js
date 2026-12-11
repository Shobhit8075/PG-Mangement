const mongoose = require("mongoose");

const planSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, default: "" },
    monthlyPrice: { type: Number, required: true, min: 0 },
    yearlyPrice: { type: Number, required: true, min: 0 },
    maxPgs: { type: Number, default: 1, min: 1 },
    maxBeds: { type: Number, default: 50, min: 1 },
    commissionPercent: { type: Number, default: 1.5, min: 0 },
    badgeColor: { type: String, default: "indigo" },
    popular: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    features: { type: [String], default: [] },
  },
  { timestamps: true }
);

planSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Plan", planSchema);
