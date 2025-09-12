// 📁 routes/orderRoutes.js
import express from 'express';
const router = express.Router();

import {
  createOrder,
  getMyOrders,
  getOrderById,
  getTotalOrdersCount,
  trackOrderByOrderId,
  updateDeliveryStatus,
  cancelOrder,
  repeatOrder,
  getWalletBalance,
  addWalletAmount,
  getOrdersByCustomer,
  getOrdersByStatus,
  getLatestOrderForUser,
  updateAgentLocation,
  createCashOnDeliveryOrder
} from '../controllers/orderController.js';

import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

/* -------------------- PUBLIC -------------------- */

// ✅ Track Order Publicly
router.get('/track/:orderId', trackOrderByOrderId);

/* -------------------- DELIVERY AGENT ROUTES -------------------- */

// ✅ Update Agent Location
router.post(
  '/update-location/:orderId',
  authMiddleware,
  roleMiddleware(['delivery']),
  updateAgentLocation
);

/* -------------------- WALLET ROUTES (Customer Only) -------------------- */

router.get(
  '/wallet/balance',
  authMiddleware,
  roleMiddleware(['customer']),
  getWalletBalance
);

router.post(
  '/wallet/add',
  authMiddleware,
  roleMiddleware(['customer']),
  addWalletAmount
);

/* -------------------- ADMIN ROUTES -------------------- */

router.get(
  '/customer/:id/status/:status',
  authMiddleware,
  roleMiddleware(['admin']),
  getOrdersByStatus
);

router.get(
  '/customer/:id',
  authMiddleware,
  roleMiddleware(['admin']),
  getOrdersByCustomer
);

/* -------------------- CUSTOMER ROUTES -------------------- */

router.post(
  '/cash-on-delivery',
  authMiddleware,
  roleMiddleware(['customer']),
  createCashOnDeliveryOrder
);

router.post("/", authMiddleware, roleMiddleware(["customer"]), createOrder);



router.get(
  '/latest',
  authMiddleware,
  roleMiddleware(['customer']),
  getLatestOrderForUser
);

router.get(
  '/',
  authMiddleware,
  roleMiddleware(['customer']),
  getMyOrders
);

// ✅ FIXED: Place before `/:id`
router.get(
  '/count',
  authMiddleware,
  roleMiddleware(['customer']),
  getTotalOrdersCount
);

router.post(
  '/repeat/:orderId',
  authMiddleware,
  roleMiddleware(['customer']),
  repeatOrder
);

router.patch(
  '/:orderId/cancel',
  authMiddleware,
  roleMiddleware(['customer']),
  cancelOrder
);

/* -------------------- SHARED ROUTES -------------------- */

// ✅ Update delivery status
router.patch(
  '/:orderId/status',
  authMiddleware,
  roleMiddleware(['admin', 'vendor']),
  updateDeliveryStatus
);

// ❗ This must always be LAST among `/api/orders/...` routes
router.get(
  '/:id',
  authMiddleware,
  getOrderById
);

export default router;
