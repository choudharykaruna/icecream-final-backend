import express from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';
import {
customerDashboardCount
} from '../controllers/dashboardController.js';
const router = express.Router();

router.get('/admin', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  // Fetch stats, user info, product summary for admin
  res.json({ message: 'Admin dashboard data' });
});

router.get('/vendor', authMiddleware, roleMiddleware(['vendor']), async (req, res) => {
  // Fetch vendor-specific stats/products based on req.user._id
  res.json({ message: 'Vendor dashboard data' });
});

