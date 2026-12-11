const mongoose = require("mongoose");
const Owner = require("../models/Owner");
const PgBuilding = require("../models/PgBuilding");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");
const Payment = require("../models/Payment");
const Staff = require("../models/Staff");
const Notification = require("../models/Notification");
const PlatformSettings = require("../models/PlatformSettings");
const { signToken, hashPassword, verifyPassword } = require("../utils/authToken");
const { resetSeedData } = require("../services/seedSuperAdmin");

const findDoc = async (Model, idOrCode) => {
  if (!idOrCode) return null;
  const byCode = await Model.findOne({ code: idOrCode });
  if (byCode) return byCode;
  if (mongoose.Types.ObjectId.isValid(idOrCode)) {
    return Model.findById(idOrCode);
  }
  return null;
};

const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error("[SuperAdmin API Error]", err);
    const status = err.name === "ValidationError" || err.code === 11000 ? 400 : 500;
    return res.status(status).json({
      success: false,
      message:
        err.code === 11000
          ? "A record with this unique identifier or email already exists"
          : err.message || "Internal server error",
    });
  });

const createAdminNotification = async ({ title, message, route }) => {
  try {
    await Notification.create({
      code: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      message,
      time: new Date().toLocaleString("en-IN"),
      unread: true,
      route,
    });
    return null;
  } catch (err) {
    console.error("[SuperAdmin Notification Error]", err);
    return "The record was saved, but its notification could not be created.";
  }
};

// --- AUTH ---
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const member = await Staff.findOne({ email: normalizedEmail }).select("+passwordHash");

  if (!member) {
    return res.status(401).json({
      success: false,
      message: "Invalid Super Admin credentials",
    });
  }

  if (member.role !== "Super Admin") {
    return res.status(403).json({
      success: false,
      message: "Only Super Admin accounts can sign in",
    });
  }

  if (member.status !== "Active") {
    return res.status(403).json({
      success: false,
      message: "Your staff account is currently inactive",
    });
  }

  const valid = verifyPassword(String(password), member.passwordHash);
  if (!valid) {
    return res.status(401).json({
      success: false,
      message: "Invalid Super Admin credentials",
    });
  }

  member.lastActive = "Just now";
  await member.save();

  const token = signToken({
    id: member.code || String(member._id),
    email: member.email,
    role: member.role,
    name: member.name,
  });

  return res.status(200).json({
    success: true,
    token,
    user: member.toJSON(),
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const member = await findDoc(Staff, req.admin.id);
  return res.status(200).json({
    success: true,
    data: member ? member.toJSON() : req.admin,
  });
});

// --- DASHBOARD BOOTSTRAP ---
exports.getDashboardSummary = asyncHandler(async (_req, res) => {
  const [owners, pgs, plans, subscriptions, payments, staff, notifications, settingsDoc] =
    await Promise.all([
      Owner.find().sort({ createdAt: -1 }),
      PgBuilding.find().sort({ createdAt: -1 }),
      Plan.find().sort({ monthlyPrice: 1 }),
      Subscription.find().sort({ createdAt: -1 }),
      Payment.find().sort({ date: -1, createdAt: -1 }),
      Staff.find().sort({ createdAt: -1 }),
      Notification.find().sort({ createdAt: -1 }),
      PlatformSettings.findOne({ key: "default" }),
    ]);

  return res.status(200).json({
    success: true,
    data: {
      owners: owners.map((d) => d.toJSON()),
      pgs: pgs.map((d) => d.toJSON()),
      plans: plans.map((d) => d.toJSON()),
      subscriptions: subscriptions.map((d) => d.toJSON()),
      payments: payments.map((d) => d.toJSON()),
      staff: staff.map((d) => d.toJSON()),
      notifications: notifications.map((d) => d.toJSON()),
      settings: settingsDoc ? settingsDoc.toJSON() : {},
    },
  });
});

// --- OWNERS ---
exports.getOwners = asyncHandler(async (req, res) => {
  const { status, city, search } = req.query;
  const filter = {};
  if (status && status !== "All") filter.status = status;
  if (city && city !== "All") filter.city = city;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { city: { $regex: search, $options: "i" } },
    ];
  }
  const list = await Owner.find(filter).sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.createOwner = asyncHandler(async (req, res) => {
  const { name, email, phone, city, planId, status, gstin, notes, pgCount } =
    req.body || {};
  if (!name || !email || !city) {
    return res
      .status(400)
      .json({ success: false, message: "Name, email, and city are required" });
  }

  const plan =
    (planId && (await findDoc(Plan, planId))) || (await Plan.findOne());
  const code = `OWN-${Math.floor(100 + Math.random() * 900)}`;

  const owner = await Owner.create({
    code,
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    phone: phone || "",
    city: String(city).trim(),
    pgCount: Number(pgCount) || 0,
    planId: plan ? plan.code || String(plan._id) : "PLAN-STARTER",
    planName: plan ? plan.name : "Starter",
    monthlySpend: plan ? plan.monthlyPrice : 1999,
    kycStatus: status === "Active" ? "Verified" : "Pending",
    status: status || "Pending",
    gstin: gstin || "",
    notes: notes || "",
  });

  const notificationWarning =
    owner.status === "Pending"
      ? await createAdminNotification({
          title: "Owner awaiting verification",
          message: `${owner.name} from ${owner.city} is awaiting review.`,
          route: "/owners",
        })
      : null;

  return res.status(201).json({
    success: true,
    data: owner.toJSON(),
    ...(notificationWarning ? { warning: notificationWarning } : {}),
  });
});

exports.updateOwner = asyncHandler(async (req, res) => {
  const owner = await findDoc(Owner, req.params.id);
  if (!owner) {
    return res.status(404).json({ success: false, message: "Owner not found" });
  }

  const updates = { ...req.body };
  if (updates.planId) {
    const plan = await findDoc(Plan, updates.planId);
    if (plan) {
      updates.planId = plan.code || String(plan._id);
      updates.planName = plan.name;
      updates.monthlySpend = plan.monthlyPrice;
    }
  }
  if (updates.status === "Active" && !updates.kycStatus) {
    updates.kycStatus = "Verified";
  }

  Object.assign(owner, updates);
  await owner.save();

  return res.status(200).json({ success: true, data: owner.toJSON() });
});

exports.deleteOwner = asyncHandler(async (req, res) => {
  const owner = await findDoc(Owner, req.params.id);
  if (!owner) {
    return res.status(404).json({ success: false, message: "Owner not found" });
  }
  await owner.deleteOne();
  return res.status(200).json({ success: true, message: "Owner deleted" });
});

// --- PG BUILDINGS ---
exports.getPgs = asyncHandler(async (req, res) => {
  const { status, city, type } = req.query;
  const filter = {};
  if (status && status !== "All") filter.status = status;
  if (city && city !== "All") filter.city = city;
  if (type && type !== "All") filter.type = type;

  const list = await PgBuilding.find(filter).sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.createPg = asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!body.name || !body.city || !body.area) {
    return res.status(400).json({
      success: false,
      message: "PG name, city, and area are required",
    });
  }

  const owner = body.ownerId ? await findDoc(Owner, body.ownerId) : null;
  const code = `PG-${Math.floor(200 + Math.random() * 799)}`;
  const totalBeds = Number(body.totalBeds) || 40;
  const occupiedBeds = Math.min(Number(body.occupiedBeds) || 0, totalBeds);

  const pg = await PgBuilding.create({
    code,
    name: String(body.name).trim(),
    ownerId: owner ? owner.code || String(owner._id) : body.ownerId || "OWN-101",
    ownerName: owner ? owner.name : body.ownerName || "Unknown Owner",
    city: String(body.city).trim(),
    area: String(body.area).trim(),
    type: body.type || "Co-living",
    totalBeds,
    occupiedBeds,
    minRent: Number(body.minRent) || 7000,
    maxRent: Number(body.maxRent) || 12000,
    amenities: Array.isArray(body.amenities) ? body.amenities : ["Wi-Fi", "Meals"],
    status: body.status || "Pending Review",
  });

  if (owner) {
    owner.pgCount = (owner.pgCount || 0) + 1;
    await owner.save();
  }

  const notificationWarning =
    pg.status === "Pending Review"
      ? await createAdminNotification({
          title: "PG awaiting review",
          message: `${pg.name} in ${pg.city} is awaiting review.`,
          route: "/pg-management",
        })
      : null;

  return res.status(201).json({
    success: true,
    data: pg.toJSON(),
    ...(notificationWarning ? { warning: notificationWarning } : {}),
  });
});

exports.updatePg = asyncHandler(async (req, res) => {
  const pg = await findDoc(PgBuilding, req.params.id);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG building not found" });
  }

  const updates = { ...req.body };
  if (updates.ownerId) {
    const owner = await findDoc(Owner, updates.ownerId);
    if (owner) {
      updates.ownerId = owner.code || String(owner._id);
      updates.ownerName = owner.name;
    }
  }

  Object.assign(pg, updates);
  await pg.save();
  return res.status(200).json({ success: true, data: pg.toJSON() });
});

exports.deletePg = asyncHandler(async (req, res) => {
  const pg = await findDoc(PgBuilding, req.params.id);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG building not found" });
  }
  await pg.deleteOne();
  return res.status(200).json({ success: true, message: "PG building deleted" });
});

// --- PLANS ---
exports.getPlans = asyncHandler(async (_req, res) => {
  const list = await Plan.find().sort({ monthlyPrice: 1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.createPlan = asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!body.name) {
    return res.status(400).json({ success: false, message: "Plan name is required" });
  }
  const code = `PLAN-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const plan = await Plan.create({
    code,
    name: String(body.name).trim(),
    tagline: body.tagline || "",
    monthlyPrice: Number(body.monthlyPrice) || 0,
    yearlyPrice: Number(body.yearlyPrice) || 0,
    maxPgs: Number(body.maxPgs) || 1,
    maxBeds: Number(body.maxBeds) || 50,
    commissionPercent: Number(body.commissionPercent) || 0,
    popular: Boolean(body.popular),
    active: body.active !== undefined ? Boolean(body.active) : true,
    features: Array.isArray(body.features) ? body.features : [],
  });
  return res.status(201).json({ success: true, data: plan.toJSON() });
});

exports.updatePlan = asyncHandler(async (req, res) => {
  const plan = await findDoc(Plan, req.params.id);
  if (!plan) {
    return res.status(404).json({ success: false, message: "Plan not found" });
  }
  Object.assign(plan, req.body);
  await plan.save();
  return res.status(200).json({ success: true, data: plan.toJSON() });
});

// --- SUBSCRIPTIONS ---
exports.getSubscriptions = asyncHandler(async (_req, res) => {
  const list = await Subscription.find().sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.createSubscription = asyncHandler(async (req, res) => {
  const { ownerId, planId, cycle = "Monthly", status = "Active", autoRenew = true } =
    req.body || {};
  const owner = await findDoc(Owner, ownerId);
  const plan = await findDoc(Plan, planId);
  if (!owner || !plan) {
    return res
      .status(400)
      .json({ success: false, message: "Valid owner and plan are required" });
  }

  const amount = cycle === "Yearly" ? plan.yearlyPrice : plan.monthlyPrice;
  const start = new Date();
  const renewal = new Date(start);
  renewal.setMonth(renewal.getMonth() + (cycle === "Yearly" ? 12 : 1));

  const sub = await Subscription.create({
    code: `SUB-${Math.floor(300 + Math.random() * 699)}`,
    ownerId: owner.code || String(owner._id),
    ownerName: owner.name,
    ownerEmail: owner.email,
    planId: plan.code || String(plan._id),
    planName: plan.name,
    cycle,
    amount,
    status,
    startDate: start.toISOString().slice(0, 10),
    renewalDate: renewal.toISOString().slice(0, 10),
    autoRenew: Boolean(autoRenew),
  });

  owner.planId = plan.code || String(plan._id);
  owner.planName = plan.name;
  owner.monthlySpend = plan.monthlyPrice;
  await owner.save();

  return res.status(201).json({ success: true, data: sub.toJSON() });
});

exports.updateSubscription = asyncHandler(async (req, res) => {
  const sub = await findDoc(Subscription, req.params.id);
  if (!sub) {
    return res
      .status(404)
      .json({ success: false, message: "Subscription not found" });
  }
  Object.assign(sub, req.body);
  await sub.save();
  return res.status(200).json({ success: true, data: sub.toJSON() });
});

exports.deleteSubscription = asyncHandler(async (req, res) => {
  const sub = await findDoc(Subscription, req.params.id);
  if (!sub) {
    return res
      .status(404)
      .json({ success: false, message: "Subscription not found" });
  }
  if (sub.status !== "Pending") {
    return res.status(409).json({
      success: false,
      message: "Only pending subscriptions can be deleted",
    });
  }

  await sub.deleteOne();
  return res
    .status(200)
    .json({ success: true, message: "Pending subscription deleted" });
});

// --- PAYMENTS ---
exports.getPayments = asyncHandler(async (_req, res) => {
  const list = await Payment.find().sort({ date: -1, createdAt: -1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.createPayment = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const owner = body.ownerId ? await findDoc(Owner, body.ownerId) : null;
  const settings = await PlatformSettings.findOne({ key: "default" });
  const gstRate = settings ? settings.gstRate : 18;
  const amount = Number(body.amount) || 0;
  const gstAmount = Math.round((amount * gstRate) / 100);

  const payment = await Payment.create({
    code: `PAY-${Math.floor(9100 + Math.random() * 899)}`,
    invoiceNo: `INV-2026-${Math.floor(100 + Math.random() * 899)}`,
    ownerId: owner ? owner.code || String(owner._id) : body.ownerId || "OWN-101",
    ownerName: owner ? owner.name : body.ownerName || "Owner",
    pgName: body.pgName || "Platform Billing",
    type: body.type || "Subscription",
    method: body.method || "Razorpay UPI",
    amount,
    gstAmount,
    status: body.status || "Paid",
    date: body.date || new Date().toISOString().slice(0, 10),
  });

  const notificationWarning =
    payment.status === "Pending" || payment.status === "Failed"
      ? await createAdminNotification({
          title: `Payment ${payment.status.toLowerCase()}`,
          message: `${payment.invoiceNo} for ${payment.ownerName} needs attention.`,
          route: "/payments",
        })
      : null;

  return res.status(201).json({
    success: true,
    data: payment.toJSON(),
    ...(notificationWarning ? { warning: notificationWarning } : {}),
  });
});

exports.updatePayment = asyncHandler(async (req, res) => {
  const payment = await findDoc(Payment, req.params.id);
  if (!payment) {
    return res.status(404).json({ success: false, message: "Payment not found" });
  }
  Object.assign(payment, req.body);
  await payment.save();
  return res.status(200).json({ success: true, data: payment.toJSON() });
});

// --- STAFF ---
exports.getStaff = asyncHandler(async (_req, res) => {
  const list = await Staff.find().sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.createStaff = asyncHandler(async (req, res) => {
  const { name, email, phone, role, department, password } = req.body || {};
  if (!name || !email) {
    return res
      .status(400)
      .json({ success: false, message: "Name and email are required" });
  }

  const member = await Staff.create({
    code: `STF-${Math.floor(10 + Math.random() * 89)}`,
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    phone: phone || "",
    role: role || "Verification Officer",
    department: department || "Trust & Safety",
    status: "Active",
    lastActive: "Invited just now",
    passwordHash: hashPassword(password || "StayEase@2026"),
  });

  return res.status(201).json({ success: true, data: member.toJSON() });
});

exports.updateStaff = asyncHandler(async (req, res) => {
  const member = await findDoc(Staff, req.params.id);
  if (!member) {
    return res.status(404).json({ success: false, message: "Staff member not found" });
  }
  const updates = { ...req.body };
  delete updates.passwordHash;
  Object.assign(member, updates);
  await member.save();
  return res.status(200).json({ success: true, data: member.toJSON() });
});

// --- NOTIFICATIONS ---
exports.getNotifications = asyncHandler(async (_req, res) => {
  const list = await Notification.find().sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  const note = await findDoc(Notification, req.params.id);
  if (!note) {
    return res.status(404).json({ success: false, message: "Notification not found" });
  }
  note.unread = false;
  await note.save();
  return res.status(200).json({ success: true, data: note.toJSON() });
});

exports.markAllNotificationsRead = asyncHandler(async (_req, res) => {
  await Notification.updateMany({}, { unread: false });
  return res.status(200).json({ success: true, message: "All marked as read" });
});

// --- SETTINGS & DEMO RESET ---
exports.getSettings = asyncHandler(async (_req, res) => {
  let settings = await PlatformSettings.findOne({ key: "default" });
  if (!settings) {
    settings = await PlatformSettings.create({ key: "default" });
  }
  return res.status(200).json({ success: true, data: settings.toJSON() });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  let settings = await PlatformSettings.findOne({ key: "default" });
  if (!settings) {
    settings = await PlatformSettings.create({ key: "default" });
  }
  Object.assign(settings, req.body);
  await settings.save();
  return res.status(200).json({ success: true, data: settings.toJSON() });
});

exports.resetDemo = asyncHandler(async (_req, res) => {
  await resetSeedData();
  const [owners, pgs, plans, subscriptions, payments, staff, notifications, settingsDoc] =
    await Promise.all([
      Owner.find().sort({ createdAt: -1 }),
      PgBuilding.find().sort({ createdAt: -1 }),
      Plan.find().sort({ monthlyPrice: 1 }),
      Subscription.find().sort({ createdAt: -1 }),
      Payment.find().sort({ date: -1, createdAt: -1 }),
      Staff.find().sort({ createdAt: -1 }),
      Notification.find().sort({ createdAt: -1 }),
      PlatformSettings.findOne({ key: "default" }),
    ]);

  return res.status(200).json({
    success: true,
    data: {
      owners: owners.map((d) => d.toJSON()),
      pgs: pgs.map((d) => d.toJSON()),
      plans: plans.map((d) => d.toJSON()),
      subscriptions: subscriptions.map((d) => d.toJSON()),
      payments: payments.map((d) => d.toJSON()),
      staff: staff.map((d) => d.toJSON()),
      notifications: notifications.map((d) => d.toJSON()),
      settings: settingsDoc ? settingsDoc.toJSON() : {},
    },
  });
});
