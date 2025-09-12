import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../models/Order.js";
import Address from "../models/Address.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import sendEmail, { sendInvoiceEmail } from "../utils/sendEmails.js";

// const razorpay = new Razorpay({
//   key_id: process.env.RAZORPAY_KEY_ID,
//   key_secret: process.env.RAZORPAY_SECRET,
// });

const razorpay = new Razorpay({
  key_id: "rzp_test_R6mSvpGTV9Sj6P",
  key_secret: "j2875G5AqWTt7OVfHWfklNTC",
});

// ✅ Create Razorpay order
export const createOrder = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid amount" });
    }

    const options = {
      amount: amount * 100,
      currency: "INR",
      receipt: `rcptid_${Date.now()}`,
    };
    const order = await razorpay.orders.create(options);
    console.log(order, "ffff");
    return res.status(200).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error) {
    return res.status(500).json({ error: "Failed to create Razorpay order" });
  }
};

// ✅ Verify payment and create order
export const verifyPayment = async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    cartItems,
    billingDetails,
    addressId,
  } = req.body;

  // Step 1: Verify Razorpay signature
  const hmac = crypto.createHmac("sha256", "j2875G5AqWTt7OVfHWfklNTC");
  hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
  const generatedSignature = hmac.digest("hex");

  if (generatedSignature !== razorpay_signature) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid signature" });
  }

  try {
    // Step 2: Fetch and validate address
    const user = await User.findById(req.user._id);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    const address = await Address.findById(addressId);
    if (!address)
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });

    // Step 3: Validate products and prepare order items
    const orderItems = [];
    let total = 0;
    let vendorId = null;

for (const item of cartItems) {
  const product = await Product.findById(item.productId);
  if (!product)
    return res
      .status(400)
      .json({ message: `Product not found: ${item.productId}` });

  if (product.stock < item.quantity) {
    return res
      .status(400)
      .json({ message: `Insufficient stock for ${product.name}` });
  }

  if (!vendorId) vendorId = product.vendor;

  total += product.price * item.quantity;

  orderItems.push({
    product: product._id,
    qty: item.quantity,
    price: product.price,
  });
}


    console.log(user);
    // Step 4: Create Order
    const newOrder = new Order({
      user: req.user._id,
      vendor: vendorId,
      orderItems,
      paymentMethod: "Razorpay",
      paymentStatus: "paid",
      isPaid: true,
      paidAt: new Date(),
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      billingDetails: {
        fullName: user.name, // from User entity
        email: user.email, // from User entity
        phone: user.mobile, // from User entity
        address: `${address.fullName}, ${address.addressLine}, ${address.city}, ${address.state}, ${address.pincode}`,
      },
      totalPrice: total,
    });

    const orderPlaced = await newOrder.save();
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.qty },
      });
    }

    // Step 5: Deduct product stock
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -parseInt(item.qty) },
      });
    }

    // Step 6: Send invoice email
    await sendInvoiceEmail(user.email, {
      orderId: newOrder.orderId,
      items: orderItems.map((i) => ({
        name:
          cartItems.find((c) => c.productId === i.product.toString())?.name ||
          "Item",
        qty: i.qty,
        price: i.price,
      })),
    });

    // Step 7: Respond success
    res.json({ success: true, orderId: newOrder.orderId });
  } catch (error) {
    console.error("Payment verification failed:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};
// ✅ Create COD Order
export const createCODOrder = async (req, res) => {
  try {
    const { cartItems, addressId, totalAmount } = req.body;
    const userId = req.user._id;

    // Step 1: Validate address
    const address = await Address.findById(addressId);
    if (!address) return res.status(404).json({ message: "Address not found" });

    // Step 2: Validate products and prepare order items
    const orderItems = [];
    let vendorId = null;

    for (const item of cartItems) {
      const product = await Product.findById(item.productId);
      if (!product)
        return res
          .status(400)
          .json({ message: `Product not found: ${item.productId}` });
      if (product.stock < item.quantity) {
        return res
          .status(400)
          .json({ message: `Insufficient stock for ${product.name}` });
      }

      if (!vendorId) vendorId = product.vendor;

      orderItems.push({
        product: product._id,
        qty: item.quantity,
        price: item.price,
      });
    }

    // Step 3: Create the COD order
    const newOrder = new Order({
      user: userId,
      vendor: vendorId,
      orderItems,
      paymentMethod: "COD",
      paymentStatus: "pending",
      isPaid: false,
      billingDetails: {
        fullName: address.fullName,
        phone: address.phoneNumber,
        email: req.user.email,
        address: `${address.addressLine}, ${address.city}, ${address.state} - ${address.pincode}`,
      },
      totalPrice: totalAmount,
    });

    await newOrder.save();

    // Step 4: Deduct stock
for (const item of orderItems) {
  await Product.findByIdAndUpdate(item.product, {
    $inc: { stock: -item.qty },
  });
}


    // Step 5: Return orderId
    res.status(201).json({ orderId: newOrder.orderId });
  } catch (error) {
    console.error("COD Order Error:", error);
    res
      .status(500)
      .json({ message: "Failed to place COD order", error: error.message });
  }
};
