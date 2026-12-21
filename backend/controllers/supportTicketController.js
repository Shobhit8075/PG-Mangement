const SupportTicket = require("../models/SupportTicket");
const PlatformSettings = require("../models/PlatformSettings");
const Notification = require("../models/Notification");

const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error("[Support Ticket Error]", err);
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || "Unable to process support ticket",
    });
  });

exports.getContact = asyncHandler(async (_req, res) => {
  const settings = await PlatformSettings.findOne({ key: "default" });
  return res.status(200).json({
    success: true,
    data: {
      supportEmail: settings?.supportEmail || "support@stayease.in",
      supportPhone: settings?.supportPhone || "",
    },
  });
});

exports.getOwnerTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find({ ownerId: req.owner.id }).sort({ updatedAt: -1 });
  return res.status(200).json({ success: true, data: tickets.map((ticket) => ticket.toJSON()) });
});

exports.createTicket = asyncHandler(async (req, res) => {
  const subject = String(req.body?.subject || "").trim();
  const category = String(req.body?.category || "General Support").trim();
  const description = String(req.body?.description || "").trim();
  if (subject.length < 4 || description.length < 10) {
    return res.status(400).json({
      success: false,
      message: "Enter a subject with at least 4 characters and details with at least 10 characters",
    });
  }

  const ticket = await SupportTicket.create({
    code: `TKT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    ownerId: req.owner.id,
    ownerName: req.owner.name,
    ownerEmail: req.owner.email,
    subject,
    category,
    description,
    messages: [{ authorRole: "Owner", authorName: req.owner.name, message: description }],
  });

  try {
    await Notification.create({
      code: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: `New support ticket ${ticket.code}`,
      message: `${req.owner.name} raised ${category}: ${subject}`,
      time: new Date().toLocaleString("en-IN"),
      unread: true,
      route: "/support-tickets",
    });
  } catch (error) {
    console.error("[Support Ticket Notification Error]", error);
  }

  return res.status(201).json({ success: true, data: ticket.toJSON() });
});

exports.replyOwnerTicket = asyncHandler(async (req, res) => {
  const message = String(req.body?.message || "").trim();
  if (message.length < 2) {
    return res.status(400).json({ success: false, message: "Reply must be at least 2 characters" });
  }
  const ticket = await SupportTicket.findOne({ code: req.params.id, ownerId: req.owner.id });
  if (!ticket) return res.status(404).json({ success: false, message: "Support ticket not found" });
  ticket.messages.push({ authorRole: "Owner", authorName: req.owner.name, message });
  if (["Resolved", "Closed"].includes(ticket.status)) {
    ticket.status = "Open";
    ticket.resolvedAt = null;
  }
  await ticket.save();
  return res.status(200).json({ success: true, data: ticket.toJSON() });
});

exports.getAllTickets = asyncHandler(async (_req, res) => {
  const tickets = await SupportTicket.find().sort({ updatedAt: -1 });
  return res.status(200).json({ success: true, data: tickets.map((ticket) => ticket.toJSON()) });
});

exports.updateTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findOne({ code: req.params.id });
  if (!ticket) return res.status(404).json({ success: false, message: "Support ticket not found" });
  const status = req.body?.status;
  const message = String(req.body?.message || "").trim();
  if (status && !["Open", "In Progress", "Resolved", "Closed"].includes(status)) {
    return res.status(400).json({ success: false, message: "Select a valid ticket status" });
  }
  if (status) {
    ticket.status = status;
    ticket.resolvedAt = ["Resolved", "Closed"].includes(status) ? new Date() : null;
  }
  if (message) {
    ticket.messages.push({
      authorRole: "Super Admin",
      authorName: req.admin.name,
      message,
    });
  }
  await ticket.save();
  return res.status(200).json({ success: true, data: ticket.toJSON() });
});
