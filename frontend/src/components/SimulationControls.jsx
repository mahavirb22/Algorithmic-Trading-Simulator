import { useState } from "react";

export default function SimulationControls({
  state,
  onToggleBot,
  onSetLatency,
}) {
  const [latencyMs, setLatencyMs] = useState(state?.latencySimulationMs || 0);

  const applyLatency = () => {
    const value = Math.max(0, Number(latencyMs || 0));
    onSetLatency(value);
  };

  return (
    <div className="mt-5 rounded-xl border border-white/15 bg-black/20 p-3">
      <h3 className="text-sm font-semibold text-white">Simulation Controls</h3>
      <p className="mono mt-1 text-xs text-white/60">
        Bot traders + latency simulation
      </p>

      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={() => onToggleBot(true)}
          className={`rounded-md px-3 py-1 text-sm font-semibold ${
            state.botRunning ? "bg-mint text-ink" : "bg-white/10 text-white"
          }`}
        >
          Resume
        </button>
        <button
          onClick={() => onToggleBot(false)}
          className={`rounded-md px-3 py-1 text-sm font-semibold ${
            !state.botRunning ? "bg-coral text-white" : "bg-white/10 text-white"
          }`}
        >
          Pause
        </button>
      </div>

      <div className="mt-3 space-y-2">
        <label className="block text-xs text-white/70">Latency (ms)</label>
        <div className="flex gap-2">
          <input
            value={latencyMs}
            onChange={(e) => setLatencyMs(e.target.value)}
            type="number"
            className="w-full rounded-md border border-white/20 bg-black/20 px-2 py-1 text-white outline-none focus:border-gold"
          />
          <button
            onClick={applyLatency}
            className="rounded-md bg-gold px-3 py-1 text-sm font-semibold text-ink"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
