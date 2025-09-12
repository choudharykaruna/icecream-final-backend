import Address from '../models/Address.js';

// ✅ Add new address
export const addAddress = async (req, res) => {
  try {
    const { fullName, phoneNumber, pincode, city, state, addressLine, isDefault } = req.body;
    const userId = req.user._id;

    // If new address is default, unset others
    if (isDefault) {
      await Address.updateMany({ user: userId }, { isDefault: false });
    }

    const newAddress = await Address.create({
      user: userId,
      fullName,
      phoneNumber,
      pincode,
      city,
      state,
      addressLine,
      isDefault: !!isDefault
    });

    res.status(201).json({ message: 'Address added successfully', address: newAddress });
  } catch (error) {
    console.error('Add Address Error:', error);
    res.status(500).json({ message: 'Error adding address', error: error.message });
  }
};

// ✅ Get all addresses for user
export const getAddressesByUser = async (req, res) => {
  try {
    const userId = req.user._id;
    const addresses = await Address.find({ user: userId }).sort({ isDefault: -1 }).lean();
    res.status(200).json(addresses);
  } catch (error) {
    console.error('Fetch Address Error:', error);
    res.status(500).json({ message: 'Error fetching addresses', error: error.message });
  }
};

// ✅ Update address by ID
export const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // If setting as default, unset others
    if (updates.isDefault) {
      await Address.updateMany({ user: req.user._id }, { isDefault: false });
    }

    const updated = await Address.findOneAndUpdate(
      { _id: id, user: req.user._id },
      updates,
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: 'Address not found' });

    res.status(200).json({ message: 'Address updated successfully', address: updated });
  } catch (error) {
    console.error('Update Address Error:', error);
    res.status(500).json({ message: 'Error updating address', error: error.message });
  }
};

// ✅ Delete address by ID
export const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Address.findOneAndDelete({ _id: id, user: req.user._id });

    if (!deleted) return res.status(404).json({ message: 'Address not found' });

    res.status(200).json({ message: 'Address deleted successfully' });
  } catch (error) {
    console.error('Delete Address Error:', error);
    res.status(500).json({ message: 'Error deleting address', error: error.message });
  }
};

// ✅ Set an address as default
export const setDefaultAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    await Address.updateMany({ user: userId }, { isDefault: false });

    const updated = await Address.findOneAndUpdate(
      { _id: id, user: userId },
      { isDefault: true },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: 'Address not found' });

    res.status(200).json({ message: 'Default address set successfully', address: updated });
  } catch (error) {
    console.error('Set Default Address Error:', error);
    res.status(500).json({ message: 'Error setting default address', error: error.message });
  }
};
