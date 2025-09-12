import mongoose from 'mongoose';

const favoriteProductSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Prevent duplicate favorites (one product per user)
favoriteProductSchema.index({ user: 1, product: 1 }, { unique: true });

const FavoriteProduct = mongoose.model('FavoriteProduct', favoriteProductSchema);
export default FavoriteProduct;
