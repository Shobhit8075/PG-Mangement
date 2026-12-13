const mongoose = require("mongoose");
const Owner = require("../models/Owner");
const Subscription = require("../models/Subscription");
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

const enrichOwnerProfile = async (ownerDoc) => {
  const ownerId = ownerDoc.code || String(ownerDoc._id);
  const [subs, pgCount] = await Promise.all([
    Subscription.find({ ownerId }).sort({ startDate: -1, createdAt: -1 }),
    PgBuilding.countDocuments({ ownerId }),
  ]);

  const currentSubscription =
    subs.find((s) => ["Active", "Trial", "Pending"].includes(s.status)) ||
    subs[0] ||
    null;

  const profile = ownerDoc.toJSON();
  profile.pgCount = pgCount;
  profile.subscription = currentSubscription
    ? currentSubscription.toJSON()
    : null;
  return profile;
};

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

  const { name, address, city, gstin } = req.body || {};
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
