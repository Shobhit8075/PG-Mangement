const express = require("express");
const ctrl = require("../controllers/superAdminController");
const { requireSuperAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// Public auth endpoint
router.post("/auth/login", ctrl.login);

// Protected Super Admin routes
router.use(requireSuperAdmin);

router.get("/auth/me", ctrl.getMe);
router.get("/dashboard", ctrl.getDashboardSummary);

// Owners
router.get("/owners", ctrl.getOwners);
router.post("/owners", ctrl.createOwner);
router.patch("/owners/:id", ctrl.updateOwner);
router.delete("/owners/:id", ctrl.deleteOwner);

// PG Buildings
router.get("/pgs", ctrl.getPgs);
router.post("/pgs", ctrl.createPg);
router.patch("/pgs/:id", ctrl.updatePg);
router.delete("/pgs/:id", ctrl.deletePg);

// Plans
router.get("/plans", ctrl.getPlans);
router.post("/plans", ctrl.createPlan);
router.patch("/plans/:id", ctrl.updatePlan);

// Subscriptions
router.get("/subscriptions", ctrl.getSubscriptions);
router.post("/subscriptions", ctrl.createSubscription);
router.patch("/subscriptions/:id", ctrl.updateSubscription);

// Payments
router.get("/payments", ctrl.getPayments);
router.post("/payments", ctrl.createPayment);
router.patch("/payments/:id", ctrl.updatePayment);

// Staff
router.get("/staff", ctrl.getStaff);
router.post("/staff", ctrl.createStaff);
router.patch("/staff/:id", ctrl.updateStaff);

// Notifications
router.get("/notifications", ctrl.getNotifications);
router.patch("/notifications/read-all", ctrl.markAllNotificationsRead);
router.patch("/notifications/:id/read", ctrl.markNotificationRead);

// Settings & Demo Reset
router.get("/settings", ctrl.getSettings);
router.put("/settings", ctrl.updateSettings);
router.post("/reset-demo", ctrl.resetDemo);

module.exports = router;
