import User from "../models/User.js";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";

// ------------------ Profile ------------------
export const getCustomerProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

export const updateCustomerProfile = async (req, res) => {
  try {
    const { name, email, phone, dob, anniversary, gender } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.name = name || user.name;
    user.email = email || user.email;
    user.phone = phone || user.phone;
    user.dob = dob;
    user.anniversary = anniversary;
    user.gender = gender;
    const updated = await user.save();
    res.json({ message: "Profile updated", user: updated });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ------------------ Wallet ------------------
export const getWalletBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ wallet: user.wallet || 0 });
  } catch (error) {
    res.status(500).json({ message: "Failed to get wallet balance" });
  }
};

export const addWalletAmount = async (req, res) => {
  const { userId, amount } = req.body;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.wallet = (user.wallet || 0) + amount;
    await user.save();
    res.json({ success: true, wallet: user.wallet });
  } catch (error) {
    res.status(500).json({ message: "Failed to add wallet amount" });
  }
};

export const customerDashboardCount = async (req, res) => {
  try {
    const customerId = req.user._id;

    // Total orders placed
    const orderCount = await Order.countDocuments({ customer: customerId });

    // Wishlist items
    // const wishlistCount = await Wishlist.countDocuments({
    //   customer: customerId,
    // });

    const wishlistCount = 0;

    // Cart items
    const cartCount = await Cart.countDocuments({ customer: customerId });

    // Wallet balance (if available in User schema)
    const customer =
      await User.findById(customerId).select("email name wallet");

    return res.json({
      message: "Customer dashboard data",
      customerInfo: {
        id: customerId,
        email: customer?.email,
        fullName: customer?.name,
        walletBalance: customer?.wallet || 0,
      },
      counts: {
        orders: orderCount,
        wishlist: wishlistCount,
        cart: cartCount,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error in customer dashboard",
      error: error.message,
    });
  }
};