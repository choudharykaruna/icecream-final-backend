import Coupon from '../models/couponModel.js';

export const applyCoupon = async (req, res) => {
  const { code } = req.body;
  const coupon = await Coupon.findOne({ code });

  if (!coupon || coupon.expiry < new Date()) {
    return res.status(400).json({ success: false });
  }

  res.json({ success: true, discount: coupon.discount });
};
