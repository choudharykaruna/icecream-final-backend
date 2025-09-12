import express from 'express';
import {
  createOrder,
  verifyPayment,
  createCODOrder // ✅ Add this
} from '../controllers/paymentController.js';

import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/create-order', createOrder);
router.post('/verify-payment', authMiddleware, verifyPayment);

// ✅ COD order route (protected)
router.post('/cod-order', authMiddleware, createCODOrder);

export default router;
