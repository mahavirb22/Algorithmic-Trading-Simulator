const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const { spawn } = require("child_process");
const path = require("path");
const readline = require("readline");
const connectDB = require("./config/db");
const Trade = require("./models/Trade");
const OrderLog = require("./models/Order");
const Metrics = require("./models/Metrics");
const dotenv = require("dotenv");
const PORT = process.env.PORT || 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

connectDB();

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: FRONTEND_ORIGIN,
    methods: ["GET", "POST"],
  },
});

const symbols = ["AAPL", "TSLA", "MSFT"];
const latestState = new Map();
const candles = new Map();
let nextOrderId = 1;
let botRunning = true;
let latencySimulationMs = 0;
let resetEpoch = 0;
let resetInProgress = false;

const engineExecutable =
  process.platform === "win32"
    ? path.join(__dirname, "..", "cpp", "engine.exe")
    : path.join(__dirname, "..", "cpp", "engine");

let engine = null;
let rl = null;
const pending = [];

function handleEngineLine(line) {
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch (error) {
    console.error("Invalid JSON from engine:", line);
    const resolver = pending.shift();
    if (resolver) resolver.reject(error);
    return;
  }

  const resolver = pending.shift();
  if (resolver) {
    resolver.resolve(parsed);
  }

  if (
    parsed.event === "orderProcessed" ||
    parsed.event === "snapshot" ||
    parsed.event === "orderDeleted"
  ) {
    latestState.set(parsed.symbol, parsed);
    if (Array.isArray(parsed.trades) && parsed.trades.length > 0) {
      updateCandles(parsed.symbol, parsed.trades);
    }
  }
}

function attachEngineProcess(processRef) {
  processRef.stderr.on("data", (data) => {
    const text = data.toString().trim();
    if (text) {
      console.error("[ENGINE STDERR]", text);
    }
  });

  processRef.on("exit", (code) => {
    console.error(`C++ engine exited with code ${code}`);
  });

  rl = readline.createInterface({ input: processRef.stdout });
  rl.on("line", handleEngineLine);
}

function startEngine() {
  engine = spawn(engineExecutable, [], {
    cwd: path.join(__dirname, ".."),
    stdio: ["pipe", "pipe", "pipe"],
  });
  attachEngineProcess(engine);
}

async function restartEngine() {
  if (rl) {
    rl.removeAllListeners();
    rl.close();
    rl = null;
  }

  while (pending.length > 0) {
    const request = pending.shift();
    if (request && request.reject) {
      request.reject(new Error("Engine restarted"));
    }
  }

  if (engine && !engine.killed) {
    await new Promise((resolve) => {
      engine.once("exit", () => resolve());
      engine.kill();
    });
  }

  startEngine();
}

startEngine();

function sendEngineCommand(command) {
  return new Promise((resolve, reject) => {
    if (!engine || !engine.stdin || engine.killed) {
      reject(new Error("Engine is not ready"));
      return;
    }

    pending.push({ resolve, reject });
    const writer = () => engine.stdin.write(`${command}\n`);

    if (latencySimulationMs > 0) {
      setTimeout(writer, latencySimulationMs);
    } else {
      writer();
    }
  });
}

async function resetAllState() {
  if (resetInProgress) {
    return;
  }

  resetInProgress = true;
  resetEpoch += 1;
  botRunning = false;
  latencySimulationMs = 0;

  latestState.clear();
  candles.clear();
  nextOrderId = 1;

  try {
    await Promise.all([
      Trade.deleteMany({}),
      OrderLog.deleteMany({}),
      Metrics.deleteMany({}),
    ]);

    await restartEngine();

    for (const symbol of symbols) {
      await requestSnapshot(symbol);
    }
  } finally {
    resetInProgress = false;
  }
}

function updateCandles(symbol, trades) {
  const now = Date.now();
  const bucketSizeMs = 5000;
  const currentBucket = Math.floor(now / bucketSizeMs) * bucketSizeMs;
  if (!candles.has(symbol)) {
    candles.set(symbol, []);
  }

  const symbolCandles = candles.get(symbol);
  for (const trade of trades) {
    const price = trade.price;
    let candle = symbolCandles.find((c) => c.time === currentBucket);
    if (!candle) {
      const prevClose =
        symbolCandles.length > 0
          ? symbolCandles[symbolCandles.length - 1].close
          : price;
      candle = {
        time: currentBucket,
        open: prevClose,
        high: price,
        low: price,
        close: price,
        volume: trade.quantity,
      };
      symbolCandles.push(candle);
      if (symbolCandles.length > 80) {
        symbolCandles.shift();
      }
    } else {
      candle.high = Math.max(candle.high, price);
      candle.low = Math.min(candle.low, price);
      candle.close = price;
      candle.volume += trade.quantity;
    }
  }
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomPrice(base) {
  const drift = (Math.random() - 0.5) * 3;
  return Math.max(1, Number((base + drift).toFixed(2)));
}

function emitEngineState(state) {
  io.emit("orderBookUpdate", {
    symbol: state.symbol,
    orderBook: state.orderBook,
  });

  io.emit("treeUpdate", {
    symbol: state.symbol,
    tree: state.tree,
  });

  io.emit("performanceUpdate", {
    symbol: state.symbol,
    performance: state.performance,
  });

  if (Array.isArray(state.trades)) {
    for (const trade of state.trades) {
      io.emit("tradeExecuted", trade);
    }
  }

  io.emit("candlesUpdate", {
    symbol: state.symbol,
    candles: candles.get(state.symbol) || [],
  });
}

function queueDbTask(taskName, task, epoch = resetEpoch) {
  setImmediate(async () => {
    if (epoch !== resetEpoch) {
      return;
    }

    try {
      await task();
    } catch (error) {
      console.error(`[DB:${taskName}]`, error.message);
    }
  });
}

function persistOpenOrder(order) {
  queueDbTask("order-open", async () => {
    await OrderLog.updateOne(
      { orderId: order.id },
      {
        $set: {
          symbol: order.symbol,
          orderId: order.id,
          type: order.type,
          price: order.price,
          quantity: order.quantity,
          status: "OPEN",
          timestamp: order.timestamp,
        },
      },
      { upsert: true },
    );
  });
}

function persistExecutionState(incomingOrder, state) {
  const trades = Array.isArray(state?.trades) ? state.trades : [];

  queueDbTask("trade-and-order-updates", async () => {
    const tradedQty = trades.reduce(
      (acc, t) => acc + Number(t.quantity || 0),
      0,
    );
    const remainingQty = Math.max(
      0,
      Number(incomingOrder.quantity || 0) - tradedQty,
    );

    await OrderLog.updateOne(
      { orderId: incomingOrder.id },
      {
        $set: {
          quantity: remainingQty,
          status: remainingQty === 0 ? "MATCHED" : "OPEN",
        },
      },
    );

    if (trades.length > 0) {
      await Trade.insertMany(
        trades.map((trade) => ({
          symbol: incomingOrder.symbol,
          price: Number(trade.price),
          quantity: Number(trade.quantity),
          type: incomingOrder.type,
          timestamp: Number(trade.timestamp),
          buyerOrderId: Number(trade.buyOrderId),
          sellerOrderId: Number(trade.sellOrderId),
        })),
        { ordered: false },
      );
    }

    for (const trade of trades) {
      const counterOrderId =
        incomingOrder.type === "BUY"
          ? Number(trade.sellOrderId)
          : Number(trade.buyOrderId);
      const traded = Number(trade.quantity || 0);

      await OrderLog.updateOne({ orderId: counterOrderId }, [
        {
          $set: {
            quantity: {
              $max: [0, { $subtract: ["$quantity", traded] }],
            },
          },
        },
        {
          $set: {
            status: {
              $cond: [{ $lte: ["$quantity", 0] }, "MATCHED", "OPEN"],
            },
          },
        },
      ]);
    }

    const perf = state?.performance || {};
    const metricsDocs = [];

    if (Number(perf.insertNs || 0) > 0) {
      metricsDocs.push({
        symbol: incomingOrder.symbol,
        operation: "INSERT",
        timeTaken: Number(perf.insertNs),
        timestamp: Date.now(),
      });
    }

    if (Number(perf.matchNs || 0) >= 0) {
      metricsDocs.push({
        symbol: incomingOrder.symbol,
        operation: "MATCH",
        timeTaken: Number(perf.matchNs),
        timestamp: Date.now(),
      });
    }

    if (metricsDocs.length > 0) {
      await Metrics.insertMany(metricsDocs, { ordered: false });
    }
  });
}

function persistCancelledOrder(orderId) {
  queueDbTask("order-cancelled", async () => {
    await OrderLog.updateOne(
      { orderId: orderId },
      {
        $set: {
          status: "CANCELLED",
          quantity: 0,
        },
      },
    );
  });
}

async function placeOrder(order) {
  if (resetInProgress) {
    throw new Error("Reset in progress");
  }

  const type = order.type;
  const symbol = order.symbol || symbols[0];
  const id = order.id || nextOrderId++;
  const price = Number(order.price);
  const quantity = Number(order.quantity);
  const timestamp = order.timestamp || Date.now();

  const normalizedOrder = {
    id,
    type,
    symbol,
    price,
    quantity,
    timestamp,
  };

  persistOpenOrder(normalizedOrder);

  const cmd = `PLACE ${id} ${type} ${price} ${quantity} ${timestamp} ${symbol}`;
  const state = await sendEngineCommand(cmd);
  persistExecutionState(normalizedOrder, state);
  emitEngineState(state);
  return state;
}

async function requestSnapshot(symbol) {
  const state = await sendEngineCommand(`SNAPSHOT ${symbol}`);
  emitEngineState(state);
  return state;
}

async function botLoop() {
  while (true) {
    const sleepMs = randomBetween(300, 1000);
    await new Promise((res) => setTimeout(res, sleepMs));

    if (!botRunning) {
      continue;
    }

    const symbol = symbols[randomBetween(0, symbols.length - 1)];
    const last = latestState.get(symbol);

    let basePrice = 100;
    if (
      last &&
      last.orderBook &&
      last.orderBook.bids &&
      last.orderBook.bids[0]
    ) {
      basePrice = last.orderBook.bids[0].price;
    } else if (
      last &&
      last.orderBook &&
      last.orderBook.asks &&
      last.orderBook.asks[0]
    ) {
      basePrice = last.orderBook.asks[0].price;
    }

    const type = Math.random() > 0.5 ? "BUY" : "SELL";
    const qty = randomBetween(10, 200);

    try {
      await placeOrder({
        type,
        symbol,
        price: randomPrice(basePrice),
        quantity: qty,
      });
    } catch (error) {
      console.error("Bot order failed:", error.message);
    }
  }
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    symbols,
    botRunning,
    latencySimulationMs,
    resetInProgress,
  });
});

app.post("/reset", async (_req, res) => {
  try {
    await resetAllState();
    io.emit("simulationReset", { ok: true });
    io.emit("simulationState", { botRunning, latencySimulationMs });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get("/trades", async (req, res) => {
  try {
    const symbol = req.query.symbol;
    const limit = Math.min(500, Math.max(1, Number(req.query.limit || 200)));
    const query = symbol ? { symbol } : {};

    const trades = await Trade.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
    res.json(trades);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/orders", async (req, res) => {
  try {
    const symbol = req.query.symbol;
    const limit = Math.min(500, Math.max(1, Number(req.query.limit || 250)));
    const query = symbol ? { symbol } : {};

    const orders = await OrderLog.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/metrics", async (req, res) => {
  try {
    const symbol = req.query.symbol;
    const operation = req.query.operation;
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit || 300)));
    const query = {};

    if (symbol) {
      query.symbol = symbol;
    }
    if (operation) {
      query.operation = operation;
    }

    const metrics = await Metrics.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json(metrics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/candles", async (req, res) => {
  try {
    const symbol = req.query.symbol;
    const intervalMs = Math.max(1000, Number(req.query.intervalMs || 5000));
    const limit = Math.min(300, Math.max(1, Number(req.query.limit || 120)));
    const match = symbol ? { symbol } : {};

    const pipeline = [
      { $match: match },
      { $sort: { timestamp: 1 } },
      {
        $addFields: {
          bucket: {
            $subtract: ["$timestamp", { $mod: ["$timestamp", intervalMs] }],
          },
        },
      },
      {
        $group: {
          _id: "$bucket",
          open: { $first: "$price" },
          high: { $max: "$price" },
          low: { $min: "$price" },
          close: { $last: "$price" },
          volume: { $sum: "$quantity" },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: limit },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          time: "$_id",
          open: 1,
          high: 1,
          low: 1,
          close: 1,
          volume: 1,
        },
      },
    ];

    const candlesData = await Trade.aggregate(pipeline);
    res.json(candlesData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

io.on("connection", async (socket) => {
  socket.emit("symbols", symbols);

  for (const symbol of symbols) {
    if (latestState.has(symbol)) {
      const state = latestState.get(symbol);
      socket.emit("orderBookUpdate", { symbol, orderBook: state.orderBook });
      socket.emit("treeUpdate", { symbol, tree: state.tree });
      socket.emit("performanceUpdate", {
        symbol,
        performance: state.performance,
      });
      socket.emit("candlesUpdate", {
        symbol,
        candles: candles.get(symbol) || [],
      });
    } else {
      try {
        await requestSnapshot(symbol);
      } catch (error) {
        console.error("Snapshot init failed:", error.message);
      }
    }
  }

  socket.on("placeOrder", async (payload, ack) => {
    try {
      const state = await placeOrder(payload);
      if (ack) ack({ ok: true, state });
    } catch (error) {
      if (ack) ack({ ok: false, error: error.message });
    }
  });

  socket.on("deleteOrder", async (payload, ack) => {
    const id = Number(payload.id);
    const symbol = payload.symbol || symbols[0];
    try {
      const state = await sendEngineCommand(`DELETE ${id} ${symbol}`);
      emitEngineState(state);
      persistCancelledOrder(id);
      if (ack) ack({ ok: true, state });
    } catch (error) {
      if (ack) ack({ ok: false, error: error.message });
    }
  });

  socket.on("requestSnapshot", async (payload, ack) => {
    const symbol = payload?.symbol || symbols[0];
    try {
      const state = await requestSnapshot(symbol);
      if (ack) ack({ ok: true, state });
    } catch (error) {
      if (ack) ack({ ok: false, error: error.message });
    }
  });

  socket.on("setBotRunning", (payload) => {
    botRunning = Boolean(payload?.running);
    io.emit("simulationState", { botRunning, latencySimulationMs });
  });

  socket.on("setLatencySimulation", (payload) => {
    latencySimulationMs = Math.max(0, Number(payload?.ms || 0));
    io.emit("simulationState", { botRunning, latencySimulationMs });
  });

  socket.on("resetAll", async (_payload, ack) => {
    try {
      await resetAllState();
      io.emit("simulationReset", { ok: true });
      io.emit("simulationState", { botRunning, latencySimulationMs });
      if (ack) ack({ ok: true });
    } catch (error) {
      if (ack) ack({ ok: false, error: error.message });
    }
  });
});

server.listen(PORT, () => {
  console.log(`Node bridge listening on http://localhost:${PORT}`);
});

botLoop();
