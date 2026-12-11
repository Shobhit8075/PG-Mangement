const mongoose = require("mongoose");

const platformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    platformName: { type: String, default: "StayEase" },
    supportEmail: { type: String, default: "support@stayease.in" },
    supportPhone: { type: String, default: "+91 80 4123 9000" },
    companyAddress: {
      type: String,
      default: "Indiranagar 100ft Road, Bengaluru 560038",
    },
    gstRate: { type: Number, default: 18 },
    defaultTrialDays: { type: Number, default: 14 },
    defaultCommissionPercent: { type: Number, default: 1.5 },
    currency: { type: String, default: "INR (₹)" },
    razorpayEnabled: { type: Boolean, default: true },
    upiAutoPayEnabled: { type: Boolean, default: true },
    autoApproveVerifiedOwners: { type: Boolean, default: false },
    maintenanceMode: { type: Boolean, default: false },
    emailAlerts: { type: Boolean, default: true },
    smsAlerts: { type: Boolean, default: true },
    weeklyDigest: { type: Boolean, default: true },
    adminName: { type: String, default: "Shobhit Sharma" },
    adminEmail: { type: String, default: "superadmin@stayease.in" },
    twoFactorEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

platformSettingsSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret._id;
    delete ret.__v;
    delete ret.key;
    return ret;
  },
});

module.exports = mongoose.model("PlatformSettings", platformSettingsSchema);
