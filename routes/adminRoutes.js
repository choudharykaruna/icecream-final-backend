// routes/adminRoutes.js
import express from 'express';
import {
  signupAdmin,
  loginAdmin,
  requestAdminReset,
  verifyAdminReset,
  verifyAdminOtp,
  resendAdminOtp,
  getAdminProfile,
  updateAdminProfile,
  getAllUsers,
  toggleUserStatus,
  getAllVendors,
  toggleVendorStatus,
  getAllOrders,
  getAllProducts,
  deleteProduct,
  deleteUser,
  deleteVendor,
  approveProduct,
  deleteAdminAccount,
  rejectProduct,
} from '../controllers/adminController.js';

import { authMiddleware } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// ------------------ Auth ------------------
router.post('/signup', signupAdmin);
router.post('/login', loginAdmin);
router.post('/verify-otp', verifyAdminOtp);         // ✅ Added
router.post('/resend-otp', resendAdminOtp);    
router.post('/request-reset', requestAdminReset);
router.post('/verify-reset', verifyAdminReset);

// ------------------ Admin Profile ------------------
router.get('/profile', authMiddleware, roleMiddleware(['admin']), getAdminProfile);
router.put('/profile', authMiddleware, roleMiddleware(['admin']), updateAdminProfile);
router.delete(
  "/profile",
  authMiddleware,
  roleMiddleware(["admin"]),
  deleteAdminAccount
);

// ------------------ Users ------------------
router.get('/users', authMiddleware, roleMiddleware(['admin']), getAllUsers);
router.patch('/users/:id/status', authMiddleware, roleMiddleware(['admin']), toggleUserStatus);
router.delete('/users/:id', authMiddleware, roleMiddleware(['admin']), deleteUser);

// ------------------ Vendors ------------------
router.get('/vendors', authMiddleware, roleMiddleware(['admin']), getAllVendors);
router.patch('/vendors/:id/status', authMiddleware, roleMiddleware(['admin']), toggleVendorStatus);
router.delete('/vendors/:id', authMiddleware, roleMiddleware(['admin']), deleteVendor);

// ------------------ Orders ------------------
router.get('/orders', authMiddleware, roleMiddleware(['admin']), getAllOrders);

// ------------------ Products ------------------
router.get('/products', authMiddleware, roleMiddleware(['admin']), getAllProducts);
router.delete('/products/:id', authMiddleware, roleMiddleware(['admin']), deleteProduct);
router.patch('/products/:id/approve', authMiddleware, roleMiddleware(['admin']), approveProduct);
router.patch('/products/:id/reject', authMiddleware, roleMiddleware(['admin']), rejectProduct);

export default router;
