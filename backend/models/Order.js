const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      default: "AAPL",
      index: true,
    },
    orderId: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["BUY", "SELL"],
      required: true,
    },
    price: {
      type: Number,
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["OPEN", "MATCHED", "CANCELLED"],
      required: true,
      default: "OPEN",
    },
    timestamp: {
      type: Number,
      required: true,
      index: true,
    },
  },
  {
    versionKey: false,
  },
);

orderSchema.index({ symbol: 1, status: 1, timestamp: -1 });

module.exports = mongoose.model("Order", orderSchema);
