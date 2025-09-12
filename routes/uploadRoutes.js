import express from 'express';
import { uploadImage } from '../controllers/uploadController.js'; // ✅ Add this line
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authMiddleware, roleMiddleware(['vendor']), uploadImage); // ✅ No more error

export default router;
