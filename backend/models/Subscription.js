const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    ownerId: { type: String, required: true },
    ownerName: { type: String, required: true },
    ownerEmail: { type: String, default: "" },
    planId: { type: String, required: true },
    planName: { type: String, required: true },
    cycle: { type: String, enum: ["Monthly", "Yearly","Daily","Custom","Free-Trail"], default: "Monthly" },
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["Active", "Trial", "Pending", "Expired", "Cancelled"],
      default: "Active",
    },
    startDate: { type: String, required: true },
    renewalDate: { type: String, required: true },
    autoRenew: { type: Boolean, default: true },
  },
  { timestamps: true }
);

subscriptionSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Subscription", subscriptionSchema);
