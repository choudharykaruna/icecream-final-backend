import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  address: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Address',
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  orderItems: [
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
      },
      name: { type: String },        
      description: { type: String },
      image: { type: String },
      qty: { type: Number, required: true },
      price: { type: Number, required: true }
    }
  ],

  paymentMethod: {
    type: String,
    enum: ['PayPal', 'COD', 'Credit/Debit Card', 'UPI', 'Razorpay'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'cancelled', 'cod-pending'],
    default: 'pending'
  },
  isPaid: { type: Boolean, default: false },
  paidAt: Date,

  razorpayOrderId: String,
  razorpayPaymentId: String,
  paymentResult: {
    id: String,
    status: String,
    update_time: String,
    email_address: String
  },

  isDelivered: { type: Boolean, default: false },
  isCancelled: { type: Boolean, default: false },
  deliveryStatus: {
    type: String,
    enum: ['processing', 'preparing', 'out for delivery', 'delivered', 'cancelled'],
    default: 'processing'
  },
  estimatedTime: { type: String, default: '30 mins' },
  statusIndex: { type: Number, default: 0 },
  statusHistory: [
    {
      status: String,
      time: { type: Date, default: Date.now }
    }
  ],

  assignedAgent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  distanceKm: { type: Number, default: 0 },
  deliveryTimeMinutes: { type: Number, default: 0 },

  billingDetails: {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true }
  },

  orderId: {
    type: String,
    required: true,
    unique: true
  },

  totalPrice: {
    type: Number,
    required: true
  }
}, {
  timestamps: true
});

// ✅ Auto-generate orderId like KULFI-10001
orderSchema.pre('validate', async function (next) {
  if (!this.orderId) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderId = `KULFI-${10000 + count + 1}`;
  }
  next();
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
