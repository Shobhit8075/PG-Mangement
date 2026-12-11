const mongoose = require("mongoose");

const staffSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    phone: { type: String, default: "" },
    role: {
      type: String,
      enum: ["Super Admin", "Verification Officer", "Finance Manager", "Support Lead"],
      default: "Verification Officer",
    },
    department: { type: String, default: "Trust & Safety" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    lastActive: { type: String, default: "Just now" },
    passwordHash: { type: String, select: false },
  },
  { timestamps: true }
);

staffSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

module.exports = mongoose.model("Staff", staffSchema);
