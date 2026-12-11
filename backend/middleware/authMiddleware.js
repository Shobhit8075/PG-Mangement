const { verifyToken } = require("../utils/authToken");

const requireSuperAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: invalid or missing Super Admin token",
    });
  }

  req.admin = decoded;
  return next();
};

module.exports = { requireSuperAdmin };
