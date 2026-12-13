const mongoose = require("mongoose");

const tenantSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    ownerId: { type: String, required: true, index: true },
    pgId: { type: String, required: true, index: true },
    pgName: { type: String, default: "" },
    roomId: { type: String, required: true, index: true },
    roomNumber: { type: String, default: "" },
    applicationId: { type: String, default: "" },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    fatherName: { type: String, default: "", trim: true },
    monthlyRent: { type: Number, required: true, min: 0 },
    includeFood: { type: Boolean, default: true },
    joinDate: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
    },
    status: {
      type: String,
      enum: ["Active", "Vacated"],
      default: "Active",
      index: true,
    },
  },
  { timestamps: true }
);

tenantSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Tenant", tenantSchema);
