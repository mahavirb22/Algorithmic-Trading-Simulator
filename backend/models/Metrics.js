const mongoose = require("mongoose");

const metricsSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      default: "AAPL",
      index: true,
    },
    operation: {
      type: String,
      enum: ["INSERT", "MATCH"],
      required: true,
    },
    timeTaken: {
      type: Number,
      required: true,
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

metricsSchema.index({ symbol: 1, operation: 1, timestamp: -1 });

module.exports = mongoose.model("Metrics", metricsSchema);
