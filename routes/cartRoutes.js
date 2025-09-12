import express from "express";
import {
  addToCart,
  getCart,
  removeFromCart,
} from "../controllers/cartController.js";
import { authMiddleware } from "../middleware/authMiddleware.js"; // Uncomment when enabling authentication

const cartRouter = express.Router();

cartRouter.get("/get", authMiddleware, getCart);
cartRouter.post("/add-cart", authMiddleware, addToCart);
cartRouter.delete("/delete/:id", authMiddleware, removeFromCart);
export default cartRouter;
