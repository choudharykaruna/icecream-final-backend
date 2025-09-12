import mongoose from "mongoose";

const agentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true, // One-to-one relationship
  },
  vehicleNo: {
    type: String,
    default: "",
  },
  isAvailable: {
    type: String,
    default: "",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Agent = mongoose.model("Agent", agentSchema);
export default Agent;
