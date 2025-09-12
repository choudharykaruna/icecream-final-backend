import express from 'express';
import { getMyProfile, updateMyProfile } from '../controllers/profileController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/me')
  .get(authMiddleware, getMyProfile)
  .put(authMiddleware, updateMyProfile);

export default router;
