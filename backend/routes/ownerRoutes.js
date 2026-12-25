const express = require("express");
const authCtrl = require("../controllers/ownerAuthController");
const ownerCtrl = require("../controllers/ownerController");
const supportCtrl = require("../controllers/supportTicketController");
const { requireOwner } = require("../middleware/authMiddleware");

const router = express.Router();

// Auth
router.post("/auth/login", authCtrl.login);
router.get("/platform-name", authCtrl.getPlatformName);
router.get("/auth/me", requireOwner, authCtrl.getMe);
router.patch("/auth/me", requireOwner, authCtrl.updateMe);
router.patch("/auth/me/password", requireOwner, authCtrl.changeMyPassword);
router.get("/subscription", requireOwner, authCtrl.getSubscription);
router.post("/subscription/redeem-free", requireOwner, authCtrl.redeemFreePlan);

// Protected Owner endpoints
router.use(requireOwner);

// Dashboard & Notifications
router.get("/dashboard/home", ownerCtrl.getDashboardHome);
router.get("/dashboard/notifications", ownerCtrl.getNotifications);
router.patch("/dashboard/notifications/read", ownerCtrl.markNotificationsRead);

// Support tickets
router.get("/support/contact", supportCtrl.getContact);
router.get("/support/tickets", supportCtrl.getOwnerTickets);
router.post("/support/tickets", supportCtrl.createTicket);
router.post("/support/tickets/:id/replies", supportCtrl.replyOwnerTicket);
router.post("/support/tickets/:id/reopen", supportCtrl.reopenOwnerTicket);
router.patch("/support/tickets/:id/read", supportCtrl.markOwnerTicketRead);

// PG Buildings
router.get("/pgs", ownerCtrl.getPGs);
router.post("/pgs", ownerCtrl.createPG);
router.patch("/pgs/:idOrSlug", ownerCtrl.updatePG);

// Rooms & Facilities
router.get("/rooms/types", ownerCtrl.getRoomTypes);
router.post("/rooms/types", ownerCtrl.createRoomType);
router.delete("/rooms/types", ownerCtrl.deleteRoomType);
router.get("/facilities", ownerCtrl.getFacilities);
router.post("/facilities", ownerCtrl.createFacility);
router.delete("/facilities/:id", ownerCtrl.deleteFacility);
router.get("/rooms", ownerCtrl.getAllRooms);
router.get("/pgs/:idOrSlug/rooms", ownerCtrl.getPGRooms);
router.post("/pgs/:idOrSlug/rooms", ownerCtrl.createRoom);
router.post("/pgs/:idOrSlug/rooms/bulk", ownerCtrl.createRoomsBulk);
router.put("/pgs/:idOrSlug/rooms/:roomId", ownerCtrl.updateRoom);
router.delete("/pgs/:idOrSlug/rooms/:roomId", ownerCtrl.deleteRoom);

// Applications & Tenants
router.get("/applications", ownerCtrl.getApplications);
router.post("/applications", ownerCtrl.createApplication);
router.post("/applications/:id/approve", ownerCtrl.approveApplication);
router.post("/applications/:id/reject", ownerCtrl.rejectApplication);

router.get("/tenants", ownerCtrl.getTenants);
router.post("/tenants/:id/vacate", ownerCtrl.vacateTenant);

// Rent Ledger
router.get("/ledger", ownerCtrl.getLedger);
router.post("/ledger", ownerCtrl.createLedgerEntry);
router.post("/ledger/generate-monthly", ownerCtrl.generateMonthlyLedger);
router.patch("/ledger/:id/pay", ownerCtrl.markLedgerPaid);
router.delete("/ledger/:id", ownerCtrl.deleteLedgerEntry);

module.exports = router;
