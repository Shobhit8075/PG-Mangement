const mongoose = require("mongoose");

const rentLedgerSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    ownerId: { type: String, required: true, index: true },
    pgId: { type: String, required: true, index: true },
    pgName: { type: String, default: "" },
    roomId: { type: String, default: "" },
    roomNumber: { type: String, default: "" },
    tenantId: { type: String, default: "" },
    tenantName: { type: String, required: true, trim: true },
    tenantPhone: { type: String, default: "" },
    title: { type: String, default: "Monthly Rent", trim: true },
    billingMonth: {
      type: String,
      default: () => new Date().toISOString().slice(0, 7),
    },
    amount: { type: Number, required: true, min: 0 },
    dueDate: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
    },
    paidDate: { type: String, default: "" },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Bank Transfer", "Card", "Online", ""],
      default: "",
    },
    status: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending",
      index: true,
    },
    notes: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

rentLedgerSchema.index({ ownerId: 1, status: 1, paidDate: 1 });

rentLedgerSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("RentLedger", rentLedgerSchema);
