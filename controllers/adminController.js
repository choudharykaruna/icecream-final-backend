import User from "../models/User.js";
import bcrypt from "bcryptjs";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { generateAccessToken, generateRefreshToken } from "../utils/token.js";
import crypto from "crypto";
import sendEmail from "../utils/sendEmails.js"; // Your email utility

// ------------------ Admin Signup ------------------
export const signupAdmin = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    // const otp = Math.floor(100000 + Math.random() * 900000).toString();
    // const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    const admin = new User({
      name,
      email,
      password: hashedPassword,
      role: "admin",
      isVerified: false,
      // otp,
      // otpExpires
    });

    await admin.save();
    // await sendEmail(email, 'Admin Email Verification - Kulfiwala', `Your OTP is: <strong>${otp}</strong>`);

    res.status(201).json({
      message: "Admin registered Successfully",
    });
  } catch (err) {
    res.status(500).json({ message: "Server error during signup", error: err.message });
  }
};

// ------------------ Admin OTP Verification ------------------
export const verifyAdminOtp = async (req, res) => {
  const { email, otp } = req.body;
  try {
    const admin = await User.findOne({ email, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    if (admin.isVerified)
      return res.status(400).json({ message: "Admin already verified" });

    if (admin.otp !== otp)
      return res.status(400).json({ message: "Invalid OTP" });
    if (admin.otpExpires < new Date())
      return res.status(400).json({ message: "OTP expired" });

    admin.isVerified = true;
    admin.otp = undefined;
    admin.otpExpires = undefined;
    await admin.save();

    res.status(200).json({ message: "Admin verified successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "OTP verification failed", error: err.message });
  }
};

// ------------------ Resend OTP ------------------
export const resendAdminOtp = async (req, res) => {
  const { email } = req.body;
  try {
    const admin = await User.findOne({ email, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });
    if (admin.isVerified)
      return res.status(400).json({ message: "Admin already verified" });

    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const newExpiry = new Date(Date.now() + 10 * 60 * 1000);

    admin.otp = newOtp;
    admin.otpExpires = newExpiry;
    await admin.save();

    await sendEmail(
      email,
      "Resend Admin OTP - Kulfiwala",
      `Your new OTP is: <strong>${newOtp}</strong>`
    );
    res
      .status(200)
      .json({ message: "OTP resent successfully", otpExpiry: newExpiry });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to resend OTP", error: err.message });
  }
};

// ------------------ Admin Login ------------------
export const loginAdmin = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user || user.role !== "admin") {
      return res.status(401).json({ message: "Unauthorized: Admin not found" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: "Admin email not verified" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials" });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    await user.save();

    const { password: _, ...safeUser } = user._doc;

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({ accessToken, user: safeUser });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
};

// ------------------ Users ------------------
export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const query = {
      role: "customer",
      name: { $regex: search, $options: "i" },
    };

    const users = await User.find(query, "-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const count = await User.countDocuments(query);
    res.status(200).json({ users, total: count });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching users", error: err.message });
  }
};

export const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isActive = !user.isActive;
    await user.save();

    res
      .status(200)
      .json({ message: `User ${user.isActive ? "activated" : "deactivated"}` });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error toggling user status", error: err.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ message: "User deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to delete user", error: err.message });
  }
};

// ------------------ Vendors ------------------
export const getAllVendors = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const query = {
      role: "vendor",
      name: { $regex: search, $options: "i" },
    };

    const vendors = await User.find(query, "-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const count = await User.countDocuments(query);
    res.status(200).json({ vendors, total: count });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching vendors", error: err.message });
  }
};

export const toggleVendorStatus = async (req, res) => {
  try {
    const vendor = await User.findById(req.params.id);
    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({ message: "Vendor not found" });
    }

    vendor.isActive = !vendor.isActive;
    await vendor.save();

    res.status(200).json({
      message: `Vendor ${vendor.isActive ? "activated" : "deactivated"}`,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error toggling vendor status", error: err.message });
  }
};

export const deleteVendor = async (req, res) => {
  try {
    const deleted = await User.findOneAndDelete({
      _id: req.params.id,
      role: "vendor",
    });
    if (!deleted) return res.status(404).json({ message: "Vendor not found" });
    res.status(200).json({ message: "Vendor deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to delete vendor", error: err.message });
  }
};

// ------------------ Orders ------------------
export const getAllOrders = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

        const [orders, total] = await Promise.all([
          Order.find()
            .populate("orderItems.product", "name price image")
            .populate("vendor", "name email") // ✅ vendors inside items
            .populate("user", "name email")
            .populate("assignedAgent", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
          Order.countDocuments(),
        ]);

    const formattedOrders = orders.map((order) => {
      // ✅ Get unique vendor names from all orderItems
      const vendorNames = Array.from(
        new Set(
          order.orderItems
            .map((item) => item.vendor?.name)
            .filter((name) => !!name)
        )
      );

      return {
        _id: order._id,
        orderId: order.orderId,
        customerName: order.user?.name ?? "N/A",
        vendorNames: vendorNames.length > 0 ? vendorNames : ["N/A"], // ✅ array of vendor names
        products: order.orderItems.map((item) => ({
          name: item.product?.name ?? "N/A",
          qty: item.qty,
          price: item.price,
        })),
        totalPrice: order.totalPrice,
        status: order.deliveryStatus,
        date: order.createdAt,
        assignedAgent: order.assignedAgent?._id ?? null,
        assignedAgentName: order.assignedAgent?.name ?? "N/A",
      };
    });

    res.status(200).json({ orders: formattedOrders, total });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching orders", error: error.message });
  }
};

// ------------------ Products ------------------
export const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .populate("vendor", "name email")
      .sort({ createdAt: -1 });

    const formatted = products.map((p) => ({
      _id: p._id,
      name: p.name,
      price: p.price,
      imageUrl: p.imageUrl,
      category: p.category,
      vendorName: p.vendor?.name || "N/A",
      createdAt: p.createdAt,
    }));

    res.status(200).json(formatted);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching products", error: err.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    res.status(200).json({ message: "Product deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to delete product", error: err.message });
  }
};

// ------------------ Admin Forgot Password ------------------

export const requestAdminReset = async (req, res) => {
  const { email } = req.body;

  try {
    const admin = await User.findOne({ email, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    admin.resetOtp = otp;
    admin.resetOtpExpires = expires;
    await admin.save();

    const html = `
        <div style="font-family: Arial, sans-serif; color: #342b0c;">
          <h2>KulfiWala Admin Password Reset</h2>
          <p>Hi ${admin.name},</p>
          <p>Use the following OTP to reset your admin password:</p>
          <h3 style="background:#f3c30e;padding:10px;width:fit-content;">${otp}</h3>
          <p>This OTP will expire in 10 minutes.</p>
          <p>If you didn’t request this, please ignore this email.</p>
          <br />
          <strong>– KulfiWala Team</strong>
        </div>
      `;

    const sent = await sendEmail(email, "Admin Password Reset OTP", html);
    if (!sent) {
      return res.status(500).json({ message: "Failed to send OTP email" });
    }

    res
      .status(200)
      .json({ message: "OTP sent successfully", otpExpiry: expires });
  } catch (err) {
    console.error("OTP send error:", err);
    res.status(500).json({ message: "Error sending OTP", error: err.message });
  }
};

export const verifyAdminReset = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const admin = await User.findOne({ email, role: "admin" });

    if (!admin || !admin.resetOtp || !admin.resetOtpExpires) {
      return res.status(400).json({ message: "No valid OTP found" });
    }

    if (admin.resetOtp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (admin.resetOtpExpires < new Date()) {
      return res.status(400).json({ message: "OTP has expired" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    admin.password = hashedPassword;
    admin.resetOtp = undefined;
    admin.resetOtpExpires = undefined;
    await admin.save();

    res.status(200).json({ message: "Password has been reset successfully" });
  } catch (err) {
    console.error("Reset error:", err);
    res
      .status(500)
      .json({ message: "Error resetting password", error: err.message });
  }
};

// ------------------ Admin Profile ------------------
export const getAdminProfile = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id).select("-password");
    if (!admin || admin.role !== "admin") {
      return res.status(404).json({ message: "Admin not found" });
    }
    res.status(200).json(admin);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to load profile", error: err.message });
  }
};

export const updateAdminProfile = async (req, res) => {
  try {
    const { name, password, profilePic, otp } = req.body;
    const admin = await User.findById(req.user.id);
    if (!admin || admin.role !== "admin") {
      return res.status(404).json({ message: "Admin not found" });
    }

    if (otp !== admin.otp) {
            return res.status(404).json({ message: "otp is not verfied" });
    }

    if (name) admin.name = name;
    if (profilePic) admin.profilePic = profilePic;
    if (password) admin.password = await bcrypt.hash(password, 10);
    admin.otp = otp;
    admin.verifyAdminOtp = true;

    await admin.save();
    res.status(200).json({ message: "Profile updated" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to update profile", error: err.message });
  }
};

// ------------------ Admin Product Approval ------------------
export const approveProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    product.isApproved = true;
    await product.save();
    res.status(200).json({ message: "Product approved" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to approve product", error: err.message });
  }
};

export const rejectProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    product.isApproved = false;
    await product.save();
    res.status(200).json({ message: "Product rejected" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to reject product", error: err.message });
  }
};

// ------------------ Admin Logs (Audit Trail) ------------------
// Placeholder: can be implemented later with a dedicated Log model
export const logAdminAction = async (action, adminId, details) => {
  console.log(`[AUDIT] Admin ${adminId} performed: ${action}`, details);
  // In production, save this in a dedicated collection for logs
};

export async function deleteAdminAccount(req, res) {
  try {
    const admin = await User.findById(req.user.id);
    if (!admin) return res.status(404).json({ message: " user not found" });
    await User.deleteOne({ _id: req.user.id });

    // Optional: delete related data (logs, projects, etc.)
    // await Project.deleteMany({ adminId: req.user.id });

    return res.status(200).json({ message: "Admin account deleted successfully" });
  } catch (error) {
    console.error("Error deleting admin account:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
}


