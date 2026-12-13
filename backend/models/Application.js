const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    pgId: { type: String, required: true, index: true },
    pgName: { type: String, required: true },
    pgSlug: { type: String, default: "" },
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    mobileNumber: { type: String, required: true, trim: true },
    fatherName: { type: String, required: true, trim: true },
    aadhaarFrontUrl: { type: String, default: "" },
    aadhaarBackUrl: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      index: true,
    },
    assignedRoomId: { type: String, default: "" },
    assignedRoomNumber: { type: String, default: "" },
    rejectionReason: { type: String, default: "" },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

applicationSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Application", applicationSchema);
