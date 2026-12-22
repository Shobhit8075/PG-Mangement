const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    authorRole: { type: String, enum: ["Owner", "Super Admin"], required: true },
    authorName: { type: String, required: true },
    message: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const supportTicketSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    ownerEmail: { type: String, default: "" },
    subject: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved", "Closed"],
      default: "Open",
      index: true,
    },
    messages: { type: [messageSchema], default: [] },
    resolvedAt: { type: Date, default: null },
    adminReadAt: { type: Date, default: null },
    ownerReadAt: { type: Date, default: null },
  },
  { timestamps: true }
);

supportTicketSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret.code || String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("SupportTicket", supportTicketSchema);
