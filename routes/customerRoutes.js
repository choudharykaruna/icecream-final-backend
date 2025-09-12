import express from "express";
const router = express.Router();

import {
  getCustomerProfile,
  updateCustomerProfile,
  getWalletBalance,
  addWalletAmount,
  customerDashboardCount,
} from "../controllers/customerController.js";

import {
  authMiddleware,
  roleMiddleware,
} from "../middleware/authMiddleware.js";

// 🔒 Protect all routes: Only authenticated customers allowed
router.use(authMiddleware);
router.use(roleMiddleware(["customer"]));

/**
 * @route   GET /api/customer/profile
 * @desc    Get customer profile
 */
router.get("/profile", authMiddleware, getCustomerProfile);

/**
 * @route   PUT /api/customer/profile
 * @desc    Update customer profile
 */
router.put("/profile", authMiddleware, updateCustomerProfile);

/**
 * @route   GET /api/customer/wallet
 * @desc    Get wallet balance
 */
router.get("/wallet", authMiddleware, getWalletBalance);

/**
 * @route   POST /api/customer/wallet/add
 * @desc    Add amount to wallet
 */
router.post("/wallet/add", authMiddleware, addWalletAmount);

router.get("/dashboard", authMiddleware, customerDashboardCount);

export default router;
