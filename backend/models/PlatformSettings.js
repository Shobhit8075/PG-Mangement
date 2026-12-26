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
    maintenanceMode: { type: Boolean, default: false },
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
