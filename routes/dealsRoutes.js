import express from 'express';
import { getDeals, createDeal, editDeal, deleteDeal } from '../controllers/dealsController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.get('/', getDeals);

/* Admin Only Routes */
router.post('/add', authMiddleware, roleMiddleware(['admin']), upload.single('image'), createDeal);
router.put('/:id', authMiddleware, roleMiddleware(['admin']), upload.single('image'), editDeal);
router.delete('/:id', authMiddleware, roleMiddleware(['admin']), deleteDeal);

export default router;