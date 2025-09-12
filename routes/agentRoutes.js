import express from "express";
const router = express.Router();

import {
  getAllAgents,
  getAssignedOrders,
  updateAgentProfile,
  getAgentProfile,
  updateOrderStatus,
  toggleAvailability,
  getDeliveryHistory,
  assignAgentToOrder,
  updateAgentLocation,
  getNewAlerts,
  agentSignup,
} from "../controllers/agentController.js";

import upload from "../middleware/upload.js";
import {
  authMiddleware,
  roleMiddleware,
} from "../middleware/authMiddleware.js";

// ----------------- Admin Only -----------------
router.get("/all", authMiddleware, roleMiddleware(["admin"]), getAllAgents);

router.post("/signup", agentSignup);

// ----------------- Authenticated Agent/Admin Routes -----------------
// router.use(authMiddleware, roleMiddleware(['agent', 'admin']));

/** 🧾 Orders */
router.get("/orders", authMiddleware, getAssignedOrders);
router.put("/orders/:orderId", authMiddleware, updateOrderStatus);

/** 👤 Profile */
router.get("/profile", authMiddleware, getAgentProfile);
router.put(
  "/profile",
  upload.single("profilePic"),
  authMiddleware, // Optional upload middleware for profile image
  updateAgentProfile
);
/** 📍 Update Live Location */
router.patch("/location", authMiddleware, updateAgentLocation);
/** 🔁 Availability */
router.put("/availability", authMiddleware, toggleAvailability);

/** 📜 History & Earnings */
router.get("/history", authMiddleware, getDeliveryHistory);

/** 🔔 Alerts */
router.get("/new-alerts", authMiddleware, getNewAlerts);

/** 📦 Assign Agent (for admins or delivery managers) */
router.put("/assign-agent/:orderId", authMiddleware, assignAgentToOrder);

export default router;
