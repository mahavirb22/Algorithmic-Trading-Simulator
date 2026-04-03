export default function TradeFeed({ trades }) {
  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-lg font-bold text-white">Trade Feed</h2>
        <span className="mono text-xs text-white/60">Latest executions</span>
      </div>

      <div className="max-h-[360px] space-y-2 overflow-auto pr-1">
        {trades.length === 0 ? (
          <p className="text-sm text-white/60">No trades yet</p>
        ) : (
          trades.map((trade, idx) => (
            <div
              key={`${trade.buyOrderId}-${trade.sellOrderId}-${trade.timestamp}-${idx}`}
              className="rounded-lg border border-white/10 bg-black/20 p-2"
            >
              <div className="flex items-center justify-between">
                <span className="mono text-xs text-gold">
                  {new Date(trade.timestamp).toLocaleTimeString()}
                </span>
                <span className="mono text-xs text-white/60">
                  Qty {trade.quantity}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="text-mint">BUY #{trade.buyOrderId}</span>
                <span className="mono text-white">
                  @ {Number(trade.price).toFixed(2)}
                </span>
                <span className="text-coral">SELL #{trade.sellOrderId}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
