function nsToMs(ns) {
  return (Number(ns || 0) / 1e6).toFixed(4);
}

export default function PerformanceDashboard({ performance }) {
  const treeTotal = Number(performance.totalNs || 0);
  const naive = Number(performance.naiveScanNs || 0);
  const ratio = naive > 0 ? (treeTotal / naive).toFixed(2) : "0.00";

  return (
    <div>
      <h2 className="text-lg font-bold text-white">Performance Dashboard</h2>
      <p className="mono mt-1 text-xs text-white/60">
        Tree operations vs naive scan baseline
      </p>

      <div className="mt-4 space-y-2">
        <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">
          <p className="text-sm text-white/70">Insert Latency</p>
          <p className="mono text-lg text-mint">
            {nsToMs(performance.insertNs)} ms
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">
          <p className="text-sm text-white/70">Match Latency</p>
          <p className="mono text-lg text-mint">
            {nsToMs(performance.matchNs)} ms
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">
          <p className="text-sm text-white/70">Total Engine Time</p>
          <p className="mono text-lg text-gold">
            {nsToMs(performance.totalNs)} ms
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">
          <p className="text-sm text-white/70">Naive Array Scan</p>
          <p className="mono text-lg text-coral">
            {nsToMs(performance.naiveScanNs)} ms
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70">
        Ratio (tree total / naive scan):{" "}
        <span className="mono text-white">{ratio}x</span>
      </div>
    </div>
  );
}
