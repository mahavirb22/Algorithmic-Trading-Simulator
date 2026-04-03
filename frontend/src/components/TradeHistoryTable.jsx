export default function TradeHistoryTable({ trades }) {
  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-lg font-bold text-white">
          Trade History (MongoDB)
        </h2>
        <span className="mono text-xs text-white/60">
          Latest persisted trades
        </span>
      </div>

      <div className="max-h-[300px] overflow-auto rounded-lg border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-ink/90 text-white/70">
            <tr>
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Price</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Buyer</th>
              <th className="px-3 py-2">Seller</th>
            </tr>
          </thead>
          <tbody>
            {trades.length === 0 ? (
              <tr>
                <td className="px-3 py-3 text-white/50" colSpan={6}>
                  No persisted trades yet
                </td>
              </tr>
            ) : (
              trades.map((trade) => (
                <tr
                  key={`${trade.buyerOrderId}-${trade.sellerOrderId}-${trade.timestamp}`}
                  className="border-t border-white/5"
                >
                  <td className="mono px-3 py-2 text-white/70">
                    {new Date(trade.timestamp).toLocaleTimeString()}
                  </td>
                  <td
                    className={`px-3 py-2 font-semibold ${trade.type === "BUY" ? "text-mint" : "text-coral"}`}
                  >
                    {trade.type}
                  </td>
                  <td className="mono px-3 py-2 text-white">
                    {Number(trade.price).toFixed(2)}
                  </td>
                  <td className="mono px-3 py-2 text-white/80">
                    {trade.quantity}
                  </td>
                  <td className="mono px-3 py-2 text-white/80">
                    {trade.buyerOrderId}
                  </td>
                  <td className="mono px-3 py-2 text-white/80">
                    {trade.sellerOrderId}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
