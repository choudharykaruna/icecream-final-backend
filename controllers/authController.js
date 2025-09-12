import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import sendEmail from "../utils/sendEmails.js";
import twilio from "twilio";

// ------------------ Helper: Generate OTP ------------------
const generateOtp = () => ({
  code: Math.floor(100000 + Math.random() * 900000).toString(),
  expires: new Date(Date.now() + 5 * 60 * 1000), // 5 minute
});

// ------------------------ SIGNUP ------------------------
export const signup = async (req, res) => {
  let {
    name,
    email,
    role = "customer",
    mobile,
    shopName,
    address,
    password,
  } = req.body;
  email = email.toLowerCase();

  // if (!name || !email || !mobile) {
  //   return res.status(400).json({ message: 'Name, email and mobile are required.' });
  // }

  const validRoles = ["customer", "vendor", "admin", "agent"];

  if (!validRoles.includes(role)) {
    return res.status(400).json({ message: "Invalid role specified" });
  }

  let hashedPassword = "";
  if (role === "vendor" || role === "admin") {
    const strongPassword = /^(?=.*[A-Z])(?=.*\d).{6,}$/;
    if (!strongPassword.test(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 6 characters, include a number and an uppercase letter.",
      });
    }
    hashedPassword = await bcrypt.hash(password, 10);
  }

  // const strongPassword = /^(?=.*[A-Z])(?=.*\d).{6,}$/;
  // if (!strongPassword.test(password)) {
  //   return res.status(400).json({
  //     message: 'Password must be at least 6 characters, include a number and an uppercase letter.',
  //   });
  // }

  //   hashedPassword = await bcrypt.hash(password, 10);

  try {
    if (email) {
      const existingUser = await User.findOne({ email });
      console.log(existingUser, "fff");
      if (existingUser)
        return res.status(400).json({ message: "Email already registered" });
    }

    if (mobile && role !== "vendor") {
      const exsistPhoneNo = await User.findOne({ mobile });
      if (exsistPhoneNo)
        return res.status(400).json({ message: "Mobile already registered" });
    }

    const recentOtpUser = await User.findOne({
      email,
      otpExpires: { $gt: Date.now() - 2 * 60 * 1000 },
    });
    if (recentOtpUser) {
      return res
        .status(429)
        .json({ message: "Please wait before requesting another OTP." });
    }

    if (role === "admin") {
      const user = new User({
        name,
        email,
        password: hashedPassword,
        shopName,
        shopAddress,
        otp,
        otpExpires,
        mobile,
        role,
      });
      const saveReponse = await user.save();
      const html = `
      <div style="font-family: sans-serif;">
        <h2>Your OTP Code</h2>
        <p>Use the following OTP to verify your email: <strong>${otp}</strong></p>
        <p>This code will expire in 10 minutes.</p>
      </div>
    `;
      await sendEmail(email, "Verify Your Email - Kulfiwala", html);
      res.status(201).json({
        message: "Successfully Registered",
        data: saveReponse,
        message: "OTP sent",
        otpExpiry: otpExpires.toISOString(),
      });
    }

    const { code: otp, expires: otpExpires } = generateOtp();

    const user = new User({
      name,
      email,
      password: hashedPassword,
      shopName,
      shopAddress: address,
      otp,
      otpExpires,
      mobile,
      role,
    });

    await user.save();

    const html = `
      <div style="font-family: sans-serif;">
        <h2>Your OTP Code</h2>
        <p>Use the following OTP to verify your email: <strong>${otp}</strong></p>
        <p>This code will expire in 10 minutes.</p>
      </div>
    `;
    await sendEmail(email, "Verify Your Email - Kulfiwala", html);

    res.status(201).json({
      message: "OTP sent",
      otpExpiry: otpExpires.toISOString(),
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Signup failed", details: err.message });
  }
};

// ------------------------ VERIFY EMAIL ------------------------
export const verifyEmail = async (req, res) => {
  const { email, otp, mobile } = req.body;
  try {
    let user;
    if (email) {
      user = await User.findOne({ email });
      console.log(user, "user");
      if (!user) return res.status(400).json({ message: "User not found" });
      // if (user.isVerified) return res.status(400).json({ message: 'Email already verified' });
      // if (!user.otp || !user.otpExpires) return res.status(400).json({ message: 'OTP not set or expired' });
      console.log(otp, "llll");
      if (+user.otp !== +otp)
        return res.status(400).json({ message: "Invalid OTP" });
      if (Date.now() > new Date(user.otpExpires).getTime()) {
        return res.status(400).json({ message: "OTP has expired" });
      }

      user.isVerified = true;
      user.otp = undefined;
      user.otpExpires = undefined;
      await user.save();

      return res
        .status(200)
        .json({ message: "Email successfully verified. You can now log in." });
    }
    if (mobile) {
      user = await User.findOne({ mobile });
      if (!user) return res.status(400).json({ message: "User not found" });
    }
    if (user.isMobileVerified)
      return res.status(400).json({ message: "mobile already verified" });
    // if (!user.otp || !user.otpExpires) return res.status(400).json({ message: 'OTP not set or expired' });
    if (+user.otp !== +otp)
      return res.status(400).json({ message: "Invalid OTP" });
    if (Date.now() > new Date(user.otpExpires).getTime()) {
      return res.status(400).json({ message: "OTP has expired" });
    }

    user.isMobileVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    return res
      .status(200)
      .json({ message: "Email successfully verified. You can now log in." });
  } catch (err) {
    console.error("Verification error:", err);
    return res
      .status(500)
      .json({ error: "Verification failed", details: err.message });
  }
};

// ------------------------ LOGIN ------------------------
export const login = async (req, res) => {
  const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
  let { mobile, email, password, role } = req.body;
  try {
    if (mobile && role === "customer") {
      if (!mobile)
        return res.status(400).json({ message: "Mobile number is required" });

      try {
        const user = await User.findOne({ mobile, role: "customer" });
        if (!user) return res.status(400).json({ message: "User not found" });
        // if (!user.isVerified) return res.status(400).json({ message: 'Please verify your mobile number first' });
        // Generate OTP
        const { code: otp, expires } = generateOtp();
        user.otp = otp;
        user.isMobileVerified = false;
        user.otpExpires = expires;
        await user.save();

        //    Send OTP via Twilio SMS
        await client.messages.create({
          body: `Your Kulfiwala login OTP is: ${otp}. It will expire in 10 minutes.`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: `+91${mobile}`, // or just mobile if you already store with country code
        });

        return res
          .status(200)
          .json({ message: "OTP sent via SMS", requires2FA: true });
      } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ error: "Login failed", details: err.message });
      }
    }

    if (email) {
      const user = await User.findOne({ email });
      console.log(user, "user");
      if (!user)
        return res
          .status(400)
          .json({ message: "User not found with this email" });

      if (password) {
        const isMatch = bcrypt.compare(password, user.password);
        if (!isMatch)
          return res.status(401).json({ message: "Invalid password" });
      }

      if (user.role === "agent") {
        const accessToken = jwt.sign(
          { id: user._id, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: "1d" }
        );
        console.log(accessToken, "accesstokennn");
        return res.status(200).json({
          message: "Login successful",
          accessToken,
          user,
        });
      }

      const { code: otp, expires } = generateOtp();
      user.otp = otp;
      user.otpExpires = expires;
      await user.save();

      // Send OTP via email (implement sendEmail if needed)
      const html = `
        <div style="font-family: sans-serif;">
          <h2>Your Login OTP</h2>
          <p>Use the following OTP to complete your login: <strong>${otp}</strong></p>
          <p>This code will expire in 10 minutes.</p>
        </div>
      `;
      await sendEmail(user.email, "Kulfiwala Login OTP", html); // You must define this

      return res.status(200).json({ message: "Logined Succesfully" });
    }
  } catch (err) {
    console.error("Login error:", err);
    return res
      .status(500)
      .json({ error: "Login failed", details: err.message });
  }
};

// ------------------------ VERIFY 2FA ------------------------
export const verify2FA = async (req, res) => {
  const { email, mobile, otp } = req.body;
  try {
    let user;
    if (mobile) {
      user = await User.findOne({ mobile });
      if (!user) return res.status(400).json({ message: "User not found" });
    }

    if (email) {
      user = await User.findOne({ email });
      if (!user) return res.status(400).json({ message: "User not found" });
    }

    const isOtpMissing = !user.twoFactorOtp || !user.twoFactorOtpExpires;
    const isOtpExpired =
      Date.now() > new Date(user.twoFactorOtpExpires).getTime();
    const isOtpInvalid = user.twoFactorOtp !== otp;

    if (isOtpMissing || isOtpExpired || isOtpInvalid) {
      if (!isOtpMissing && isOtpExpired) {
        return res.status(400).json({ message: "OTP has expired" });
      }

      if (!user.twoFactorOtp && !user.twoFactorOtpExpires) {
        // Already verified
        const accessToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
          expiresIn: "1d",
        });
        const refreshToken = jwt.sign(
          { id: user._id },
          process.env.JWT_REFRESH_SECRET,
          { expiresIn: "7d" }
        );

        user.refreshToken = refreshToken;
        await user.save();

        const { password: _, ...safeUser } = user._doc;

        res.cookie("refreshToken", refreshToken, {
          httpOnly: true,
          secure: true,
          sameSite: "Strict",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({
          message: "Already verified",
          accessToken,
          user: safeUser,
        });
      }

      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    user.twoFactorOtp = undefined;
    user.twoFactorOtpExpires = undefined;

    const accessToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    const refreshToken = jwt.sign(
      { id: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );
    user.refreshToken = refreshToken;
    await user.save();

    const { password: _, ...safeUser } = user._doc;

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      message: "2FA verification successful",
      accessToken,
      user: safeUser,
    });
  } catch (err) {
    console.error("2FA error:", err);
    res.status(500).json({ error: "2FA failed", details: err.message });
  }
};

// ------------------------ RESEND OTP ------------------------
export const resendOtp = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });
    // if (user.isVerified)
    //   return res.status(400).json({ message: "Email already verified" });
    const { code: otp, expires } = generateOtp();
    user.otp = otp;
    user.otpExpires = expires;
    user.isVerified = 0;
    await user.save();

    const html = `
      <div style="font-family: sans-serif;">
        <h2>Your New OTP Code</h2>
        <p>Use this OTP to verify your email: <strong>${otp}</strong></p>
        <p>This code will expire in 10 minutes.</p>
      </div>
    `;

    await sendEmail(user.email, "Your OTP Code - Kulfiwala", html);

    res.status(200).json({
      message: "OTP resent successfully",
      expiry: expires.toISOString(),
    });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to resend OTP", details: err.message });
  }
};

// --------------------- FORGOT PASSWORD ---------------------
export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const { code: otp, expires } = generateOtp();
    user.resetOtp = otp;
    user.resetOtpExpires = expires;
    await user.save();

    const html = `
      <h2>Reset Your Password</h2>
      <p>Use the OTP below to reset your password:</p>
      <h3>${otp}</h3>
      <p>This OTP expires in 10 minutes.</p>
    `;

    await sendEmail(email, "Reset Your Password - Kulfiwala", html);
    res.status(200).json({ message: "OTP sent to your email" });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Error sending reset OTP", details: err.message });
  }
};

// --------------------- VERIFY RESET OTP ---------------------
export const verifyResetOtp = async (req, res) => {
  const { email, otp } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const storedOtp = user.resetOtp?.toString();
    const providedOtp = otp?.toString();

    if (!storedOtp || !user.resetOtpExpires)
      return res.status(400).json({ message: "OTP not set" });
    if (Date.now() > new Date(user.resetOtpExpires).getTime())
      return res.status(400).json({ message: "OTP has expired" });
    if (storedOtp !== providedOtp)
      return res.status(400).json({ message: "Invalid OTP" });

    res
      .status(200)
      .json({ message: "OTP verified. Proceed to reset password." });
  } catch (err) {
    res
      .status(500)
      .json({ error: "OTP verification failed", details: err.message });
  }
};

// --------------------- RESET PASSWORD ---------------------
export const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const storedOtp = user.resetOtp?.toString();
    const providedOtp = otp?.toString();

    if (!storedOtp || !user.resetOtpExpires)
      return res.status(400).json({ message: "OTP not set" });
    if (Date.now() > new Date(user.resetOtpExpires).getTime())
      return res.status(400).json({ message: "OTP has expired" });
    if (storedOtp !== providedOtp)
      return res.status(400).json({ message: "Invalid OTP" });

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetOtp = undefined;
    user.resetOtpExpires = undefined;
    await user.save();

    const html = `
      <h2>Password Reset Successful</h2>
      <p>Your password for Kulfiwala has been changed successfully.</p>
      <p>If you did not do this, please contact support immediately.</p>
    `;

    await sendEmail(email, "Your Password Has Been Reset - Kulfiwala", html);
    res.status(200).json({ message: "Password reset successful" });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Password reset failed", details: err.message });
  }
};

// ------------------------ LOGOUT ------------------------
export const logout = async (req, res) => {
  const { refreshToken } = req.cookies || req.body;

  try {
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token is required" });
    }

    const user = await User.findOne({ refreshToken });
    if (!user) {
      return res
        .status(200)
        .json({ message: "Already logged out or invalid token" });
    }

    user.refreshToken = null;
    await user.save();

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    });

    return res.status(200).json({ message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err);
    return res
      .status(500)
      .json({ error: "Logout failed", details: err.message });
  }
};
