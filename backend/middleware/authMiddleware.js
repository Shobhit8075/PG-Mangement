const { verifyToken } = require("../utils/authToken");

const requireSuperAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  const decoded = verifyToken(token);
  if (!decoded || decoded.role !== "Super Admin") {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: valid Super Admin token required",
    });
  }

  req.admin = decoded;
  return next();
};

module.exports = { requireSuperAdmin };
