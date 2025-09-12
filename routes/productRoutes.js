import express from "express";
const router = express.Router();
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getMyProducts,
  getProductsByCategory,
  getPeopleAlsoLookingFor,
  addProductReview,
} from "../controllers/productController.js";

import upload from "../middleware/upload.js";
import {
  authMiddleware,
  roleMiddleware,
} from "../middleware/authMiddleware.js";

// ----------------- Public Routes -----------------

// ✅ Get all products (for customers)
router.get("/", getProducts);

// ✅ Submit a review for a product (customer only)
router.post(
  "/reviews/:id",
  authMiddleware,
  roleMiddleware(["customer"]),
  addProductReview
);

// ✅ Get products by category
router.get("/category", getProductsByCategory);

// ✅ People also looking for products
router.get("/people-also-looking-for", getPeopleAlsoLookingFor);

// ----------------- Vendor/Admin Routes -----------------

// ✅ Get vendor's own products (with pagination/filter)
router.get("/mine", authMiddleware, roleMiddleware(["vendor"]), getMyProducts);

// ✅ Create a new product (vendor/admin only)
router.post(
  "/",
  authMiddleware,
  roleMiddleware(["vendor", "admin"]),
  upload.single("imageFile"),
  createProduct
);

// ✅ Update product by ID (only if vendor owns it or admin)
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware(["vendor", "admin"]),
  upload.single("imageFile"), // 👈 accept new image optionally
  updateProduct
);

// ✅ Delete product by ID (only if vendor owns it or admin)
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware(["vendor", "admin"]),
  deleteProduct
);

// ✅ Get a single product by ID (MUST BE LAST to avoid conflicts)
router.get("/:id", getProductById);

export default router;
