import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  // Add more fields as needed (email, address, etc.)
});

export default mongoose.model('Vendor', vendorSchema);
