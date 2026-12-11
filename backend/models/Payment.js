const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    invoiceNo: { type: String, required: true, unique: true },
    ownerId: { type: String, required: true },
    ownerName: { type: String, required: true },
    pgName: { type: String, default: "Platform Billing" },
    type: {
      type: String,
      enum: ["Subscription", "Platform Commission", "Setup Fee", "Refund"],
      default: "Subscription",
    },
    method: { type: String, default: "Razorpay UPI" },
    amount: { type: Number, required: true, min: 0 },
    gstAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["Paid", "Pending", "Failed", "Refunded"],
      default: "Paid",
    },
    date: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
    },
  },
  { timestamps: true }
);

paymentSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Payment", paymentSchema);
