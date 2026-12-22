const SupportTicket = require("../models/SupportTicket");
const PlatformSettings = require("../models/PlatformSettings");
const Notification = require("../models/Notification");
const OwnerNotification = require("../models/OwnerNotification");

const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error("[Support Ticket Error]", err);
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || "Unable to process support ticket",
    });
  });

const makeCode = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const createShortTicketCode = async () => {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = `TK-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!(await SupportTicket.exists({ code }))) return code;
  }
  const error = new Error("Could not create a unique ticket number. Please try again.");
  error.status = 503;
  throw error;
};

const ticketJson = (ticket) => {
  const data = ticket.toJSON();
  const lastAdminReply = [...(ticket.messages || [])].reverse().find((message) => message.authorRole === "Super Admin");
  const lastOwnerReply = [...(ticket.messages || [])].reverse().find((message) => message.authorRole === "Owner");
  return {
    ...data,
    unreadForAdmin: Boolean(lastOwnerReply && (!ticket.adminReadAt || lastOwnerReply.createdAt > ticket.adminReadAt)),
    unreadForOwner: Boolean(lastAdminReply && (!ticket.ownerReadAt || lastAdminReply.createdAt > ticket.ownerReadAt)),
  };
};

const ownerTicketJson = (ticket) => {
  const data = ticketJson(ticket);
  const isClosed = ticket.status === "Closed";
  return {
    ...data,
    status: isClosed ? "Resolved" : data.status,
    isClosed,
    messages: data.messages.filter((message) => !message.internal),
  };
};

const notifyOwner = async (ticket, title, message, eventKey = "") => {
  try {
    await OwnerNotification.create({
      code: makeCode("ONT"),
      ownerId: ticket.ownerId,
      ...(eventKey ? { eventKey } : {}),
      title,
      message,
      route: `/support?ticket=${ticket.code}`,
      unread: true,
    });
  } catch (error) {
    if (error.code === 11000 && eventKey) return;
    console.error("[Owner Support Notification Error]", error);
  }
};

exports.closeExpiredResolvedTickets = async () => {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const tickets = await SupportTicket.find({ status: "Resolved", resolvedAt: { $lte: cutoff } });
  for (const ticket of tickets) {
    ticket.status = "Closed";
    await ticket.save();
    await notifyOwner(ticket, "Support ticket closed", `Ticket ${ticket.code} was closed after 7 days without a reply.`, `support:${ticket.code}:closed:${ticket.resolvedAt?.toISOString?.() || "expired"}`);
  }
  return tickets.length;
};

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
  await exports.closeExpiredResolvedTickets();
  const tickets = await SupportTicket.find({ ownerId: req.owner.id }).sort({ updatedAt: -1 });
  return res.status(200).json({ success: true, data: tickets.map(ownerTicketJson) });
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
    code: await createShortTicketCode(),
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
      code: makeCode("NTF"),
      title: `New support ticket ${ticket.code}`,
      message: `${req.owner.name} raised ${category}: ${subject}`,
      time: new Date().toLocaleString("en-IN"),
      unread: true,
      route: "/support-tickets",
    });
  } catch (error) {
    console.error("[Support Ticket Notification Error]", error);
  }

  return res.status(201).json({ success: true, data: ownerTicketJson(ticket) });
});

exports.replyOwnerTicket = asyncHandler(async (req, res) => {
  const message = String(req.body?.message || "").trim();
  if (message.length < 2) {
    return res.status(400).json({ success: false, message: "Reply must be at least 2 characters" });
  }
  const ticket = await SupportTicket.findOne({ code: req.params.id, ownerId: req.owner.id });
  if (!ticket) return res.status(404).json({ success: false, message: "Support ticket not found" });
  if (ticket.status === "Closed") {
    return res.status(409).json({ success: false, message: "This ticket is closed. Raise a new ticket to continue." });
  }
  if (ticket.status === "Resolved") {
    return res.status(409).json({ success: false, message: "Reopen this ticket before sending a reply." });
  }
  ticket.messages.push({ authorRole: "Owner", authorName: req.owner.name, message });
  await ticket.save();
  try {
    await Notification.create({
      code: makeCode("NTF"),
      title: `New owner reply on ${ticket.code}`,
      message: `${req.owner.name} replied to ${ticket.subject}`,
      time: new Date().toLocaleString("en-IN"),
      unread: true,
      route: "/support-tickets",
    });
  } catch (error) {
    console.error("[Support Ticket Notification Error]", error);
  }
  return res.status(200).json({ success: true, data: ownerTicketJson(ticket) });
});

exports.reopenOwnerTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findOne({ code: req.params.id, ownerId: req.owner.id });
  if (!ticket) return res.status(404).json({ success: false, message: "Support ticket not found" });
  if (ticket.status !== "Resolved") {
    return res.status(409).json({ success: false, message: "Only resolved tickets can be reopened." });
  }
  ticket.status = "Open";
  ticket.resolvedAt = null;
  await ticket.save();
  try {
    await Notification.create({
      code: makeCode("NTF"),
      title: `Ticket ${ticket.code} reopened`,
      message: `${req.owner.name} reopened ${ticket.subject}`,
      time: new Date().toLocaleString("en-IN"),
      unread: true,
      route: "/support-tickets",
    });
  } catch (error) {
    console.error("[Support Ticket Notification Error]", error);
  }
  return res.status(200).json({ success: true, data: ownerTicketJson(ticket) });
});

exports.markOwnerTicketRead = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findOneAndUpdate(
    { code: req.params.id, ownerId: req.owner.id },
    { $set: { ownerReadAt: new Date() } },
    { new: true }
  );
  if (!ticket) return res.status(404).json({ success: false, message: "Support ticket not found" });
  await OwnerNotification.updateMany(
    { ownerId: req.owner.id, route: `/support?ticket=${ticket.code}`, unread: true },
    { $set: { unread: false } }
  );
  return res.status(200).json({ success: true, data: ownerTicketJson(ticket) });
});

exports.getAllTickets = asyncHandler(async (_req, res) => {
  await exports.closeExpiredResolvedTickets();
  const tickets = await SupportTicket.find().sort({ createdAt: -1 });
  const data = tickets.map(ticketJson);
  return res.status(200).json({
    success: true,
    data,
    unreadCount: data.filter((ticket) => ticket.unreadForAdmin).length,
  });
});

exports.markAdminTicketRead = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findOneAndUpdate(
    { code: req.params.id },
    { $set: { adminReadAt: new Date() } },
    { new: true }
  );
  if (!ticket) return res.status(404).json({ success: false, message: "Support ticket not found" });
  return res.status(200).json({ success: true, data: ticketJson(ticket) });
});

exports.updateTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findOne({ code: req.params.id });
  if (!ticket) return res.status(404).json({ success: false, message: "Support ticket not found" });
  const status = req.body?.status;
  const message = String(req.body?.message || "").trim();
  const previousStatus = ticket.status;
  if (status && !["Open", "In Progress", "Resolved", "Closed"].includes(status)) {
    return res.status(400).json({ success: false, message: "Select a valid ticket status" });
  }
  if (previousStatus === "Closed" && message) {
    return res.status(409).json({ success: false, message: "Closed tickets cannot receive replies." });
  }

  if (status) ticket.status = status;
  if (message) {
    ticket.messages.push({ authorRole: "Super Admin", authorName: req.admin.name, message });
    if (!status && ["Open", "Resolved"].includes(previousStatus)) ticket.status = "In Progress";
  }
  if (ticket.status === "Resolved" || ticket.status === "Closed") {
    if (previousStatus !== ticket.status || status) ticket.resolvedAt = new Date();
  } else {
    ticket.resolvedAt = null;
  }
  await ticket.save();

  if (message || (status && status !== previousStatus)) {
    const notificationMessage = message
      ? `Support replied to your ticket ${ticket.code}: ${ticket.subject}`
      : `Your ticket ${ticket.code} is now ${ticket.status}: ${ticket.subject}`;
    const eventKey = `support:${ticket.code}:${ticket.updatedAt?.toISOString?.() || Date.now()}:${message ? "reply" : ticket.status}`;
    await notifyOwner(ticket, message ? "New reply from Support" : `Ticket ${ticket.status}`, notificationMessage, eventKey);
  }
  return res.status(200).json({ success: true, data: ticketJson(ticket) });
});
