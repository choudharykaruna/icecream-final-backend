import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // 🔐 Basic Auth Info
    name: { type: String, required: false, trim: true },
    email: {
      type: String,
      // unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: false },

    // ✅ Verification & OTPs
    isVerified: { type: Boolean, default: false },
    isMobileVerified: { type: Boolean, default: false },
    otp: String,
    otpExpires: Date,
    resetOtp: String,
    resetOtpExpires: Date,
    twoFactorOtp: String,
    twoFactorOtpExpires: Date,
    refreshToken: { type: String, default: null },

    // 👥 User Role & Status
    role: {
      type: String,
      enum: ["customer", "vendor", "agent", "admin"],
      default: "customer",
    },
    isCancelled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },

    // 🧑 Profile Details
    profilePic: { type: String, default: "" },

    mobile: {
      type: String,
    },

    // 🏪 Vendor Info
    shopName: { type: String, trim: true },
    dob: { type: String, trim: true },
    gender: { type: String, trim: true },
    anniversary: { type: String, trim: true },
    shopAddress: { type: String, trim: true },
    // Delivery Agent
    vehicleType: {
      type: String,
      default: "Scooter",
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    liveLocation: {
      lat: { type: Number, default: 28.6139 },
      lng: { type: Number, default: 77.209 },
    },

    // 💰 Wallet
    wallet: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
