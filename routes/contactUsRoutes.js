import express from 'express';
const router = express.Router();

import { contactUsController } from '../controllers/contactUsController.js';
router.post(
  '/',
  contactUsController
);

export default router;
