const mongoose = require("mongoose");

const subscriptionTemplateSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    nameKey: { type: String, select: false },
    cycle: {
      type: String,
      enum: ["Yearly", "Monthly", "Weekly", "Free Trial", "Custom Day"],
      required: true,
    },
    durationDays: { type: Number, required: true, min: 1 },
    amount: { type: Number, required: true, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

subscriptionTemplateSchema.index(
  { nameKey: 1, amount: 1 },
  {
    name: "subscription_template_name_amount_unique",
    unique: true,
    partialFilterExpression: { nameKey: { $type: "string" } },
  }
);

subscriptionTemplateSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model(
  "SubscriptionTemplate",
  subscriptionTemplateSchema
);
