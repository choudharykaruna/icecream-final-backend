import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

export const getVendorStats = async (req, res) => {
  try {
    const vendorId = req.user.id;

    const [products, orders] = await Promise.all([
      Product.find({ vendor: vendorId }),
      Order.find({ vendor: vendorId })
    ]);

    const totalEarnings = orders.reduce((acc, o) => acc + o.totalPrice, 0);

    res.json({
      totalEarnings,
      totalProducts: products.length,
      totalOrders: orders.length
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
  }
};

export const getTopSellingProducts = async (req, res) => {
  try {
    const vendorId = req.user.id;

    const topProducts = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      // Uncomment if using array of products in orders
      // { $unwind: '$items' },
      // { $group: { _id: '$items.productId', quantitySold: { $sum: '$items.quantity' } } },
      // If using single product/order
      { $group: { _id: '$productName', quantitySold: { $sum: '$quantity' } } },
      { $sort: { quantitySold: -1 } },
      { $limit: 5 }
    ]);

    res.json(topProducts.map(p => ({
      productName: p._id,
      quantitySold: p.quantitySold
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
  }
};

// GET /api/vendor/profile
export const getVendorProfile = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id).select('-password -refreshToken');

    if (!vendor || vendor.role !== 'vendor') {
      return res.status(404).json({ message: 'Vendor not found or access denied.' });
    }

    res.status(200).json({
      name: vendor.name,
      email: vendor.email,
      profilePic: vendor.profilePic || '',
      shopName: vendor.shopName || '',
      shopAddress: vendor.shopAddress || '',
      isVerified: vendor.isVerified,
      createdAt: vendor.createdAt,
      updatedAt: vendor.updatedAt
    });
  } catch (err) {
    console.error('Error fetching vendor profile:', err);
    res.status(500).json({ message: 'Failed to fetch vendor profile', error: err.message });
  }
};

export const updateVendorProfile = async (req, res) => {
  try {
    const { name, password, profilePic, shopName, shopAddress } = req.body;
    const update = {};

    if (name && typeof name === 'string') update.name = name;
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }
      const hashed = await bcrypt.hash(password, 10);
      update.password = hashed;
    }
    if (profilePic) update.profilePic = profilePic;
    update.shopAddress = shopAddress;
    update.shopName = shopName;

    const vendor = await User.findByIdAndUpdate(req.user.id, update, { new: true }).select('-password');
    res.json(vendor);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
  }
};

export const getVendorOrders = async (req, res) => {
  try {
    const vendorId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const filter = req.query.filter;

    const query = { vendor: vendorId };

    // Optional filter handling
    if (filter === 'today') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      query.createdAt = { $gte: start, $lte: end };
    }

    if (filter === '7days') {
      const start = new Date();
      start.setDate(start.getDate() - 7);
      query.createdAt = { $gte: start };
    }

    const total = await Order.countDocuments(query);

    const orders = await Order.find(query)
      .populate({
        path: 'orderItems.product',
        select: 'name imageUrl price category description'
      })
      .populate({
        path: 'user',
        select: 'name email'
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      orders,
      totalPages: Math.ceil(total / limit)
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { status } = req.body;

    if (!status) return res.status(400).json({ error: 'Status is required' });

    const order = await Order.findOneAndUpdate(
      { _id: orderId, vendor: req.user.id },
      { status },
      { new: true }
    );

    if (!order) return res.status(404).json({ error: 'Order not found or unauthorized' });

    res.json({ message: 'Status updated', order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
  }
};

export const deactivateVendor = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { isActive: false });
    res.json({ message: 'Account deactivated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
  }
};

export const bulkUpdateOrderStatuses = async (req, res) => {
  try {
    const updates = req.body.updates; // [{ id, status }]
    if (!Array.isArray(updates)) {
      return res.status(400).json({ error: 'Invalid payload format' });
    }

    const bulkOps = updates.map(u => ({
      updateOne: {
        filter: { _id: u.id, vendor: req.user.id },
        update: { status: u.status }
      }
    }));

    await Order.bulkWrite(bulkOps);
    res.json({ message: 'Bulk status update successful' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
  }
};
export const getVendorAnalytics = async (req, res) => {
  try {
    const vendorId = req.user._id;

    const monthlyEarnings = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      {
        $group: {
          _id: { $month: "$createdAt" },
          total: { $sum: "$totalPrice" },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id": 1 } }
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const ordersPerMonth = monthNames.map((m, i) => {
      const found = monthlyEarnings.find(entry => entry._id === i + 1);
      return {
        month: m,
        total: found?.total || 0
      };
    });

    const ordersCountPerMonth = monthNames.map((m, i) => {
      const found = monthlyEarnings.find(entry => entry._id === i + 1);
      return {
        month: m,
        count: found?.count || 0
      };
    });

    res.json({ ordersPerMonth, ordersCountPerMonth });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Analytics fetch failed" });
  }
};

