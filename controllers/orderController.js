import sendEmail from "../utils/sendEmails.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Address from "../models/Address.js"; // ✅ Important missing import
import mongoose from "mongoose";

// Helper: Push delivery status to history
const updateStatusHistory = (order, status) => {
  order.statusHistory = order.statusHistory || [];
  order.statusHistory.push({ status, time: new Date() });
};

export const createOrder = async (req, res) => {
  try {
    const {
      cartItems,
      addressId,
      paymentResult,
      razorpay_order_id,
      razorpay_payment_id,
    } = req.body;

    const user = req.user;

    // ✅ Validate address
    const address = await Address.findById(addressId);
    if (!address) return res.status(404).json({ message: "Address not found" });

    // ✅ Validate cart items
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return res.status(400).json({ message: "Cart is empty or invalid" });
    }

    const totalPrice = cartItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // ✅ Create order
    const newOrder = new Order({
      user: user._id,
      vendor: cartItems[0].vendor, // assuming same vendor
      orderItems: cartItems.map((item) => ({
        product: item.id,
        qty: item.quantity,
      })),
      paymentMethod: "Razorpay",
      paymentStatus: paymentResult ? "paid" : "pending",
      isPaid: !!paymentResult,
      paidAt: paymentResult ? new Date() : null,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      paymentResult,
      billingDetails: {
        fullName: address.fullName,
        email: user.email,
        phone: address.phoneNumber,
        address: `${address.addressLine}, ${address.city}, ${address.state} - ${address.pincode}`,
      },
      deliveryStatus: "processing",
      statusIndex: 0,
      statusHistory: [{ status: "processing", time: new Date() }],
      totalPrice,
    });

    await newOrder.save();

    // ✅ Send order confirmation email (optional)
    // await sendEmail({ to: user.email, subject: 'Order Placed', html: `Your order ${newOrder.orderId} has been placed.` });

    res.status(201).json({
      message: "Order placed successfully",
      orderId: newOrder.orderId,
      status: newOrder.paymentStatus,
    });
  } catch (error) {
    console.error("Create Order Error:", error);
    res
      .status(500)
      .json({ message: "Failed to place order", error: error.message });
  }
};
// Track Order by Order ID
export const trackOrderByOrderId = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId })
      .populate(
        "assignedAgent",
        "name phone profilePic phone vehicleType liveLocation"
      ) // ✅ Pull delivery agent data
      .populate("orderItems.product", "name image price");

    if (!order) return res.status(404).json({ message: "Order not found" });

    const deliveryAgent = order.assignedAgent
      ? {
          name: order.assignedAgent.name,
          phone: order.assignedAgent.phone,
          photo: order.assignedAgent.profilePic,
          vehicleType: order.assignedAgent.vehicleType,
          vehicleType: order.assignedAgent.vehicleType,
          liveLocation: order.assignedAgent.liveLocation,
        }
      : null;

    res.json({
      orderId: order.orderId,
      currentStatus: order.deliveryStatus,
      statusIndex: order.statusIndex || 0,
      estimatedTime: order.estimatedTime,
      location: order.agentLiveLocation,
      deliveryAgent,
      items: order.orderItems,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch order tracking info",
      error: error.message,
    });
  }
};

// Get Latest Order for Logged-in User (for summary redirect)
export const getLatestOrderForUser = async (req, res) => {
  try {
    const order = await Order.findOne({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate("orderItems.product", "name description image price")
      .populate(
        "address",
        "fullName phoneNumber pincode addressLine city state"
      )
      .populate("assignedAgent", "name mobile vehicleType") // 👈 delivery partner
      .populate("vendor", "shopName shopAddress")

    if (!order) {
      return res.status(404).json({ message: "No recent orders found" });
    }

    console.log(order, "order");
    // Transform response
    const formattedOrder = {
      id: order.orderId,
      items: order.orderItems.map((item) => ({
        name: item.name || item.product?.name,
        description: item.description || item.product?.description,
        qty: item.qty,
        price: item.price,
        image: item.image || item.product?.image,
      })),
      address: order.billingDetails.address,
      totalItems: order.orderItems.length,
      amount: order.totalPrice,
      payment: order.paymentMethod,
      status: order.deliveryStatus, // Placed, Preparing, On the way, Delivered
      eta: order.estimatedTime,
      vendor: order.vendor,
      deliveryPartner: order.assignedAgent
        ? {
            name: order.assignedAgent.name,
            phone: order.assignedAgent.mobile,
            vehicle: order.assignedAgent.vehicleType,
          }
        : null,
    };

    res.json(formattedOrder);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to get latest order", error: err.message });
  }
};

// Cancel Order
export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
      user: req.user._id,
    });

    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.isCancelled)
      return res.status(400).json({ message: "Order already cancelled" });

    order.isCancelled = true;
    order.paymentStatus = "cancelled";
    order.deliveryStatus = "cancelled";

    await order.save();
    res.json({ message: "Order cancelled successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to cancel order", error: err.message });
  }
};

// Update Delivery Status (Admin/Vendor)
export const updateDeliveryStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const order = await Order.findOne({ orderId });

    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.isCancelled)
      return res
        .status(400)
        .json({ message: "Cannot update a cancelled order" });

    const allowedStatuses = [
      "processing",
      "preparing",
      "out for delivery",
      "delivered",
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid delivery status" });
    }

    order.deliveryStatus = status;
    order.statusIndex = allowedStatuses.indexOf(status);
    order.statusHistory.push({ status });

    if (status === "delivered") order.isDelivered = true;

    await order.save();
    res.json({ message: "Order status updated", deliveryStatus: status });
  } catch (err) {
    res.status(500).json({
      message: "Failed to update delivery status",
      error: err.message,
    });
  }
};

// Get all orders for logged-in user
export const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(orders);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to fetch orders", error: err.message });
  }
};

// Fetch all orders for the current user
export const getMyOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { user: req.user._id };
    if (status) query.paymentStatus = status;

    const orders = await Order.find(query)
      .populate("orderItems.product", "name image")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching orders", error: err.message });
  }
};
// Fetch total number of orders for the current user
export const getTotalOrdersCount = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { user: req.user._id };

    if (status) query.paymentStatus = status;

    const totalCount = await Order.countDocuments(query);

    res.json({ count: totalCount });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching order count", error: err.message });
  }
};

// Fetch order by ID
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email")
      .populate("orderItems.product", "name image");

    if (!order) return res.status(404).json({ message: "Order not found" });

    const userMatch = order.user._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!userMatch && !isAdmin)
      return res.status(403).json({ message: "Unauthorized" });

    res.json(order);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to fetch order", error: err.message });
  }
};

// Repeat a previous order
export const repeatOrder = async (req, res) => {
  try {
    const prevOrder = await Order.findById(req.params.orderId);
    if (!prevOrder)
      return res.status(404).json({ message: "Previous order not found" });

    if (prevOrder.user.toString() !== req.user._id.toString())
      return res
        .status(403)
        .json({ message: "Unauthorized to repeat this order" });

    const newOrder = new Order({
      user: prevOrder.user,
      vendor: prevOrder.vendor,
      orderItems: prevOrder.orderItems,
      totalPrice: prevOrder.totalPrice,
      billingDetails: prevOrder.billingDetails,
      paymentMethod: "COD",
      paymentStatus: "cod-pending",
      deliveryStatus: "processing",
      statusHistory: [{ status: "processing", time: new Date() }],
    });

    const saved = await newOrder.save();
    res
      .status(201)
      .json({ message: "Order repeated successfully", order: saved });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to repeat order", error: err.message });
  }
};

// Wallet endpoints
export const getWalletBalance = async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json({ wallet: user.wallet });
};

export const addWalletAmount = async (req, res) => {
  const { amount } = req.body;
  const user = await User.findById(req.user._id);
  user.wallet += parseFloat(amount);
  await user.save();
  res.json({ message: "Amount added", wallet: user.wallet });
};

// Admin: Get by user or status
export const getOrdersByCustomer = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.params.id }).populate(
      "orderItems.product"
    );
    res.json(orders);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching orders", error: err.message });
  }
};

export const getOrdersByStatus = async (req, res) => {
  try {
    const { id, status } = req.params;
    const orders = await Order.find({ user: id, deliveryStatus: status });
    res.json(orders);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error filtering orders", error: err.message });
  }
};
////////

// Create Order (called after Razorpay payment is verified)
// Update delivery agent's live location for an order
export const updateAgentLocation = async (req, res) => {
  const { lat, lng } = req.body;
  const { orderId } = req.params;

  try {
    // Validate lat/lng
    if (typeof lat !== "number" || typeof lng !== "number") {
      return res.status(400).json({ message: "Invalid coordinates" });
    }

    const order = await Order.findOne({ orderId });

    if (!order) return res.status(404).json({ message: "Order not found" });

    // Optional: Check if order is still active
    if (["delivered", "cancelled"].includes(order.deliveryStatus)) {
      return res.status(400).json({
        message: "Cannot update location for completed/cancelled order",
      });
    }

    // Update location
    order.agentLiveLocation = { lat, lng };
    await order.save();

    res.json({
      message: "Location updated",
      location: order.agentLiveLocation,
    });
  } catch (error) {
    console.error("Location Update Error:", error);
    res
      .status(500)
      .json({ message: "Error updating location", error: error.message });
  }
};

export const createCashOnDeliveryOrder = async (req, res) => {
  try {
    const { orderItems, totalPrice, addressId, paymentMethod } = req.body;
    const userId = req.user._id;

    // 🔹 Helper to safely convert to ObjectId
    const toObjectId = (id) => {
      if (!id) return null;
      if (mongoose.Types.ObjectId.isValid(id)) {
        return new mongoose.Types.ObjectId(id);
      }
      return id; // already an ObjectId or not convertible
    };

    // 1️⃣ Validate
    if (!orderItems?.length) {
      return res.status(400).json({ message: "No order items" });
    }
    if (!totalPrice || totalPrice <= 0) {
      return res.status(400).json({ message: "Invalid total price" });
    }
    if (!addressId) {
      return res.status(400).json({ message: "Address is required" });
    }

    // 2️⃣ Fetch address for billingDetails
    const address = await Address.findById(addressId);
    if (!address) {
      return res.status(404).json({ message: "Address not found" });
    }

    // 3️⃣ Map items → qty instead of quantity
    const sanitizedItems = orderItems.map((item) => ({
      product: toObjectId(item.product?._id || item.product),
      qty: item.quantity,
      price: item.price,
      name: item.name || "",
      description: item.description || "",
      image: item.image || "",
    }));

    // 4️⃣ Extract vendor (top-level)
    const vendor = toObjectId(orderItems[0]?.vendor?._id);
    if (!vendor) {
      return res.status(400).json({ message: "Vendor is required" });
    }

    // 5️⃣ Normalize paymentMethod
    let normalizedPaymentMethod = paymentMethod;
    if (paymentMethod === "Cash On Delivery") {
      normalizedPaymentMethod = "COD"; // 👈 match schema enum
    }

    // 6️⃣ Build billingDetails
    const billingDetails = {
      fullName: req.user.name,
      email: req.user.email,
      phone: req.user.mobile,
      address: `${address.addressLine}, ${address.city}, ${address.state} - ${address.pincode}`,
    };

    // 7️⃣ Create & save order
    const newOrder = new Order({
      user: userId,
      vendor,
      orderItems: sanitizedItems,
      totalPrice,
      paymentMethod: normalizedPaymentMethod,
      paymentStatus: "pending",
      isPaid: false,
      deliveryStatus: "processing",
      statusIndex: 0,
      statusHistory: [{ status: "processing", time: new Date() }],
      billingDetails,
      address: addressId,
    });

    await newOrder.save();

       for (const item of sanitizedItems) {
         await Product.findByIdAndUpdate(item.product, {
           $inc: { stock: -item.qty },
         });
       }

    return res.status(201).json({
      message: "Cash on Delivery order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    console.error("COD order error:", error);
    return res.status(500).json({
      message: "Failed to place order",
      error: error.message,
    });
  }
};
