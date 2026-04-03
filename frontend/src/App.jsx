import { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import OrderPanel from "./components/OrderPanel";
import OrderBook from "./components/OrderBook";
import TradeFeed from "./components/TradeFeed";
import TreePanel from "./components/TreePanel";
import PerformanceDashboard from "./components/PerformanceDashboard";
import SimulationControls from "./components/SimulationControls";
import CandleChart from "./components/CandleChart";
import TradeHistoryTable from "./components/TradeHistoryTable";
import OrderHistoryPanel from "./components/OrderHistoryPanel";

const socket = io("http://localhost:4000");

export default function App() {
  const [symbols, setSymbols] = useState(["AAPL"]);
  const [selectedSymbol, setSelectedSymbol] = useState("AAPL");
  const [orderBooks, setOrderBooks] = useState({});
  const [trees, setTrees] = useState({});
  const [trades, setTrades] = useState([]);
  const [performance, setPerformance] = useState({});
  const [candles, setCandles] = useState({});
  const [simState, setSimState] = useState({
    botRunning: true,
    latencySimulationMs: 0,
  });
  const [historyTrades, setHistoryTrades] = useState([]);
  const [orderHistory, setOrderHistory] = useState([]);
  const [dbCandles, setDbCandles] = useState([]);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    const onSymbols = (items) => {
      if (!Array.isArray(items) || items.length === 0) return;
      setSymbols(items);
      setSelectedSymbol((prev) => (items.includes(prev) ? prev : items[0]));
    };

    const onOrderBook = ({ symbol, orderBook }) => {
      setOrderBooks((prev) => ({ ...prev, [symbol]: orderBook }));
    };

    const onTree = ({ symbol, tree }) => {
      setTrees((prev) => ({ ...prev, [symbol]: tree }));
    };

    const onTrade = (trade) => {
      setTrades((prev) => [trade, ...prev].slice(0, 120));
    };

    const onPerformance = ({ symbol, performance: perf }) => {
      setPerformance((prev) => ({ ...prev, [symbol]: perf }));
    };

    const onCandles = ({ symbol, candles: items }) => {
      setCandles((prev) => ({ ...prev, [symbol]: items }));
    };

    const onSimulationState = (state) => {
      setSimState(state);
    };

    const onSimulationReset = () => {
      setOrderBooks({});
      setTrees({});
      setTrades([]);
      setPerformance({});
      setCandles({});
      setHistoryTrades([]);
      setOrderHistory([]);
      setDbCandles([]);
    };

    socket.on("symbols", onSymbols);
    socket.on("orderBookUpdate", onOrderBook);
    socket.on("treeUpdate", onTree);
    socket.on("tradeExecuted", onTrade);
    socket.on("performanceUpdate", onPerformance);
    socket.on("candlesUpdate", onCandles);
    socket.on("simulationState", onSimulationState);
    socket.on("simulationReset", onSimulationReset);

    return () => {
      socket.off("symbols", onSymbols);
      socket.off("orderBookUpdate", onOrderBook);
      socket.off("treeUpdate", onTree);
      socket.off("tradeExecuted", onTrade);
      socket.off("performanceUpdate", onPerformance);
      socket.off("candlesUpdate", onCandles);
      socket.off("simulationState", onSimulationState);
      socket.off("simulationReset", onSimulationReset);
    };
  }, []);

  useEffect(() => {
    socket.emit("requestSnapshot", { symbol: selectedSymbol });
  }, [selectedSymbol]);

  useEffect(() => {
    let disposed = false;

    const loadHistoricalData = async () => {
      try {
        const [tradesRes, ordersRes, candlesRes] = await Promise.all([
          fetch(
            `http://localhost:4000/trades?symbol=${selectedSymbol}&limit=120`,
          ),
          fetch(
            `http://localhost:4000/orders?symbol=${selectedSymbol}&limit=150`,
          ),
          fetch(
            `http://localhost:4000/candles?symbol=${selectedSymbol}&intervalMs=5000&limit=80`,
          ),
        ]);

        if (!tradesRes.ok || !ordersRes.ok || !candlesRes.ok) {
          return;
        }

        const [tradesData, ordersData, candlesData] = await Promise.all([
          tradesRes.json(),
          ordersRes.json(),
          candlesRes.json(),
        ]);

        if (disposed) {
          return;
        }

        setHistoryTrades(Array.isArray(tradesData) ? tradesData : []);
        setOrderHistory(Array.isArray(ordersData) ? ordersData : []);
        setDbCandles(Array.isArray(candlesData) ? candlesData : []);
      } catch (_error) {
        if (!disposed) {
          setHistoryTrades([]);
          setOrderHistory([]);
          setDbCandles([]);
        }
      }
    };

    loadHistoricalData();
    const timer = setInterval(loadHistoricalData, 5000);

    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [selectedSymbol]);

  const selectedBook = orderBooks[selectedSymbol] || { bids: [], asks: [] };
  const selectedTree = trees[selectedSymbol] || { buy: null, sell: null };
  const selectedPerformance = performance[selectedSymbol] || {
    matchNs: 0,
    insertNs: 0,
    totalNs: 0,
    naiveScanNs: 0,
  };

  const selectedTrades = useMemo(
    () =>
      trades.filter((trade) => trade.symbol === selectedSymbol).slice(0, 25),
    [trades, selectedSymbol],
  );

  const selectedCandles =
    dbCandles.length > 0 ? dbCandles : candles[selectedSymbol] || [];

  const handleOrder = (order) => {
    socket.emit("placeOrder", order);
  };

  const toggleBot = (running) => {
    socket.emit("setBotRunning", { running });
  };

  const setLatency = (ms) => {
    socket.emit("setLatencySimulation", { ms });
  };

  const handleResetAll = async () => {
    setIsResetting(true);
    try {
      const response = await fetch("http://localhost:4000/reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        return;
      }

      setOrderBooks({});
      setTrees({});
      setTrades([]);
      setPerformance({});
      setCandles({});
      setHistoryTrades([]);
      setOrderHistory([]);
      setDbCandles([]);

      for (const symbol of symbols) {
        socket.emit("requestSnapshot", { symbol });
      }
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen grid-fade px-4 py-6 md:px-8">
      <header className="mx-auto mb-6 max-w-[1400px] card-animate rounded-2xl border border-white/15 bg-white/5 p-5 shadow-glow backdrop-blur-md">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mono text-xs uppercase tracking-[0.2em] text-mint">
              Realtime Exchange Lab
            </p>
            <h1 className="text-2xl font-bold text-white md:text-4xl">
              Algorithmic Trading Simulator
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {symbols.map((symbol) => (
              <button
                key={symbol}
                className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                  selectedSymbol === symbol
                    ? "border-gold bg-gold/20 text-gold"
                    : "border-white/20 bg-white/5 text-white/70 hover:border-white/40 hover:text-white"
                }`}
                onClick={() => setSelectedSymbol(symbol)}
              >
                {symbol}
              </button>
            ))}
            <button
              onClick={handleResetAll}
              disabled={isResetting}
              className="rounded-lg border border-coral/60 bg-coral/15 px-4 py-2 text-sm font-semibold text-coral transition hover:bg-coral/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isResetting ? "Resetting..." : "Reset All"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1400px] grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="card-animate rounded-2xl border border-white/15 bg-tealnight/70 p-4 shadow-glow lg:col-span-3">
          <OrderPanel symbol={selectedSymbol} onPlaceOrder={handleOrder} />
          <SimulationControls
            state={simState}
            onToggleBot={toggleBot}
            onSetLatency={setLatency}
          />
        </section>

        <section className="card-animate rounded-2xl border border-white/15 bg-white/5 p-4 shadow-glow lg:col-span-5">
          <OrderBook book={selectedBook} />
        </section>

        <section className="card-animate rounded-2xl border border-white/15 bg-white/5 p-4 shadow-glow lg:col-span-4">
          <TradeFeed trades={selectedTrades} />
        </section>

        <section className="card-animate rounded-2xl border border-white/15 bg-white/5 p-4 shadow-glow lg:col-span-8">
          <TreePanel tree={selectedTree} />
        </section>

        <section className="card-animate rounded-2xl border border-white/15 bg-white/5 p-4 shadow-glow lg:col-span-4">
          <PerformanceDashboard performance={selectedPerformance} />
          <div className="mt-4">
            <CandleChart candles={selectedCandles} symbol={selectedSymbol} />
          </div>
        </section>

        <section className="card-animate rounded-2xl border border-white/15 bg-white/5 p-4 shadow-glow lg:col-span-6">
          <TradeHistoryTable trades={historyTrades} />
        </section>

        <section className="card-animate rounded-2xl border border-white/15 bg-white/5 p-4 shadow-glow lg:col-span-6">
          <OrderHistoryPanel orders={orderHistory} />
        </section>
      </main>
    </div>
  );
}
