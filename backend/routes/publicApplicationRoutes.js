const express = require("express");
const ownerCtrl = require("../controllers/ownerController");

const router = express.Router();

router.get("/public/:slug", ownerCtrl.getPublicPG);
router.post("/public/:slug", ownerCtrl.submitPublicApplication);

module.exports = router;
