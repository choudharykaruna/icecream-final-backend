import Razorpay from 'razorpay';
import dotenv from 'dotenv';

dotenv.config();

// 🔐 Validate environment variables
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.error('❌ Razorpay environment variables not set. Please check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your .env file.');
  process.exit(1); // stop server to avoid undefined behavior
}

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

console.log('✅ Razorpay initialized');

export default razorpay;
