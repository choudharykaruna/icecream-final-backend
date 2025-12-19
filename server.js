import dotenv from 'dotenv';
dotenv.config(); // Load environment variables early

import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';

const app = express();
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is healthy 🚀",
  });
});

// ----------------- Security Headers -----------------
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "frame-ancestors": ["'self'", "https://kulfiwala.in","https://icecreamfinal.onrender.com"]
    }
  },
  frameguard: false,
  xssFilter: false
}));
app.disable('x-powered-by');

// ----------------- CORS -----------------
const allowedOrigins = [
  'http://localhost',
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  'http://localhost:3000',
  'https://kulfiwala.in',
  'https://www.kulfiwala.in',
  'https://icecreamfinal.onrender.com'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn('❌ Blocked by CORS:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));


// ----------------- Middleware -----------------
app.use(morgan('dev'));
app.use(cookieParser());
app.use('/api/payment/webhook', express.raw({ type: 'application/json' })); // Razorpay webhook
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ----------------- Static Assets -----------------
app.use('/api/uploads', express.static('uploads', {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
}));
app.use('/api/uploads/products', express.static('uploads', {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
}));

app.use(express.static('public', {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    // Optional: enable CORS for static files if needed
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
}));


// ----------------- Health Check -----------------
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// ----------------- Routes -----------------
import authRoutes from './routes/auth.js';
import vendorRoutes from './routes/vendorRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import dealsRoutes from './routes/dealsRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import productRoutes from './routes/productRoutes.js';
import addressRoutes from './routes/addressRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import contactUsRoutes from './routes/contactUsRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import router from './routes/agentRoutes.js';
import cartRouter from './routes/cartRoutes.js';

app.use('/api/auth', authRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/contact-us', contactUsRoutes);
app.use('/api/customer/address', addressRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/coupon', couponRoutes);
app.use('/api/deals', dealsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use("/api/agent", router);
app.use("/api/cart", cartRouter);


// ----------------- 404 & Error Handlers -----------------
app.use((req, res) => {
  console.warn(`⚠️ 404 Not Found: ${req.originalUrl}`);
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error('❌ Server error:', err.stack || err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// ----------------- DB Connect & Start Server -----------------
const PORT = process.env.PORT || 5000;
mongoose.set('strictQuery', true);

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
  });

// ----------------- Graceful Shutdown -----------------
process.on('SIGINT', async () => {
  console.log('🛑 Gracefully shutting down...');
  await mongoose.disconnect();
  process.exit(0);
});
