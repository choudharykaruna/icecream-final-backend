import Order from "../models/Order.js";
import User from "../models/User.js";
import Agent from "../models/Agent.js";
import sendEmail from "../utils/sendEmails.js";
import bcrypt from "bcryptjs";

// ✅ PATCH /api/agent/location
export const updateAgentLocation = async (req, res) => {
  try {
    const { lat, lng } = req.body;

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      isNaN(lat) ||
      isNaN(lng)
    ) {
      return res.status(400).json({ message: "Invalid latitude or longitude" });
    }

    const agent = await User.findById(req.user._id);
    if (!agent || agent.role !== "agent") {
      return res.status(404).json({ message: "Agent not found" });
    }

    agent.liveLocation = { lat, lng };
    await agent.save();

    res.json({
      message: "Location updated successfully",
      location: agent.liveLocation,
    });
  } catch (error) {
    console.error("❌ Error updating agent location:", error);
    res
      .status(500)
      .json({ message: "Failed to update location", error: error.message });
  }
};

// ✅ GET /api/agent/orders
export const getAssignedOrders = async (req, res) => {
  try {
    const orders = await Order.find({ assignedAgent: req.user._id });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

// ✅ PUT /api/agent/orders/:orderId/status
export const updateOrderStatus = async (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body;

//  try {
    const order = await Order.findOne({
      _id: orderId,
      assignedAgent: req.user._id,
    });
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.status = status;
    order.deliveryStatus = status;

    order.statusHistory.push({ status, time: new Date() });

    if (status === "delivered") {
      const assignedAt = order.statusHistory.find(
        (s) => s.status === "out for delivery"
      )?.time;
      const deliveredAt = new Date();
      const deliveryTimeMinutes = assignedAt
        ? Math.round((deliveredAt - assignedAt) / 60000)
        : 0;
      order.deliveryTimeMinutes = deliveryTimeMinutes;
    }

    await order.save();
    res.json({ message: "Order status updated successfully" });
  // } catch (err) {
  //   console.error(err);
  //   res.status(500).json({ message: "Failed to update order status" });
  // }
};

// ✅ GET /api/agent/all
export const getAllAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: "agent" });

    // ✅ Always return 200 even if empty
    return res.status(200).json(agents);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to fetch agents", error: error.message });
  }
};

// ✅ GET /api/agent/profile
export const getAgentProfile = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.user._id,
      role: "agent",
    }).select("-password");
    if (!user) return res.status(404).json({ message: "Agent not found" });

    res.json(user);
  } catch {
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

// ✅ PUT /api/agent/profile
export const updateAgentProfile = async (req, res) => {
  const { name, phone, vehicle, status } = req.body;

  try {
    // Find existing user by phone and vehicle number
    const agentUser = await User.findOne({
      mobile: phone,
      vehicleNo: vehicle,
    });

    // Prepare profilePic path if file was uploaded
    let profilePic = agentUser?.profilePic; // fallback to existing if not uploading new
    if (req.file) {
      profilePic = `/uploads/${req.file.filename}`;
    }

    let user;

    if (agentUser) {
      // Update existing agent
      user = agentUser;
      user.name = name?.trim() || user.name;
      user.mobile = phone?.trim() || user.mobile;
      user.isAvailable = status === "Available";
      user.vehicleNo = vehicle?.trim() || user.vehicleNo;
      user.profilePic = profilePic;
      user.role = "agent";
      await user.save();
    } else {
      // Create new agent
      user = new User({
        name: name?.trim() || "",
        mobile: phone?.trim() || "",
        isAvailable: status === "Available",
        vehicleNo: vehicle?.trim() || "",
        profilePic,
        role: "agent",
      });
      await user.save();
    }

    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    console.error("❌ Error updating agent profile:", err);
    res.status(500).json({
      message: "Failed to update profile",
      error: err.message,
    });
  }
};


// ✅ PATCH /api/agent/availability
export const toggleAvailability = async (req, res) => {
  try {
    const agent = await User.findById(req.user._id);
    if (!agent || agent.role !== "agent") {
      return res.status(404).json({ message: "Agent not found" });
    }

    agent.isAvailable = !agent.isAvailable;

    const { lat, lng } = req.body;
    if (
      typeof lat === "number" &&
      typeof lng === "number" &&
      !isNaN(lat) &&
      !isNaN(lng)
    ) {
      agent.liveLocation = { lat, lng };
    }

    await agent.save();

    res.json({
      message: `Availability updated to ${agent.isAvailable ? "Available" : "Unavailable"}`,
      isAvailable: agent.isAvailable,
      location: agent.liveLocation,
    });
  } catch (error) {
    console.error("Availability Toggle Error:", error);
    res
      .status(500)
      .json({ message: "Error updating availability", error: error.message });
  }
};

// ✅ GET /api/agent/history
export const getAgentHistory = async (req, res) => {
  try {
    const orders = await Order.find({
      assignedAgent: req.user._id,
      status: "delivered",
    });

    const baseRate = 20;
    const incentiveBonus = 80;
    const distanceRate = 5;
    const baseDistance = 3;
    const latePenalty = 20;
    const lateTimeLimit = 45;

    let baseEarnings = orders.length * baseRate;
    let distanceBonus = 0;
    let lateDeliveries = 0;

    for (const order of orders) {
      const distance = order.distanceKm || 0;
      const time = order.deliveryTimeMinutes || 0;

      if (distance > baseDistance) {
        distanceBonus += (distance - baseDistance) * distanceRate;
      }

      if (time > lateTimeLimit) {
        lateDeliveries++;
      }
    }

    const penalty = lateDeliveries * latePenalty;
    const incentive = orders.length >= 10 ? incentiveBonus : 0;
    const totalEarnings = baseEarnings + distanceBonus + incentive - penalty;

    res.json({
      total: orders.length,
      baseEarnings,
      distanceBonus,
      incentive,
      penalty,
      totalEarnings,
    });
  } catch (err) {
    console.error("Failed to fetch agent history:", err);
    res.status(500).json({ message: "Failed to fetch history" });
  }
};

// ✅ GET /api/agent/new-alerts
export const getNewAlerts = async (req, res) => {
  try {
    const newOrder = await Order.exists({
      assignedAgent: req.user._id,
      deliveryStatus: { $in: ["processing", "preparing"] },
    });
    res.json({ newOrder: !!newOrder });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to check alerts" });
  }
};

// ✅ GET /api/agent/delivery-history
export const getDeliveryHistory = async (req, res) => {
  try {
    const deliveredOrders = await Order.find({
      assignedAgent: req.user._id,
      status: "delivered",
    });

    const baseRate = 20;
    const distanceBonusRate = 5;
    const incentiveThreshold = 10;
    const dailyIncentive = 80;
    const latePenalty = 20;

    let totalEarnings = 0;

    console.log(`\n🧾 Delivered Orders for Agent: ${req.user._id}`);
    console.log("--------------------------------------------------");

    deliveredOrders.forEach((order, i) => {
      let earning = baseRate;
      const extraDistance = order.distanceKm > 3 ? order.distanceKm - 3 : 0;
      const distanceBonus = extraDistance * distanceBonusRate;
      const penalty = order.deliveryTimeMinutes > 45 ? latePenalty : 0;

      if (extraDistance > 0) earning += distanceBonus;
      if (penalty > 0) earning -= penalty;

      totalEarnings += earning;

      console.log(
        `Order #${i + 1} (${order.orderId}):\n      ➤ Distance: ${order.distanceKm} km\n      ➤ Time Taken: ${order.deliveryTimeMinutes} mins\n      ➤ Base: ₹${baseRate}, Bonus: ₹${distanceBonus}, Penalty: ₹${penalty}\n      ➤ Earnings for this order: ₹${earning}\n`
      );
    });

    if (deliveredOrders.length >= incentiveThreshold) {
      totalEarnings += dailyIncentive;
      console.log(
        `✅ Incentive applied: ₹${dailyIncentive} for completing ${deliveredOrders.length} deliveries`
      );
    }

    console.log("--------------------------------------------------");
    console.log(`🧮 Total Deliveries: ${deliveredOrders.length}`);
    console.log(`💰 Total Earnings: ₹${totalEarnings}\n`);

    res.status(200).json({
      total: deliveredOrders.length,
      earnings: totalEarnings,
    });
  } catch (error) {
    console.error("❌ Error fetching delivery history:", error);
    res.status(500).json({ message: "Failed to fetch delivery history" });
  }
};

// ✅ POST /api/agent/assign/:orderId
export const assignAgentToOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { agentId } = req.body;

    const agent = await User.findById(agentId);
    if (!agent || agent.role !== "agent") {
      return res
        .status(400)
        .json({ message: "Invalid or non-agent user selected" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // ✅ Assign agent
    order.assignedAgent = agent._id;
    order.deliveryAgent = {
      name: agent.name,
      phone: agent.phone || "",
      photo: agent.photo || "",
    };

    const now = new Date();
    const lastStatus = order.statusHistory?.[order.statusHistory.length - 1];

    if (lastStatus?.time) {
      const diffMins = Math.max(
        Math.round((now - new Date(lastStatus.time)) / 60000),
        1
      );
      order.estimatedTime = new Date(Date.now() + diffMins * 60000);
      console.log(
        `🕐 Estimated time set based on last status: +${diffMins} mins`
      );
    } else {
      order.estimatedTime = new Date(Date.now() + 30 * 60000); // fallback
      console.log("🕐 Estimated time set to default: +30 mins");
    }

    // ✅ Update order status
    order.statusHistory.push({ status: "out for delivery", time: now });
    order.deliveryStatus = "out for delivery";
    order.deliveryTimeMinutes = 0;
    order.distanceKm = 0;

    await order.save();

    const savedOrder = await Order.findById(orderId).lean();

    res.json({
      message: "Delivery agent assigned successfully",
      order: {
        orderId: order.orderId,
        customer: order.billingDetails.fullName,
        agent: order.deliveryAgent.name,
        status: order.deliveryStatus,
        estimatedTime: order.estimatedTime,
        statusHistory: order.statusHistory,
        totalPrice: order.totalPrice,
        assignedAgent: order.assignedAgent,
        deliveryAgent: order.deliveryAgent,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to assign delivery agent",
      error: error.message,
    });
  }
};

//.......................agent sigup.................
export const agentSignup = async (req, res) => {
  try {
    let { name, email, mobile, password } = req.body;
    email = email.toLowerCase();

    // Check if email exists
    const existingUser = await User.findOne({ email, role: "agent" });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Agent with this email already exists" });
    }

    // Check if mobile exists
    const existingMobile = await User.findOne({ mobile, role: "agent" });
    if (existingMobile) {
      return res
        .status(400)
        .json({ message: "Mobile number already registered for an agent" });
    }

    // Validate password strength
    const strongPassword = /^(?=.*[A-Z])(?=.*\d).{6,}$/;
    if (!strongPassword.test(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 6 characters, include a number and an uppercase letter.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate OTP
    const { code: otp, expires: otpExpires } = generateOtp();

    // Save agent with OTP
    const user = new User({
      name,
      email,
      mobile,
      role: "agent",
      password: hashedPassword,
      otp,
      otpExpires,
      shopName: "",
      shopAddress: "",
      isVerified: false,
    });

    await user.save();

    // Send OTP email
    const html = `
      <div style="font-family: sans-serif;">
        <h2>Agent Email Verification</h2>
        <p>Your OTP code is: <strong>${otp}</strong></p>
        <p>This OTP will expire in 10 minutes.</p>
      </div>
    `;
    await sendEmail(email, "Verify Your Email - Kulfiwala Agent", html);

    res.status(201).json({
      message: "OTP sent to agent email. Please verify.",
      otpExpiry: otpExpires,
    });
  } catch (err) {
    console.error("Agent signup error:", err);
    res
      .status(500)
      .json({ error: "Agent signup failed", details: err.message });
  }
};

const generateOtp = () => ({
  code: Math.floor(100000 + Math.random() * 900000).toString(),
  expires: new Date(Date.now() + 5 * 60 * 1000), // 5 minute
});
