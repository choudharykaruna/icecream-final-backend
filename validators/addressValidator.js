import { body } from 'express-validator';

export const validateAddress = [
  body('fullName').notEmpty().withMessage('Full name is required'),
  body('phoneNumber').notEmpty().isLength({ min: 10 }).withMessage('Valid phone number is required'),
  body('pincode').notEmpty().isLength({ min: 6 }).withMessage('Pincode is required'),
  body('city').notEmpty().withMessage('City is required'),
  body('state').notEmpty().withMessage('State is required'),
  body('addressLine').notEmpty().withMessage('Address line is required'),
];
