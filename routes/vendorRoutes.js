import express from "express";
import {
  getVendorStats,
  getVendorOrders,
  getTopSellingProducts,
  getVendorProfile,
  updateVendorProfile,
  deactivateVendor,
  bulkUpdateOrderStatuses,
  getVendorAnalytics
} from "../controllers/vendorController.js";

import upload from "../middleware/upload.js";

import {
  authMiddleware,
  roleMiddleware,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Restrict all routes below to authenticated vendors
router.use(authMiddleware, roleMiddleware(["vendor"]));

router.get("/stats", getVendorStats);
router.get("/orders", getVendorOrders);
router.get("/top-products", getTopSellingProducts);
router.get("/profile", getVendorProfile);
router.put("/profile", upload.single("file"), updateVendorProfile);
router.put("/orders/bulk-update", bulkUpdateOrderStatuses);
router.delete("/profile", deactivateVendor);
router.get(
  "/chart-data",
  authMiddleware,
  roleMiddleware(["vendor"]),
  getVendorAnalytics
);

export default router;
