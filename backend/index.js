const path = require("path");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const superAdminRoutes = require("./routes/superAdminRoutes");
const ownerRoutes = require("./routes/ownerRoutes");
const publicApplicationRoutes = require("./routes/publicApplicationRoutes");
const { seedIfEmpty } = require("./services/seedSuperAdmin");
const supportTicketController = require("./controllers/supportTicketController");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "StayEase API Is Working Fine And Good",
  });
});

app.use("/api/super-admin", superAdminRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api/applications", publicApplicationRoutes);

const startServer = async () => {
  await connectDB();
  if (mongoose.connection.readyState === 1) {
    try {
      await seedIfEmpty();
      console.log("Super Admin collections verified/seeded");
    } catch (err) {
      console.error("Failed to seed initial Super Admin data:", err.message);
    }
  }

  const port = process.env.PORT || 3000;
  supportTicketController.closeExpiredResolvedTickets().catch((err) => {
    console.error("Failed to close expired support tickets:", err.message);
  });
  const ticketCloseTimer = setInterval(() => {
    supportTicketController.closeExpiredResolvedTickets().catch((err) => {
      console.error("Failed to close expired support tickets:", err.message);
    });
  }, 60 * 60 * 1000);
  ticketCloseTimer.unref?.();
  app.listen(port, () => {
    console.log("Server is running on the port", port);
  });
};

startServer();
