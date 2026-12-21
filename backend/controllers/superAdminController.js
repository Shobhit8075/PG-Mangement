const mongoose = require("mongoose");
const Owner = require("../models/Owner");
const PgBuilding = require("../models/PgBuilding");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");
const SubscriptionTemplate = require("../models/SubscriptionTemplate");
const Payment = require("../models/Payment");
const Staff = require("../models/Staff");
const Notification = require("../models/Notification");
const PlatformSettings = require("../models/PlatformSettings");
const { signToken, hashPassword, verifyPassword } = require("../utils/authToken");
const normalizePhone = require("../utils/normalizePhone");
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


const ownerPhoneExists = async (normalizedPhone, excludeId) => {
  const formattedPhonePattern = new RegExp(
    `^\\D*${normalizedPhone.split("").join("\\D*")}\\D*$`
  );
  const filter = {
    $or: [
      { phoneNormalized: normalizedPhone },
      { phone: formattedPhonePattern },
    ],
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return Owner.exists(filter);
};

const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error("[SuperAdmin API Error]", err);
    const status =
      err.status ||
      (err.name === "ValidationError" || err.code === 11000 ? 400 : 500);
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

const ownerHasRedeemedFreeTemplate = async (owner, templateId) => {
  const ownerIds = [...new Set([owner.code || String(owner._id), String(owner._id)])];
  const filter = {
    ownerId: { $in: ownerIds },
    $or: [{ templateId }, { planId: templateId }],
  };
  return Boolean(await Subscription.exists(filter));
};

const SUBSCRIPTION_DURATIONS = {
  Yearly: 365,
  Monthly: 30,
  Weekly: 7,
  "Free Trial": 3,
  "Custom Day": 7,
};

const createSubscriptionFromTemplate = async (
  owner,
  template,
  autoRenew = true,
  paymentMode = "Paid",
  amount = template.amount
) => {
  const templateId = template.code || String(template._id);
  const ownerId = owner.code || String(owner._id);
  if (
    (Number(template.amount) <= 0 || template.cycle === "Free Trial") &&
    (await ownerHasRedeemedFreeTemplate(owner, templateId))
  ) {
    const error = new Error("This free plan has already been redeemed by this owner");
    error.status = 409;
    throw error;
  }
  const existingSubscription = await Subscription.exists({
    ownerId,
    status: { $in: ["Active", "Trial", "Pending"] },
  });
  if (existingSubscription) {
    const error = new Error("This owner already has an active subscription");
    error.status = 409;
    throw error;
  }
  const start = new Date();
  const renewal = new Date(start);
  renewal.setDate(renewal.getDate() + template.durationDays);
  const subscription = await Subscription.create({
    code: `SUB-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ownerId,
    ownerName: owner.name,
    ownerEmail: owner.email,
    planId: templateId,
    templateId,
    planName: template.name,
    cycle: template.cycle,
    durationDays: template.durationDays,
    amount,
    paymentMode,
    status: template.cycle === "Free Trial" ? "Trial" : "Active",
    startDate: start.toISOString().slice(0, 10),
    renewalDate: renewal.toISOString().slice(0, 10),
    autoRenew:
      template.cycle === "Free Trial" || paymentMode === "Free"
        ? false
        : Boolean(autoRenew),
  });

  try {
    owner.planId = templateId;
    owner.planName = template.name;
    owner.monthlySpend =
      paymentMode === "Free"
        ? 0
        : template.cycle === "Yearly"
        ? template.amount / 12
        : template.cycle === "Weekly"
          ? (template.amount * 30) / 7
          : template.cycle === "Custom Day"
            ? (template.amount * 30) / template.durationDays
            : template.cycle === "Free Trial"
              ? 0
              : template.amount;
    await owner.save();
  } catch (err) {
    await subscription.deleteOne();
    throw err;
  }

  return subscription;
};

const createSubscriptionPayments = async (
  owner,
  amount,
  paymentMode,
  partialPaidAmount,
  method
) => {
  if (paymentMode === "Free") return [];
  const entries =
    paymentMode === "Partially Paid"
      ? [
          { amount: Number(partialPaidAmount), status: "Paid" },
          {
            amount: Number(amount) - Number(partialPaidAmount),
            status: "Pending",
          },
        ]
      : [
          {
            amount: Number(amount),
            status: paymentMode === "Paid" ? "Paid" : "Pending",
          },
        ];
  const settings = await PlatformSettings.findOne({ key: "default" });
  const gstRate = settings ? Number(settings.gstRate) || 0 : 18;
  const payments = [];
  try {
    for (const [index, entry] of entries.entries()) {
      const uniqueCode = `${Date.now()}-${index}-${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      const payment = await Payment.create({
        code: `PAY-${uniqueCode}`,
        invoiceNo: `INV-${new Date().getFullYear()}-${uniqueCode}`,
        ownerId: owner.code || String(owner._id),
        ownerName: owner.name,
        type: "Subscription",
        method: method || "Manual",
        amount: entry.amount,
        gstAmount: Math.round((entry.amount * gstRate) / 100),
        status: entry.status,
      });
      payments.push(payment);
    }
    return payments;
  } catch (err) {
    if (payments.length) {
      await Payment.deleteMany({
        _id: { $in: payments.map((payment) => payment._id) },
      });
    }
    throw err;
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

exports.updateMe = asyncHandler(async (req, res) => {
  const member = await findDoc(Staff, req.admin.id);
  if (!member) {
    return res.status(404).json({
      success: false,
      message: "Super Admin profile was not found",
    });
  }

  const { name, email, phone } = req.body || {};
  if (name !== undefined) {
    const normalizedName = String(name).trim();
    if (!normalizedName) {
      return res.status(400).json({
        success: false,
        message: "Name is required",
      });
    }
    member.name = normalizedName;
  }
  if (email !== undefined) {
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }
    member.email = normalizedEmail;
  }
  if (phone !== undefined) member.phone = String(phone || "").trim();

  await member.save();
  return res.status(200).json({ success: true, data: member.toJSON() });
});

exports.changeMyPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  if (
    typeof currentPassword !== "string" ||
    typeof newPassword !== "string" ||
    typeof confirmPassword !== "string" ||
    !currentPassword ||
    !newPassword ||
    !confirmPassword
  ) {
    return res.status(400).json({
      success: false,
      message: "Current password, new password, and confirmation are required",
    });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({
      success: false,
      message: "New password must be between 8 and 128 characters",
    });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "New password and confirmation do not match",
    });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({
      success: false,
      message: "New password must be different from the current password",
    });
  }

  let member = await Staff.findOne({ code: req.admin.id }).select("+passwordHash");
  if (!member && mongoose.Types.ObjectId.isValid(req.admin.id)) {
    member = await Staff.findById(req.admin.id).select("+passwordHash");
  }
  if (!member || member.role !== "Super Admin") {
    return res.status(404).json({
      success: false,
      message: "Super Admin profile was not found",
    });
  }
  if (!verifyPassword(currentPassword, member.passwordHash)) {
    return res.status(401).json({
      success: false,
      message: "Current password is incorrect",
    });
  }

  member.passwordHash = hashPassword(newPassword);
  await member.save();
  return res.status(200).json({
    success: true,
    message: "Password changed successfully",
  });
});

// --- DASHBOARD BOOTSTRAP ---
exports.getDashboardSummary = asyncHandler(async (_req, res) => {
  const [owners, pgs, plans, subscriptions, subscriptionTemplates, payments, notifications, settingsDoc] =
    await Promise.all([
      Owner.find().sort({ createdAt: -1 }),
      PgBuilding.find().sort({ createdAt: -1 }),
      Plan.find().sort({ monthlyPrice: 1 }),
      Subscription.find().sort({ createdAt: -1 }),
      SubscriptionTemplate.find().sort({ createdAt: -1 }),
      Payment.find().sort({ date: -1, createdAt: -1 }),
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
      subscriptionTemplates: subscriptionTemplates.map((d) => d.toJSON()),
      payments: payments.map((d) => d.toJSON()),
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
      { address: { $regex: search, $options: "i" } },
    ];
  }
  const list = await Owner.find(filter).sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: list.map((d) => d.toJSON()) });
});

exports.createOwner = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    password,
    address,
    city,
    subscriptionTemplateId,
    paymentMode,
    partialPaidAmount,
    status,
    gstin,
    notes,
    pgCount,
  } = req.body || {};
  const ownerName = String(name || "").trim();
  const ownerEmail = String(email || "").trim().toLowerCase();
  if (!ownerName || !ownerEmail || !String(phone || "").trim()) {
    return res
      .status(400)
      .json({ success: false, message: "Name, email, and phone are required" });
  }

  const normalizedPhone = normalizePhone(phone);
  const phoneValue = String(phone || "").trim();
  const hasPassword =
    typeof password === "string" && password.trim().length > 0;
  if (phoneValue && (normalizedPhone.length < 7 || normalizedPhone.length > 15)) {
    return res
      .status(400)
      .json({ success: false, message: "Enter a valid phone number" });
  }
  if (hasPassword && password.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters",
    });
  }
  if (
    normalizedPhone &&
    (await ownerPhoneExists(normalizedPhone))
  ) {
    return res
      .status(409)
      .json({ success: false, message: "This phone number is already in use" });
  }

  const subscriptionTemplate = subscriptionTemplateId
    ? await findDoc(SubscriptionTemplate, subscriptionTemplateId)
    : null;
  if (!subscriptionTemplateId) {
    return res.status(400).json({
      success: false,
      message: "Select a subscription plan before creating an owner",
    });
  }
  if (subscriptionTemplateId && !subscriptionTemplate) {
    return res.status(400).json({
      success: false,
      message: "Selected subscription template was not found",
    });
  }
  if (subscriptionTemplate && !subscriptionTemplate.active) {
    return res.status(400).json({
      success: false,
      message: "Selected subscription template is inactive",
    });
  }
  const resolvedPaymentMode =
    subscriptionTemplate?.amount > 0 ? paymentMode || "Paid" : "Free";
  const validPaymentModes = ["Paid", "Unpaid", "Partially Paid", "Free"];
  if (subscriptionTemplate && !validPaymentModes.includes(resolvedPaymentMode)) {
    return res.status(400).json({
      success: false,
      message: "Select a valid subscription payment mode",
    });
  }
  const subscriptionAmount =
    resolvedPaymentMode === "Free"
      ? 0
      : Number(subscriptionTemplate?.amount || 0);
  const paidAmount = Number(partialPaidAmount);
  if (
    subscriptionTemplate &&
    resolvedPaymentMode === "Partially Paid" &&
    (!Number.isFinite(paidAmount) ||
      paidAmount <= 0 ||
      paidAmount >= subscriptionAmount)
  ) {
    return res.status(400).json({
      success: false,
      message: "Partial payment must be greater than zero and less than the plan amount",
    });
  }

  const code = `OWN-${Math.floor(100 + Math.random() * 900)}`;

  const owner = await Owner.create({
    code,
    name: ownerName,
    email: ownerEmail,
    phone: phoneValue,
    phoneNormalized: normalizedPhone || undefined,
    passwordHash: hashPassword(hasPassword ? password : phoneValue),
    address: String(address || "").trim(),
    city: String(city || "").trim(),
    pgCount: Number(pgCount) || 0,
    planId: "",
    planName: "",
    monthlySpend: 0,
    kycStatus: status === "Active" ? "Verified" : "Pending",
    status: status || "Pending",
    gstin: gstin || "",
    notes: notes || "",
  });

  let initialSubscription = null;
  const initialPayments = [];
  if (subscriptionTemplate) {
    try {
      initialSubscription = await createSubscriptionFromTemplate(
        owner,
        subscriptionTemplate,
        true,
        resolvedPaymentMode,
        subscriptionAmount
      );
      if (resolvedPaymentMode !== "Free") {
        const settings = await PlatformSettings.findOne({ key: "default" });
        const gstRate = settings ? Number(settings.gstRate) || 0 : 18;
        const paymentEntries =
          resolvedPaymentMode === "Partially Paid"
            ? [
                { amount: paidAmount, status: "Paid" },
                {
                  amount: subscriptionAmount - paidAmount,
                  status: "Pending",
                },
              ]
            : [
                {
                  amount: subscriptionAmount,
                  status: resolvedPaymentMode === "Paid" ? "Paid" : "Pending",
                },
              ];
        for (const [index, entry] of paymentEntries.entries()) {
          const uniqueCode = `${Date.now()}-${index}-${Math.random()
            .toString(36)
            .slice(2, 7)}`;
          const payment = await Payment.create({
            code: `PAY-${uniqueCode}`,
            invoiceNo: `INV-${new Date().getFullYear()}-${uniqueCode}`,
            ownerId: owner.code || String(owner._id),
            ownerName: owner.name,
            type: "Subscription",
            method: "Manual",
            amount: entry.amount,
            gstAmount: Math.round((entry.amount * gstRate) / 100),
            status: entry.status,
          });
          initialPayments.push(payment);
        }
      }
    } catch (err) {
      if (initialPayments.length) {
        await Payment.deleteMany({
          _id: { $in: initialPayments.map((payment) => payment._id) },
        });
      }
      if (initialSubscription) await initialSubscription.deleteOne();
      await owner.deleteOne();
      throw err;
    }
  }

  const notificationWarning =
    owner.status === "Pending"
      ? await createAdminNotification({
          title: "Owner awaiting verification",
          message: `${owner.name} is awaiting review.`,
          route: "/owners",
        })
      : null;

  return res.status(201).json({
    success: true,
    data: owner.toJSON(),
    ...(initialSubscription
      ? { subscription: initialSubscription.toJSON() }
      : {}),
    payments: initialPayments.map((payment) => payment.toJSON()),
    ...(notificationWarning ? { warning: notificationWarning } : {}),
  });
});

exports.updateOwner = asyncHandler(async (req, res) => {
  const owner = await findDoc(Owner, req.params.id);
  if (!owner) {
    return res.status(404).json({ success: false, message: "Owner not found" });
  }

  const updates = { ...req.body };
  delete updates.password;
  delete updates.passwordHash;
  delete updates.phoneNormalized;
  delete updates.planId;
  delete updates.planName;
  delete updates.monthlySpend;
  if (updates.phone !== undefined) {
    const phoneValue = String(updates.phone || "").trim();
    const normalizedPhone = normalizePhone(phoneValue);
    if (phoneValue && (normalizedPhone.length < 7 || normalizedPhone.length > 15)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid phone number" });
    }
    if (
      normalizedPhone &&
      (await ownerPhoneExists(normalizedPhone, owner._id))
    ) {
      return res
        .status(409)
        .json({ success: false, message: "This phone number is already in use" });
    }
    updates.phone = phoneValue;
    updates.phoneNormalized = normalizedPhone || null;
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

exports.getSubscriptionTemplates = asyncHandler(async (_req, res) => {
  const list = await SubscriptionTemplate.find().sort({ createdAt: -1 });
  return res
    .status(200)
    .json({ success: true, data: list.map((template) => template.toJSON()) });
});

exports.createSubscriptionTemplate = asyncHandler(async (req, res) => {
  const { name, cycle, durationDays, amount } = req.body || {};
  const normalizedName = String(name || "").trim();
  if (
    !normalizedName ||
    !Object.prototype.hasOwnProperty.call(SUBSCRIPTION_DURATIONS, cycle)
  ) {
    return res.status(400).json({
      success: false,
      message: "A template name and valid subscription type are required",
    });
  }

  const resolvedDurationDays =
    cycle === "Custom Day" || cycle === "Free Trial"
      ? Number(durationDays ?? SUBSCRIPTION_DURATIONS[cycle])
      : SUBSCRIPTION_DURATIONS[cycle];
  const resolvedAmount =
    cycle === "Free Trial" ? 0 : Number(amount);
  if (!Number.isInteger(resolvedDurationDays) || resolvedDurationDays < 1) {
    return res.status(400).json({
      success: false,
      message: "Duration must be a positive whole number of days",
    });
  }
  if (!Number.isFinite(resolvedAmount) || resolvedAmount < 0) {
    return res.status(400).json({
      success: false,
      message: "Amount must be a non-negative number",
    });
  }

  const matchingTemplates = await SubscriptionTemplate.find({
    amount: resolvedAmount,
  })
    .select("name")
    .lean();
  const normalizedNameKey = normalizedName.toLowerCase();
  if (
    matchingTemplates.some(
      (template) => template.name.trim().toLowerCase() === normalizedNameKey
    )
  ) {
    return res.status(409).json({
      success: false,
      message: "A subscription template with this name and amount already exists",
    });
  }

  let template;
  try {
    template = await SubscriptionTemplate.create({
      code: `STP-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: normalizedName,
      nameKey: normalizedNameKey,
      cycle,
      durationDays: resolvedDurationDays,
      amount: resolvedAmount,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.nameKey) {
      return res.status(409).json({
        success: false,
        message: "A subscription template with this name and amount already exists",
      });
    }
    throw error;
  }
  return res
    .status(201)
    .json({ success: true, data: template.toJSON() });
});

exports.updateSubscriptionTemplate = asyncHandler(async (req, res) => {
  const template = await findDoc(SubscriptionTemplate, req.params.id);
  if (!template) {
    return res
      .status(404)
      .json({ success: false, message: "Subscription template not found" });
  }
  if (typeof req.body?.active !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Template active status must be provided",
    });
  }
  template.active = req.body.active;
  await template.save();
  return res
    .status(200)
    .json({ success: true, data: template.toJSON() });
});

exports.createSubscription = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const owner = await findDoc(Owner, body.ownerId);
  if (!owner) {
    return res.status(404).json({ success: false, message: "Owner not found" });
  }
  const template = await findDoc(
    SubscriptionTemplate,
    body.templateId || body.planId
  );
  if (!template || !template.active) {
    return res.status(400).json({
      success: false,
      message: "Select an active subscription plan",
    });
  }

  const isFreePlan = template.amount <= 0 || template.cycle === "Free Trial";
  const paymentMode = isFreePlan ? "Free" : body.paymentMode || "Unpaid";
  if (!["Paid", "Unpaid", "Partially Paid", "Free"].includes(paymentMode)) {
    return res.status(400).json({
      success: false,
      message: "Select a valid subscription payment mode",
    });
  }
  const amount = paymentMode === "Free" ? 0 : Number(template.amount);
  const partialPaidAmount = Number(body.partialPaidAmount);
  if (
    paymentMode === "Partially Paid" &&
    (!Number.isFinite(partialPaidAmount) ||
      partialPaidAmount <= 0 ||
      partialPaidAmount >= amount)
  ) {
    return res.status(400).json({
      success: false,
      message: "Partial payment must be greater than zero and less than the plan amount",
    });
  }

  const previousOwnerPlan = {
    planId: owner.planId,
    planName: owner.planName,
    monthlySpend: owner.monthlySpend,
  };
  const subscription = await createSubscriptionFromTemplate(
    owner,
    template,
    true,
    paymentMode,
    amount
  );
  let payments = [];
  try {
    payments = await createSubscriptionPayments(
      owner,
      amount,
      paymentMode,
      partialPaidAmount,
      body.method
    );
  } catch (err) {
    await subscription.deleteOne();
    Object.assign(owner, previousOwnerPlan);
    await owner.save();
    throw err;
  }

  return res.status(201).json({
    success: true,
    data: subscription.toJSON(),
    owner: owner.toJSON(),
    payments: payments.map((payment) => payment.toJSON()),
  });
});

exports.updateSubscription = asyncHandler(async (req, res) => {
  const sub = await findDoc(Subscription, req.params.id);
  if (!sub) {
    return res
      .status(404)
      .json({ success: false, message: "Subscription not found" });
  }
  const body = req.body || {};
  const {
    templateId,
    planId,
    paymentMode: requestedPaymentMode,
    partialPaidAmount,
    method,
    ...updates
  } = body;
  const selectedTemplateId = templateId || planId;
  const changesPlan = Boolean(selectedTemplateId);
  if (
    changesPlan ||
    ["Active", "Trial"].includes(updates.status)
  ) {
    const existingSubscription = await Subscription.exists({
      ownerId: sub.ownerId,
      _id: { $ne: sub._id },
      status: { $in: ["Active", "Trial", "Pending"] },
    });
    if (existingSubscription) {
      return res.status(409).json({
        success: false,
        message: "This owner already has another active subscription",
      });
    }
  }

  if (!changesPlan) {
    Object.assign(sub, updates);
    await sub.save();
    return res.status(200).json({ success: true, data: sub.toJSON() });
  }

  const template = await findDoc(SubscriptionTemplate, selectedTemplateId);
  if (!template || !template.active) {
    return res.status(400).json({
      success: false,
      message: "Select an active subscription plan",
    });
  }
  const isFreePlan = template.amount <= 0 || template.cycle === "Free Trial";
  const resolvedPaymentMode = isFreePlan
    ? "Free"
    : requestedPaymentMode || "Unpaid";
  if (!["Paid", "Unpaid", "Partially Paid", "Free"].includes(resolvedPaymentMode)) {
    return res.status(400).json({
      success: false,
      message: "Select a valid subscription payment mode",
    });
  }
  const amount = resolvedPaymentMode === "Free" ? 0 : Number(template.amount);
  const resolvedPartialPaidAmount = Number(partialPaidAmount);
  if (
    resolvedPaymentMode === "Partially Paid" &&
    (!Number.isFinite(resolvedPartialPaidAmount) ||
      resolvedPartialPaidAmount <= 0 ||
      resolvedPartialPaidAmount >= amount)
  ) {
    return res.status(400).json({
      success: false,
      message: "Partial payment must be greater than zero and less than the plan amount",
    });
  }

  const previousSubscription = sub.toObject();
  const owner = await findDoc(Owner, sub.ownerId);
  if (!owner) {
    return res.status(404).json({ success: false, message: "Owner not found" });
  }
  const resolvedTemplateId = template.code || String(template._id);
  if (
    (Number(template.amount) <= 0 || template.cycle === "Free Trial") &&
    (await ownerHasRedeemedFreeTemplate(owner, resolvedTemplateId))
  ) {
    return res.status(409).json({
      success: false,
      message: "This free plan has already been redeemed by this owner",
    });
  }
  const previousOwnerPlan = owner
    ? {
        planId: owner.planId,
        planName: owner.planName,
        monthlySpend: owner.monthlySpend,
      }
    : null;
  const start = new Date();
  const renewal = new Date(start);
  renewal.setDate(renewal.getDate() + template.durationDays);
  Object.assign(sub, updates);
  sub.planId = template.code || String(template._id);
  sub.templateId = sub.planId;
  sub.planName = template.name;
  sub.cycle = template.cycle;
  sub.durationDays = template.durationDays;
  sub.amount = amount;
  sub.paymentMode = resolvedPaymentMode;
  sub.status = template.cycle === "Free Trial" ? "Trial" : "Active";
  sub.startDate = start.toISOString().slice(0, 10);
  sub.renewalDate = renewal.toISOString().slice(0, 10);
  sub.autoRenew =
    template.cycle === "Free Trial" || resolvedPaymentMode === "Free"
      ? false
      : Boolean(sub.autoRenew);

  let payments = [];
  try {
    await sub.save();
    if (owner) {
      owner.planId = sub.planId;
      owner.planName = template.name;
      owner.monthlySpend =
        resolvedPaymentMode === "Free"
          ? 0
          : template.cycle === "Yearly"
            ? amount / 12
            : template.cycle === "Weekly"
              ? (amount * 30) / 7
              : template.cycle === "Custom Day"
                ? (amount * 30) / template.durationDays
                : template.cycle === "Free Trial"
                  ? 0
                  : amount;
      await owner.save();
      payments = await createSubscriptionPayments(
        owner,
        amount,
        resolvedPaymentMode,
        resolvedPartialPaidAmount,
        method
      );
    }
  } catch (err) {
    if (payments.length) {
      await Payment.deleteMany({
        _id: { $in: payments.map((payment) => payment._id) },
      });
    }
    sub.set(previousSubscription);
    await sub.save();
    if (owner && previousOwnerPlan) {
      Object.assign(owner, previousOwnerPlan);
      await owner.save();
    }
    throw err;
  }

  return res.status(200).json({
    success: true,
    data: sub.toJSON(),
    payments: payments.map((payment) => payment.toJSON()),
  });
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
    payment.status === "Failed"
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

exports.resetDemo = asyncHandler(async (req, res) => {
  await resetSeedData();
  const [owners, pgs, plans, subscriptions, subscriptionTemplates, payments, notifications, settingsDoc] =
    await Promise.all([
      Owner.find().sort({ createdAt: -1 }),
      PgBuilding.find().sort({ createdAt: -1 }),
      Plan.find().sort({ monthlyPrice: 1 }),
      Subscription.find().sort({ createdAt: -1 }),
      SubscriptionTemplate.find().sort({ createdAt: -1 }),
      Payment.find().sort({ date: -1, createdAt: -1 }),
      Notification.find().sort({ createdAt: -1 }),
      PlatformSettings.findOne({ key: "default" }),
    ]);
  const currentUser =
    (await findDoc(Staff, req.admin.id)) ||
    (await Staff.findOne({ role: "Super Admin" }));

  return res.status(200).json({
    success: true,
    data: {
      owners: owners.map((d) => d.toJSON()),
      pgs: pgs.map((d) => d.toJSON()),
      plans: plans.map((d) => d.toJSON()),
      subscriptions: subscriptions.map((d) => d.toJSON()),
      subscriptionTemplates: subscriptionTemplates.map((d) => d.toJSON()),
      payments: payments.map((d) => d.toJSON()),
      currentUser: currentUser ? currentUser.toJSON() : null,
      notifications: notifications.map((d) => d.toJSON()),
      settings: settingsDoc ? settingsDoc.toJSON() : {},
    },
  });
});
