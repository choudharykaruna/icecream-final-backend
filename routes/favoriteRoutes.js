import express from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';
import {
  addFavorite,
  getFavorites,
  getFavoritesCount
} from '../controllers/favoriteController.js';

const router = express.Router();

// ✅ Add product to favorites
router.post('/:id', authMiddleware, roleMiddleware(['customer']), addFavorite);

// ✅ Get all favorites for user
router.get('/',authMiddleware, getFavorites);
// ✅ Get all favorites for user
router.get('/count',authMiddleware, getFavoritesCount);

export default router;
