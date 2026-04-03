const mongoose = require("mongoose");

const tradeSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      default: "AAPL",
      index: true,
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
    type: {
      type: String,
      enum: ["BUY", "SELL"],
      required: true,
    },
    timestamp: {
      type: Number,
      required: true,
      index: true,
    },
    buyerOrderId: {
      type: Number,
      required: true,
    },
    sellerOrderId: {
      type: Number,
      required: true,
    },
  },
  {
    versionKey: false,
  },
);

tradeSchema.index({ symbol: 1, timestamp: -1 });
tradeSchema.index({ symbol: 1, price: 1 });

module.exports = mongoose.model("Trade", tradeSchema);
