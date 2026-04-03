export default function OrderHistoryPanel({ orders }) {
  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-lg font-bold text-white">
          Order History (MongoDB)
        </h2>
        <span className="mono text-xs text-white/60">
          OPEN / MATCHED / CANCELLED
        </span>
      </div>

      <div className="max-h-[300px] overflow-auto rounded-lg border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-ink/90 text-white/70">
            <tr>
              <th className="px-3 py-2">Order ID</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Price</th>
              <th className="px-3 py-2">Rem. Qty</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td className="px-3 py-3 text-white/50" colSpan={5}>
                  No persisted orders yet
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.orderId} className="border-t border-white/5">
                  <td className="mono px-3 py-2 text-white/80">
                    {order.orderId}
                  </td>
                  <td
                    className={`px-3 py-2 font-semibold ${order.type === "BUY" ? "text-mint" : "text-coral"}`}
                  >
                    {order.type}
                  </td>
                  <td className="mono px-3 py-2 text-white">
                    {Number(order.price).toFixed(2)}
                  </td>
                  <td className="mono px-3 py-2 text-white/80">
                    {order.quantity}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-semibold ${
                        order.status === "OPEN"
                          ? "bg-gold/20 text-gold"
                          : order.status === "MATCHED"
                            ? "bg-mint/20 text-mint"
                            : "bg-coral/20 text-coral"
                      }`}
                    >
                      {order.status}
                    </span>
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
