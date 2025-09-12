import express from "express";
import User from "../models/User.js";
import { refreshToken } from "../controllers/tokenController.js";
import {
  signup,
  login,
  verifyEmail,
  resendOtp,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  verify2FA,
  logout
} from "../controllers/authController.js";

import {
  authMiddleware,
  roleMiddleware,
} from "../middleware/authMiddleware.js";
import {
  adminHandler,
  vendorHandler,
} from "../controllers/dashboardController.js";
// import { validateLogin } from '../validators/authValidator.js';
import { validate } from "../middleware/validate.js";

const router = express.Router();

// Public Routes with Validation
router.post("/signup", signup);
router.post("/login", login);
// OTP, Reset, 2FA
router.post("/verify-otp", verifyEmail);
router.post("/resend-otp", resendOtp);
router.post("/forgot-password", forgotPassword);
router.post("/verify-reset-otp", verifyResetOtp);
router.post("/reset-password", resetPassword);
router.post("/verify-2fa", verify2FA);

// Token Management
router.post("/refresh-token", refreshToken);

// Logout Route
router.post("/logout", logout);

// Protected Admin/Vendor Routes
router.get(
  "/admin-data",
  authMiddleware,
  roleMiddleware(["admin"]),
  adminHandler
);
router.get(
  "/vendor-data",
  authMiddleware,
  roleMiddleware(["vendor"]),
  vendorHandler
);

export default router;
