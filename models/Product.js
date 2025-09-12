import mongoose from "mongoose";

// ------------------- Review Schema -------------------
const reviewSchema = new mongoose.Schema({
  user: { type: String, required: true },
  comment: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  createdAt: { type: Date, default: Date.now },
});

// ------------------- Product Schema -------------------
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    price: {
      type: Number,
      required: [true, "Product price is required"],
      min: [0, "Price cannot be negative"],
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Vendor reference is required"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: ["Stick", "Bowl", "Sandwich"],
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    quantity: {
      type: Number,
      default: 0,
    },

    // ---------- Nutrition Info ----------
    nutrition: {
      calories: { type: String, default: "" },
      fat: { type: String, default: "" },
      sugar: { type: String, default: "" },
      dietary: { type: String, default: "" },
    },

    // ---------- Ingredients ----------
    ingredients: {
      type: [String],
      default: [],
    },

    // ---------- Reviews ----------
    reviews: {
      type: [reviewSchema],
      default: [],
    },

    // ✅ NEW: Average Rating
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model("Product", productSchema);
export default Product;
