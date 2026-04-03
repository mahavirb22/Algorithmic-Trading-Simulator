export default function CandleChart({ candles, symbol }) {
  const width = 420;
  const height = 200;
  const padding = 20;

  if (!candles || candles.length === 0) {
    return (
      <div className="rounded-lg border border-white/10 bg-black/20 p-3">
        <h3 className="text-sm font-semibold text-white">Candlestick (5s)</h3>
        <p className="mt-2 text-sm text-white/50">
          No trade candles yet for {symbol}
        </p>
      </div>
    );
  }

  const data = candles.slice(-24);
  const highs = data.map((d) => d.high);
  const lows = data.map((d) => d.low);
  const max = Math.max(...highs);
  const min = Math.min(...lows);
  const range = Math.max(0.0001, max - min);
  const step = (width - padding * 2) / data.length;

  const priceToY = (p) => {
    const t = (p - min) / range;
    return height - padding - t * (height - padding * 2);
  };

  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Candlestick (5s)</h3>
        <span className="mono text-xs text-white/60">{symbol}</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[200px] w-full">
        <line
          x1={padding}
          y1={padding}
          x2={padding}
          y2={height - padding}
          stroke="rgba(255,255,255,0.3)"
        />
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke="rgba(255,255,255,0.3)"
        />

        {data.map((candle, i) => {
          const x = padding + i * step + step * 0.5;
          const yHigh = priceToY(candle.high);
          const yLow = priceToY(candle.low);
          const yOpen = priceToY(candle.open);
          const yClose = priceToY(candle.close);
          const isUp = candle.close >= candle.open;
          const color = isUp ? "#6EE7B7" : "#FF7A59";
          const rectY = Math.min(yOpen, yClose);
          const rectH = Math.max(2, Math.abs(yClose - yOpen));

          return (
            <g key={`${candle.time}-${i}`}>
              <line
                x1={x}
                y1={yHigh}
                x2={x}
                y2={yLow}
                stroke={color}
                strokeWidth="1.5"
              />
              <rect
                x={x - step * 0.2}
                y={rectY}
                width={step * 0.4}
                height={rectH}
                fill={color}
                opacity="0.85"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
