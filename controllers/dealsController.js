import path from 'path';
import Deal from '../models/Deal.js';

export const getDeals = async (req, res) => {
  try {
    const deals = await Deal.find().sort({ createdAt: -1 });
    res.json(deals);
  } catch (error) {
    console.error("❌ Failed to fetch deals:", error);
    res.status(500).json({ message: "Failed to load deals", error: error.message });
  }
};


// Create deal with file upload
export const createDeal = async (req, res) => {
  try {
    const { title, text, isActive } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : "";

    const newDeal = new Deal({ title, text, image, isActive });
    await newDeal.save();

    res.status(201).json({ message: "Deal created successfully", deal: newDeal });
  } catch (error) {
    console.error("❌ Failed to create deal:", error);
    res.status(500).json({ message: "Failed to create deal", error: error.message });
  }
};

// Edit deal with file update
export const editDeal = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, text, isActive } = req.body;
    let updateData = { title, text, isActive };

    if (req.file) {
      updateData.image = `/uploads/${req.file.filename}`;
    }

    const updatedDeal = await Deal.findByIdAndUpdate(id, updateData, { new: true });

    if (!updatedDeal) {
      return res.status(404).json({ message: "Deal not found" });
    }

    res.json({ message: "Deal updated successfully", deal: updatedDeal });
  } catch (error) {
    console.error("❌ Failed to update deal:", error);
    res.status(500).json({ message: "Failed to update deal", error: error.message });
  }
};


// Delete a deal by ID
export const deleteDeal = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Deal.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Deal not found" });
    }

    res.json({ message: "Deal deleted successfully" });
  } catch (error) {
    console.error("❌ Failed to delete deal:", error);
    res.status(500).json({ message: "Failed to delete deal", error: error.message });
  }
};


