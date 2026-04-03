import { useState } from "react";

export default function OrderPanel({ symbol, onPlaceOrder }) {
  const [price, setPrice] = useState("100.00");
  const [quantity, setQuantity] = useState("100");

  const place = (type) => {
    const parsedPrice = Number(price);
    const parsedQty = Number(quantity);

    if (!parsedPrice || !parsedQty) {
      return;
    }

    onPlaceOrder({
      type,
      symbol,
      price: parsedPrice,
      quantity: parsedQty,
    });
  };

  return (
    <div>
      <h2 className="text-lg font-bold text-white">Order Panel</h2>
      <p className="mono mt-1 text-xs text-white/60">
        Submit manual orders for {symbol}
      </p>

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="text-sm text-white/80">Price</span>
          <input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/20 bg-black/20 px-3 py-2 text-white outline-none transition focus:border-mint"
          />
        </label>

        <label className="block">
          <span className="text-sm text-white/80">Quantity</span>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/20 bg-black/20 px-3 py-2 text-white outline-none transition focus:border-mint"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={() => place("BUY")}
            className="rounded-lg bg-mint px-3 py-2 font-semibold text-ink transition hover:brightness-110"
          >
            BUY
          </button>
          <button
            onClick={() => place("SELL")}
            className="rounded-lg bg-coral px-3 py-2 font-semibold text-white transition hover:brightness-110"
          >
            SELL
          </button>
        </div>
      </div>
    </div>
  );
}
