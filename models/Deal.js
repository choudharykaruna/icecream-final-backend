import mongoose from 'mongoose';

// ------------------- Deal Schema -------------------
const dealSchema = new mongoose.Schema({
  image: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  text: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  validTill: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  collection: 'deals'
});

const Deal = mongoose.model('Deal', dealSchema);
export default Deal;
