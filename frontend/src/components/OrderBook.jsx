function LevelRow({ level, side }) {
  const isBuy = side === "BUY";

  return (
    <div
      className={`grid grid-cols-3 rounded-md px-2 py-1 text-sm ${
        isBuy ? "bg-mint/10 text-mint" : "bg-coral/10 text-coral"
      }`}
    >
      <span className="mono">{level.price.toFixed(2)}</span>
      <span className="text-right mono">{level.quantity}</span>
      <span className="text-right mono">{level.orders}</span>
    </div>
  );
}

export default function OrderBook({ book }) {
  const bids = book?.bids || [];
  const asks = book?.asks || [];

  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-lg font-bold text-white">Live Order Book</h2>
        <span className="mono text-xs text-white/60">Price | Qty | Orders</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-mint">BUY</h3>
          <div className="space-y-1">
            {bids.length === 0 ? (
              <p className="text-sm text-white/50">No bid levels</p>
            ) : (
              bids.map((level) => (
                <LevelRow key={`b-${level.price}`} level={level} side="BUY" />
              ))
            )}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-coral">SELL</h3>
          <div className="space-y-1">
            {asks.length === 0 ? (
              <p className="text-sm text-white/50">No ask levels</p>
            ) : (
              asks.map((level) => (
                <LevelRow key={`s-${level.price}`} level={level} side="SELL" />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
