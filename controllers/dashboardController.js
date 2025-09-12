import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

// Admin Dashboard
export const adminHandler = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalVendors = await User.countDocuments({ role: "vendor" });
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();

    // 🔹 Sum of totalPrice for all paid orders
    const revenueResult = await Order.aggregate([
      { $match: { isPaid: true } }, // only count paid orders
      { $group: { _id: null, totalRevenue: { $sum: "$totalPrice" } } },
    ]);

    const totalRevenue =
      revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

    res.json({
      message: "Admin dashboard data",
      stats: {
        totalUsers,
        totalVendors,
        totalProducts,
        totalOrders,
        totalRevenue,
      },
      userInfo: {
        id: req.user._id,
        email: req.user.email,
        role: req.user.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error in admin dashboard",
      error: error.message,
    });
  }
};

// Vendor Dashboard
export const vendorHandler = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const products = await Product.find({ vendor: vendorId });

    res.json({
      message: "Vendor dashboard data",
      vendorInfo: {
        id: vendorId,
        email: req.user.email,
      },
      products,
      productCount: products.length,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        message: "Server error in vendor dashboard",
        error: error.message,
      });
  }
};


