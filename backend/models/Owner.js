const mongoose = require("mongoose");

const ownerSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    phone: { type: String, default: "" },
    phoneNormalized: { type: String, select: false },
    passwordHash: { type: String, select: false },
    address: { type: String, default: "", trim: true },
    city: { type: String, default: "", trim: true },
    pgCount: { type: Number, default: 0 },
    planId: { type: String, default: "" },
    planName: { type: String, default: "" },
    monthlySpend: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Active", "Pending", "Suspended"],
      default: "Pending",
    },
    joinedAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    gstin: { type: String, default: "" },
    notes: { type: String, default: "" },
    customRoomTypes: { type: [String], default: [] },
    hiddenRoomTypes: { type: [String], default: [] },
    redeemedFreePlanIds: { type: [String], default: [] },
    customFacilities: {
      type: [{ _id: false, id: { type: String, required: true }, name: { type: String, required: true } }],
      default: [],
    },
    hiddenFacilityIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

ownerSchema.index(
  { phoneNormalized: 1 },
  {
    unique: true,
    partialFilterExpression: {
      phoneNormalized: { $type: "string", $gt: "" },
    },
  }
);

ownerSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.phoneNormalized;
    delete ret.passwordHash;
    return ret;
  },
});

module.exports = mongoose.model("Owner", ownerSchema);
