import express from "express";
const addressRouter = express.Router();

import {
  addAddress,
  getAddressesByUser,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "../controllers/addressController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateAddress } from "../validators/addressValidator.js";
import { validate } from "../middleware/validate.js";

// ✅ Routes for Address Management

// Add a new address with validation
addressRouter.post("/", authMiddleware, validateAddress, validate, addAddress);

// Get all addresses for the logged-in user
addressRouter.get("/", authMiddleware, getAddressesByUser);

// Update an address by ID
addressRouter.put("/:id", authMiddleware, updateAddress);

// Delete an address by ID
addressRouter.delete("/:id", authMiddleware, deleteAddress);

// Set a specific address as default
addressRouter.put("/default/:id", authMiddleware, setDefaultAddress);

export default addressRouter;
