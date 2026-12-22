const express = require("express");
const ctrl = require("../controllers/superAdminController");
const supportCtrl = require("../controllers/supportTicketController");
const { requireSuperAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// Public auth endpoint
router.post("/auth/login", ctrl.login);

// Protected Super Admin routes
router.use(requireSuperAdmin);

router.get("/auth/me", ctrl.getMe);
router.patch("/auth/me", ctrl.updateMe);
router.patch("/auth/me/password", ctrl.changeMyPassword);
router.get("/dashboard", ctrl.getDashboardSummary);

// Owners
router.get("/owners", ctrl.getOwners);
router.post("/owners", ctrl.createOwner);
router.patch("/owners/:id", ctrl.updateOwner);
router.delete("/owners/:id", ctrl.deleteOwner);

// Plans
router.get("/plans", ctrl.getPlans);
router.post("/plans", ctrl.createPlan);
router.patch("/plans/:id", ctrl.updatePlan);

// Subscriptions
router.get("/subscriptions", ctrl.getSubscriptions);
router.post("/subscriptions", ctrl.createSubscription);
router.get("/subscription-templates", ctrl.getSubscriptionTemplates);
router.post("/subscription-templates", ctrl.createSubscriptionTemplate);
router.patch("/subscription-templates/:id", ctrl.updateSubscriptionTemplate);
router.patch("/subscriptions/:id", ctrl.updateSubscription);
router.delete("/subscriptions/:id", ctrl.deleteSubscription);

// Payments
router.get("/payments", ctrl.getPayments);
router.post("/payments", ctrl.createPayment);
router.patch("/payments/:id", ctrl.updatePayment);

// Notifications
router.get("/notifications", ctrl.getNotifications);
router.patch("/notifications/read-all", ctrl.markAllNotificationsRead);
router.patch("/notifications/:id/read", ctrl.markNotificationRead);

// Owner support tickets
router.get("/support-tickets", supportCtrl.getAllTickets);
router.patch("/support-tickets/:id/read", supportCtrl.markAdminTicketRead);
router.patch("/support-tickets/:id", supportCtrl.updateTicket);

// Settings & Demo Reset
router.get("/settings", ctrl.getSettings);
router.put("/settings", ctrl.updateSettings);
router.post("/reset-demo", ctrl.resetDemo);

module.exports = router;
