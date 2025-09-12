import jwt from "jsonwebtoken";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import FavoriteProduct from "../models/FavoriteProduct.js";
// ------------------------ Create Product ------------------------
export const createProduct = async (req, res) => {
  try {
    console.log(req.body);
    const {
      name,
      description = "",
      price,
      category,
      stock,
      nutrition = {},
      ingredients = [],
    } = req.body;

    console.log(req.body, "jjjjjj");

    if (!name || !price || !category || !stock) {
      return res
        .status(400)
        .json({ message: "Name, price, stock, and category are required" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Product image is required" });
    }

    const imageUrl = `/uploads/products/${req.file.filename}`;

    const newProduct = new Product({
      name: name.trim(),
      description: description.trim(),
      price,
      category,
      stock,
      imageUrl, // ✅ directly from uploaded file
      vendor: req.user._id,
      nutrition: {
        calories: nutrition.calories || "",
        fat: nutrition.fat || "",
        sugar: nutrition.sugar || "",
        dietary: nutrition.dietary || "",
      },
      ingredients: Array.isArray(ingredients) ? ingredients : [],
    });

    const saved = await newProduct.save();
    res.status(201).json(saved);
  } catch (err) {
    console.error("❌ Error creating product:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// ------------------------ Get All Products (Public) ------------------------
export const getProducts = async (req, res) => {
  try {
    let userId = null;

    // ✅ Optional Auth Handling
    const authHeader = req.headers.authorization;

    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log("🧾 Decoded Token:", decoded);
        userId = decoded.id;
      } catch (err) {
        console.warn("⚠️ Invalid or expired token. Proceeding as guest.", err);
      }
    }

    // ✅ Fetch Products
    const products = await Product.find({ isActive: true }).populate(
      "vendor",
      "name email"
    );
    console.log("📦 Total Products Fetched:", products.length);

    // ✅ Fetch Favorites if Logged In
    let favoriteIds = [];
    if (userId) {
      const favDocs = await FavoriteProduct.find({ user: userId }).select(
        "product"
      );
      favoriteIds = favDocs.map((f) => f.product.toString());
    }

    // ✅ Mark favorites
    const productsWithFavorites = products.map((prod) => {
      const prodIdStr = prod._id.toString();
      const isFavorite = favoriteIds.includes(prodIdStr);
      console.log(`🔍 Product ID: ${prodIdStr} - isFavorite: ${isFavorite}`);
      return {
        ...prod.toObject(),
        isFavorite,
      };
    });

    res.json(productsWithFavorites);
  } catch (err) {
    console.error("❌ Error fetching products:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// ------------------------ Get Single Product By ID ------------------------
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "vendor",
      "name email"
    );
    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json(product);
  } catch (err) {
    console.error("❌ Error fetching product:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// ------------------------ Update Product ------------------------
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const isVendor = product.vendor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isVendor && !isAdmin) {
      return res
        .status(403)
        .json({ message: "Access denied: Not product owner or admin" });
    }

    // Optional: handle image update
    let imageUrl = product.imageUrl; // default to existing
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`; // new file uploaded
    } else if (req.body.image) {
      imageUrl = req.body.image.trim(); // from text input (in case of fallback)
    }

    const updates = {
      name: req.body.name?.trim() ?? product.name,
      description: req.body.description?.trim() ?? product.description,
      price: req.body.price ?? product.price,
      category: req.body.category ?? product.category,
      stock: req.body.stock ?? product.stock,
      imageUrl, // ✅ use updated or original imageUrl
      nutrition: {
        calories:
          req.body["nutrition[calories]"] ??
          req.body.calories ??
          product.nutrition.calories,
        fat:
          req.body["nutrition[fat]"] ?? req.body.fat ?? product.nutrition.fat,
        sugar:
          req.body["nutrition[sugar]"] ??
          req.body.sugar ??
          product.nutrition.sugar,
        dietary:
          req.body["nutrition[dietary]"] ??
          req.body.dietary ??
          product.nutrition.dietary,
      },
      ingredients: req.body.ingredients ?? product.ingredients,
    };

    Object.assign(product, updates);

    const updated = await product.save();
    res.json(updated);
  } catch (err) {
    console.error("❌ Error updating product:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// ------------------------ Delete Product ------------------------
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const isVendor = product.vendor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isVendor && !isAdmin) {
      return res
        .status(403)
        .json({ message: "Access denied: Not product owner or admin" });
    }

    await product.deleteOne();
    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting product:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// ------------------------ Get My Products (Vendor only) ------------------------
export const getMyProducts = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { page = 1, limit = 8, search = "", category = "" } = req.query;

    const query = {
      vendor: vendorId,
      ...(search && { name: { $regex: search, $options: "i" } }),
      ...(category && { category }),
    };

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      products,
      total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("❌ Error fetching vendor products:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// ------------------------ Get Products by Category (public) ------------------------
// ✅ Get products by category
export const getProductsByCategory = async (req, res) => {
  try {
    const { category, limit = 4 } = req.query;

    if (!category) {
      return res.status(400).json({ message: "Category is required" });
    }

    const products = await Product.find({ category, isActive: true })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({ products });
  } catch (error) {
    console.error("Error fetching products by category:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch products", error: error.message });
  }
};

// ------------------------ Get Products by Category (public) ------------------------
export const getPeopleAlsoLookingFor = async (req, res) => {
  try {
    // Aggregate total order count per product
    const topProducts = await Order.aggregate([
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$orderItems.product",
          totalOrdered: { $sum: "$orderItems.qty" },
        },
      },
      { $sort: { totalOrdered: -1 } },
      { $limit: 10 }, // Change this to how many products you want
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $project: {
          _id: 0,
          productId: "$product._id",
          name: "$product.name",
          imageUrl: "$product.imageUrl",
          totalOrdered: 1,
          price: "$product.price",
          averageRating: "$product.averageRating",
        },
      },
    ]);

    res.json(topProducts);
  } catch (error) {
    console.error("❌ Error fetching top products:", error);
    res.status(500).json({
      message: "Failed to fetch top ordered products",
      error: error.message,
    });
  }
};

// ------------------------ Add Product Review ------------------------
export const addProductReview = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const { comment, rating } = req.body;
    if (!comment || typeof rating !== "number") {
      return res
        .status(400)
        .json({ message: "Comment and rating are required" });
    }

    // Add new review
    product.reviews.push({
      user: req.user.name || "Anonymous",
      comment,
      rating,
    });

    // ✅ Recalculate average rating
    const totalRatings = product.reviews.reduce((acc, r) => acc + r.rating, 0);
    product.averageRating = totalRatings / product.reviews.length;

    // Save product with updated review and averageRating
    await product.save();

    res.status(201).json({ message: "Review submitted successfully" });
  } catch (err) {
    console.error("❌ Error adding review:", err.message);
    res.status(500).json({ message: "Internal server error" });
  }
};
