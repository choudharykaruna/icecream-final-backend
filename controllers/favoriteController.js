import FavoriteProduct from '../models/FavoriteProduct.js';
import Product from '../models/Product.js';

// ✅ Add a product to user's favorites
export const addFavorite = async (req, res) => {
    try {
        const userId = req.user._id;
        const productId = req.params.id;

        const existingFavorite = await FavoriteProduct.findOne({ user: userId, product: productId });

        if (existingFavorite) {
            // Remove from favorites
            await FavoriteProduct.findByIdAndDelete(existingFavorite._id);
            return res.json({ message: 'Removed from favorites' });
        }

        // Add to favorites
        const newFavorite = await FavoriteProduct.create({ user: userId, product: productId });
        res.status(201).json({ message: 'Added to favorites', data: newFavorite });

    } catch (err) {
        res.status(500).json({ message: 'Failed to toggle favorite', error: err.message });
    }
};


// ✅ Get user's favorite products
export const getFavorites = async (req, res) => {
    try {
        const userId = req.user._id;

        const favorites = await FavoriteProduct.find({ user: userId }).populate('product');
        res.json(favorites.map(fav => fav.product));
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch favorites', error: err.message });
    }
};
// ✅ Get user's favorite products
export const getFavoritesCount = async (req, res) => {
  try {
    const userId = req.user._id;

    const count = await FavoriteProduct.countDocuments({ user: userId });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch favorites count', error: err.message });
  }
};
