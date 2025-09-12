import express from 'express';
const router = express.Router();

import { addProductReview } from '../controllers/productController.js';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

// -------------------- Add Review to Product --------------------
// Route: POST /api/reviews/:id
// Access: Authenticated Customer
router.post(
  '/:id',
  authMiddleware,
  roleMiddleware(['customer']), // Optional: Limit to 'customer' role
  addProductReview
);

export default router;
