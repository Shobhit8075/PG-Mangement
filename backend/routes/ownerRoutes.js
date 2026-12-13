const express = require("express");
const ctrl = require("../controllers/ownerAuthController");
const { requireOwner } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/auth/login", ctrl.login);
router.get("/auth/me", requireOwner, ctrl.getMe);

module.exports = router;
