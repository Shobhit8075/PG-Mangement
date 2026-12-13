
const mongoose = require("mongoose");
const { verifyToken } = require("../utils/authToken");
const Staff = require("../models/Staff");
const Owner = require("../models/Owner");

const getToken = (req) => {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.slice(7).trim();
};

const findAccount = async (Model, id) => {
  if (!id) return null;

  let account = await Model.findOne({ code: id });

  if (!account && mongoose.Types.ObjectId.isValid(id)) {
    account = await Model.findById(id);
  }

  return account;
};

const requireSuperAdmin = async (req, res, next) => {
  try {
    const decoded = verifyToken(getToken(req));

    if (!decoded || decoded.role !== "Super Admin" || !decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: valid Super Admin token required",
      });
    }

    const admin = await findAccount(Staff, decoded.id);

    if (!admin || admin.role !== "Super Admin" || admin.status !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Super Admin account is inactive or unavailable",
      });
    }

    req.admin = {
      ...decoded,
      id: admin.code || String(admin._id),
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };

    return next();
  } catch (error) {
    console.error("Super Admin Auth Error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

const requireOwner = async (req, res, next) => {
  try {
    const decoded = verifyToken(getToken(req));

    if (!decoded || decoded.role !== "Owner" || !decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: valid Owner token required",
      });
    }

    const owner = await findAccount(Owner, decoded.id);

    if (!owner || owner.status !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Owner account is inactive or unavailable",
      });
    }

    req.owner = {
      ...decoded,
      id: owner.code || String(owner._id),
      email: owner.email,
      name: owner.name,
      role: "Owner",
    };

    return next();
  } catch (error) {
    console.error("Owner Auth Error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

module.exports = { requireSuperAdmin, requireOwner };
