const mongoose = require("mongoose");

const ownerSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    phone: { type: String, default: "" },
    city: { type: String, required: true, trim: true },
    pgCount: { type: Number, default: 0 },
    planId: { type: String, default: "PLAN-STARTER" },
    planName: { type: String, default: "Starter" },
    monthlySpend: { type: Number, default: 1999 },
    kycStatus: {
      type: String,
      enum: ["Verified", "Pending", "Rejected"],
      default: "Pending",
    },
    status: {
      type: String,
      enum: ["Active", "Pending", "Suspended"],
      default: "Pending",
    },
    joinedAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    gstin: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

ownerSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Owner", ownerSchema);
