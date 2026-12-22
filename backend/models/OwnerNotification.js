const mongoose = require("mongoose");

const ownerNotificationSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    ownerId: { type: String, required: true, index: true },
    eventKey: { type: String, default: undefined, unique: true, sparse: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    route: { type: String, default: "/" },
    unread: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ownerNotificationSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("OwnerNotification", ownerNotificationSchema);
