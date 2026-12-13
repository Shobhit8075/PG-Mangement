const mongoose = require("mongoose");
const Owner = require("../models/Owner");
const { signToken, verifyPassword } = require("../utils/authToken");
const normalizePhone = require("../utils/normalizePhone");

const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error("[Owner Auth Error]", err);
    return res.status(500).json({
      success: false,
      message: "Unable to complete owner authentication",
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

  return res.status(200).json({
    success: true,
    token,
    user: owner.toJSON(),
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const owner =
    (await Owner.findOne({ code: req.owner.id })) ||
    (mongoose.Types.ObjectId.isValid(req.owner.id)
      ? await Owner.findById(req.owner.id)
      : null);
  if (!owner) {
    return res
      .status(404)
      .json({ success: false, message: "Owner account not found" });
  }
  return res.status(200).json({ success: true, data: owner.toJSON() });
});
