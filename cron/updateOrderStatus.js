import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Order from '../models/Order.js';

dotenv.config();
await mongoose.connect(process.env.MONGO_URI);

const statuses = ['Confirmed', 'Preparing', 'Out', 'Delivered'];

const updateOrders = async () => {
  const activeOrders = await Order.find({ status: { $ne: 'Delivered' } });

  for (let order of activeOrders) {
    const currentIndex = statuses.indexOf(order.status);
    if (currentIndex < statuses.length - 1) {
      order.status = statuses[currentIndex + 1];

      // Simulate delivery agent moving on map
      if (order.deliveryAgent?.location) {
        order.deliveryAgent.location.lat += Math.random() * 0.0002;
        order.deliveryAgent.location.lng += Math.random() * 0.0002;
      }

      await order.save();
      console.log(`Order ${order.orderId} updated to ${order.status}`);
    }
  }

  mongoose.disconnect();
};

updateOrders();
