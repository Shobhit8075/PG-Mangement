const mongoose = require("mongoose");
const Owner = require("../models/Owner");
const Subscription = require("../models/Subscription");
const SubscriptionTemplate = require("../models/SubscriptionTemplate");
const PlatformSettings = require("../models/PlatformSettings");
const PgBuilding = require("../models/PgBuilding");
const {
  signToken,
  verifyPassword,
  hashPassword,
} = require("../utils/authToken");
const normalizePhone = require("../utils/normalizePhone");

const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error("[Owner Auth Error]", err);
    return res.status(500).json({
      success: false,
      message: "Unable to complete owner authentication",
    });
  });

const findOwnerById = async (id, extraSelect = "") => {
  if (!id) return null;
  let query = Owner.findOne({ code: id });
  if (extraSelect) query = query.select(extraSelect);
  let owner = await query;
  if (!owner && mongoose.Types.ObjectId.isValid(id)) {
    let byIdQuery = Owner.findById(id);
    if (extraSelect) byIdQuery = byIdQuery.select(extraSelect);
    owner = await byIdQuery;
  }
  return owner;
};

const getAvailableTemplates = (templates, subscriptions, redeemedFreePlanIds = []) => {
  const redeemedTemplateIds = new Set([
    ...subscriptions.map((subscription) => subscription.templateId || subscription.planId),
    ...redeemedFreePlanIds,
  ]);
  return templates
    .filter((template) => {
      const templateId = template.code || String(template._id);
      const isFree = Number(template.amount) <= 0 || template.cycle === "Free Trial";
      return template.active || (isFree && redeemedTemplateIds.has(templateId));
    })
    .map((template) => {
    const templateId = template.code || String(template._id);
    const isFree = Number(template.amount) <= 0 || template.cycle === "Free Trial";
    return {
      ...template.toJSON(),
      redeemed: isFree && redeemedTemplateIds.has(templateId),
    };
  });
};

exports.getPlatformName = asyncHandler(async (_req, res) => {
  const settings = await PlatformSettings.findOne({ key: "default" });
  return res.status(200).json({
    success: true,
    data: { platformName: settings?.platformName || "StayEase" },
  });
});

const enrichOwnerProfile = async (ownerDoc) => {
  const ownerId = ownerDoc.code || String(ownerDoc._id);
  const ownerIds = [ownerId, String(ownerDoc._id)];
  const [subs, pgCount, availablePlans] = await Promise.all([
    Subscription.find({ ownerId: { $in: [...new Set(ownerIds)] } }).sort({
      startDate: -1,
      createdAt: -1,
    }),
    PgBuilding.countDocuments({ ownerId }),
      SubscriptionTemplate.find().sort({ createdAt: -1 }),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const currentSubscription =
    subs.find(
      (subscription) =>
        ["Active", "Trial"].includes(subscription.status) &&
        subscription.renewalDate >= today
    ) || null;
  const availableTemplates = getAvailableTemplates(
    availablePlans,
    subs,
    ownerDoc.redeemedFreePlanIds || []
  );

  const profile = ownerDoc.toJSON();
  profile.pgCount = pgCount;
  profile.subscription = currentSubscription
    ? currentSubscription.toJSON()
    : null;
  profile.availablePlans = availableTemplates;
  return profile;
};

exports.getSubscription = asyncHandler(async (req, res) => {
  const owner = await findOwnerById(req.owner.id);
  if (!owner) {
    return res
      .status(404)
      .json({ success: false, message: "Owner account not found" });
  }

  const ownerId = owner.code || String(owner._id);
  const ownerIds = [ownerId, String(owner._id)];
  const [subscriptions, availablePlans] = await Promise.all([
    Subscription.find({
      ownerId: { $in: [...new Set(ownerIds)] },
    }).sort({ startDate: -1, createdAt: -1 }),
    SubscriptionTemplate.find().sort({ createdAt: -1 }),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const current =
    subscriptions.find(
      (subscription) =>
        ["Active", "Trial"].includes(subscription.status) &&
        subscription.renewalDate >= today
    ) || null;
  const remainingTemplates = getAvailableTemplates(
    availablePlans,
    subscriptions,
    owner.redeemedFreePlanIds || []
  );
  const remainingDays = current
    ? Math.max(
        0,
        Math.ceil(
          (new Date(`${current.renewalDate}T00:00:00.000Z`).getTime() -
            new Date(`${today}T00:00:00.000Z`).getTime()) /
            86400000
        )
      )
    : null;

  return res.status(200).json({
    success: true,
    data: {
      currentSubscription: current
        ? { ...current.toJSON(), remainingDays }
        : null,
      availablePlans: remainingTemplates,
      quotas: {
        sms: { configured: false, status: "Not configured" },
        whatsapp: { configured: false, status: "Not configured" },
      },
    },
  });
});

exports.redeemFreePlan = asyncHandler(async (req, res) => {
  const owner = await findOwnerById(req.owner.id);
  if (!owner) {
    return res.status(404).json({ success: false, message: "Owner account not found" });
  }

  const templateId = String(req.body?.templateId || "").trim();
  if (!templateId) {
    return res.status(400).json({ success: false, message: "Select a free plan" });
  }
  const templateOr = [{ code: templateId }];
  if (mongoose.Types.ObjectId.isValid(templateId)) templateOr.push({ _id: templateId });
  const template = await SubscriptionTemplate.findOne({ active: true, $or: templateOr });
  if (!template) {
    return res.status(404).json({ success: false, message: "This plan is no longer available" });
  }
  if (Number(template.amount) > 0 && template.cycle !== "Free Trial") {
    return res.status(400).json({ success: false, message: "Only free plans can be redeemed here" });
  }

  const ownerId = owner.code || String(owner._id);
  const ownerIds = [...new Set([ownerId, String(owner._id)])];
  const redeemedBefore = (owner.redeemedFreePlanIds || []).includes(templateId) ||
    await Subscription.exists({
      ownerId: { $in: ownerIds },
      $or: [{ templateId }, { planId: templateId }],
    });
  if (redeemedBefore) {
    return res.status(409).json({ success: false, message: "This free plan has already been redeemed" });
  }

  const today = new Date().toISOString().slice(0, 10);
  const activeSubscription = await Subscription.exists({
    ownerId: { $in: ownerIds },
    $or: [
      { status: "Pending" },
      { status: { $in: ["Active", "Trial"] }, renewalDate: { $gte: today } },
    ],
  });
  if (activeSubscription) {
    return res.status(409).json({ success: false, message: "An active subscription already exists" });
  }

  const claimedOwner = await Owner.findOneAndUpdate(
    { _id: owner._id, redeemedFreePlanIds: { $ne: templateId } },
    { $addToSet: { redeemedFreePlanIds: templateId } },
    { new: true }
  );
  if (!claimedOwner) {
    return res.status(409).json({ success: false, message: "This free plan has already been redeemed" });
  }

  const start = new Date();
  const renewal = new Date(start);
  renewal.setDate(renewal.getDate() + Number(template.durationDays));
  let subscription;
  try {
    subscription = await Subscription.create({
      code: `SUB-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ownerId,
      ownerName: owner.name,
      ownerEmail: owner.email,
      planId: templateId,
      templateId,
      planName: template.name,
      cycle: template.cycle,
      durationDays: Number(template.durationDays),
      amount: 0,
      paymentMode: "Free",
      status: template.cycle === "Free Trial" ? "Trial" : "Active",
      startDate: start.toISOString().slice(0, 10),
      renewalDate: renewal.toISOString().slice(0, 10),
      autoRenew: false,
    });
    owner.planId = templateId;
    owner.planName = template.name;
    owner.monthlySpend = 0;
    await owner.save();
  } catch (error) {
    if (subscription) await subscription.deleteOne().catch(() => {});
    await Owner.updateOne({ _id: owner._id }, { $pull: { redeemedFreePlanIds: templateId } });
    throw error;
  }

  return res.status(201).json({
    success: true,
    message: "Free plan activated successfully",
    data: { subscription: subscription.toJSON() },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body || {};
  const loginIdentifier = String(identifier || "").trim();
  if (!loginIdentifier || typeof password !== "string" || !password) {
    return res.status(400).json({
      success: false,
      message: "Email or phone number and password are required",
    });
  }

  const isEmail = loginIdentifier.includes("@");
  const ownerQuery = isEmail
    ? { email: loginIdentifier.toLowerCase() }
    : { phoneNormalized: normalizePhone(loginIdentifier) };

  const owner = await Owner.findOne(ownerQuery).select(
    "+passwordHash +phoneNormalized"
  );
  if (!owner || !verifyPassword(password, owner.passwordHash)) {
    return res.status(401).json({
      success: false,
      message: "Invalid email/phone number or password",
    });
  }
  if (owner.status !== "Active") {
    return res.status(403).json({
      success: false,
      message:
        owner.status === "Suspended"
          ? "Your account has been suspended. Please contact support."
          : "Your account is not active yet. Please contact support.",
    });
  }

  const token = signToken({
    id: owner.code || String(owner._id),
    email: owner.email,
    phone: owner.phone,
    role: "Owner",
    name: owner.name,
  });

  const user = await enrichOwnerProfile(owner);

  return res.status(200).json({
    success: true,
    token,
    user,
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const owner = await findOwnerById(req.owner.id);
  if (!owner) {
    return res
      .status(404)
      .json({ success: false, message: "Owner account not found" });
  }
  const user = await enrichOwnerProfile(owner);
  return res.status(200).json({ success: true, data: user });
});

exports.updateMe = asyncHandler(async (req, res) => {
  const owner = await findOwnerById(req.owner.id);
  if (!owner) {
    return res
      .status(404)
      .json({ success: false, message: "Owner account not found" });
  }

  const { name, phone, address, city, gstin } = req.body || {};
  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must be at least 2 characters",
      });
    }
    owner.name = cleanName;
  }
  if (phone !== undefined) {
    const cleanPhone = String(phone).trim();
    const normalizedPhone = normalizePhone(cleanPhone);
    if (cleanPhone && (normalizedPhone.length < 7 || normalizedPhone.length > 15)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid phone number",
      });
    }
    if (normalizedPhone) {
      const duplicate = await Owner.findOne({
        phoneNormalized: normalizedPhone,
        _id: { $ne: owner._id },
      }).select("_id");
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Phone number is already in use",
        });
      }
    }
    owner.phone = cleanPhone;
    owner.phoneNormalized = normalizedPhone || undefined;
  }
  if (address !== undefined) owner.address = String(address).trim();
  if (city !== undefined) owner.city = String(city).trim();
  if (gstin !== undefined) owner.gstin = String(gstin).trim().toUpperCase();

  await owner.save();

  // Keep ownerName synced on owner's PG buildings when name changes
  if (name !== undefined) {
    await PgBuilding.updateMany(
      { ownerId: owner.code || String(owner._id) },
      { ownerName: owner.name }
    );
  }

  const user = await enrichOwnerProfile(owner);
  return res.status(200).json({ success: true, data: user });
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

  const owner = await findOwnerById(req.owner.id, "+passwordHash");
  if (!owner) {
    return res
      .status(404)
      .json({ success: false, message: "Owner account not found" });
  }
  if (!verifyPassword(currentPassword, owner.passwordHash)) {
    return res.status(401).json({
      success: false,
      message: "Current password is incorrect",
    });
  }

  owner.passwordHash = hashPassword(newPassword);
  await owner.save();

  return res.status(200).json({
    success: true,
    message: "Password updated successfully",
  });
});
