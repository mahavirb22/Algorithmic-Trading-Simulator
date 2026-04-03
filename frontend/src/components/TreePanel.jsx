import { useState, useEffect } from "react";
import Tree from "react-d3-tree";

function sanitizeNode(node) {
  if (!node || typeof node !== "object") {
    return null;
  }

  const rawChildren = Array.isArray(node.children) ? node.children : [];
  const cleanedChildren = rawChildren
    .map((child) => sanitizeNode(child))
    .filter(Boolean);

  return {
    ...node,
    children: cleanedChildren,
  };
}

function treeData(node, fallback) {
  const cleaned = sanitizeNode(node);
  if (!cleaned) {
    return {
      name: `${fallback} Empty`,
      attributes: { color: "BLACK" },
      nodeColor: "#334155",
      children: [],
    };
  }
  return cleaned;
}

function renderNode({ nodeDatum }) {
  const fill = nodeDatum.nodeColor || "#334155";
  const insideLabel =
    nodeDatum?.attributes?.price !== undefined
      ? Number(nodeDatum.attributes.price).toFixed(1)
      : String(nodeDatum.name || "").split(" ")[0];

  return (
    <g>
      <circle r="19" fill={fill} stroke="#f1f5f9" strokeWidth="1.5" />
      <text
        fill="#ffffff"
        x="0"
        y="1"
        textAnchor="middle"
        dominantBaseline="middle"
        style={{
          fontSize: "8px",
          fontFamily: "IBM Plex Mono",
          fontWeight: 600,
          paintOrder: "stroke",
          stroke: "rgba(0, 0, 0, 0.7)",
          strokeWidth: "1.5px",
        }}
      >
        {insideLabel}
      </text>
    </g>
  );
}

// TreeViewer component to render a single tree
function TreeViewer({ data, type }) {
  return (
    <div className="w-full h-full">
      <style>{`
        .tree-container svg path {
          stroke: #ffffff !important;
        }
      `}</style>
      <div className="tree-container w-full h-full">
        <Tree
          data={data}
          orientation="vertical"
          translate={{ x: 400, y: 60 }}
          initialDepth={5}
          nodeSize={{ x: 110, y: 95 }}
          pathFunc="step"
          renderCustomNodeElement={renderNode}
          separation={{ siblings: 1.8, nonSiblings: 2 }}
        />
      </div>
    </div>
  );
}

// Full-screen modal component
function TreeModal({ isOpen, treeType, treeData, onClose }) {
  if (!isOpen) return null;

  const title =
    treeType === "buy" ? "BUY Tree (Full View)" : "SELL Tree (Full View)";
  const bgColor = treeType === "buy" ? "from-mint/5" : "from-coral/5";
  const textColor = treeType === "buy" ? "text-mint" : "text-coral";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur transition-all duration-300">
      <div className="relative h-[95vh] w-[95vw] rounded-xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h3 className={`text-2xl font-bold ${textColor}`}>{title}</h3>
            <p className="text-xs text-white/50 mt-1">
              Click and drag to pan • Scroll to zoom
            </p>
          </div>
          {/* Close Button */}
          <button
            onClick={onClose}
            className="rounded-lg bg-red-500/20 hover:bg-red-500/30 p-2 transition-all duration-200 transform hover:scale-110"
            title="Close (ESC)"
          >
            <svg
              className="h-6 w-6 text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Tree Container */}
        <div className="flex-1 overflow-auto bg-gradient-to-br from-slate-900/50 to-black/50 p-4">
          <div className="h-full w-full rounded-lg border border-white/5 bg-black/30 overflow-hidden">
            <TreeViewer data={treeData} type={treeType} />
          </div>
        </div>

        {/* Footer Info */}
        <div className="border-t border-white/10 bg-black/40 px-6 py-3 text-xs text-white/50 flex justify-between">
          <div>
            <span className="font-mono">
              Tree Type: {treeType.toUpperCase()}
            </span>
          </div>
          <div>
            <span className="cursor-pointer hover:text-white/70">
              Press <kbd className="bg-white/10 px-2 py-1 rounded">ESC</kbd> to
              close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TreePanel({ tree }) {
  const [modalOpen, setModalOpen] = useState(null); // "buy", "sell", or null

  // Close modal on ESC key
  const handleKeyDown = (e) => {
    if (e.key === "Escape" && modalOpen) {
      setModalOpen(null);
    }
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold text-white">
          Red-Black Tree Visualizer
        </h2>
        <span className="mono text-xs text-white/60 md:text-right">
          Click trees to expand • Node color + structure updates in real time
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* BUY Tree */}
        <div
          onClick={() => setModalOpen("buy")}
          className="rounded-lg border border-white/10 bg-black/20 p-2 cursor-pointer hover:border-mint/30 hover:bg-black/30 transition-all duration-200 transform hover:scale-[1.02]"
        >
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-mint">BUY Tree</p>
            <span className="text-xs text-white/40 hover:text-white/60">
              Click to expand ↗
            </span>
          </div>
          <div className="h-[380px] w-full overflow-hidden rounded-md">
            <style>{`
              .tree-container svg path {
                stroke: #ffffff !important;
              }
            `}</style>
            <div className="tree-container w-full h-full">
              <Tree
                data={treeData(tree?.buy, "BUY")}
                orientation="vertical"
                translate={{ x: 280, y: 45 }}
                initialDepth={4}
                nodeSize={{ x: 95, y: 82 }}
                pathFunc="step"
                renderCustomNodeElement={renderNode}
                separation={{ siblings: 1.6, nonSiblings: 1.8 }}
              />
            </div>
          </div>
        </div>

        {/* SELL Tree */}
        <div
          onClick={() => setModalOpen("sell")}
          className="rounded-lg border border-white/10 bg-black/20 p-2 cursor-pointer hover:border-coral/30 hover:bg-black/30 transition-all duration-200 transform hover:scale-[1.02]"
        >
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-coral">SELL Tree</p>
            <span className="text-xs text-white/40 hover:text-white/60">
              Click to expand ↗
            </span>
          </div>
          <div className="h-[380px] w-full overflow-hidden rounded-md">
            <style>{`
              .tree-container svg path {
                stroke: #ffffff !important;
              }
            `}</style>
            <div className="tree-container w-full h-full">
              <Tree
                data={treeData(tree?.sell, "SELL")}
                orientation="vertical"
                translate={{ x: 280, y: 45 }}
                initialDepth={4}
                nodeSize={{ x: 95, y: 82 }}
                pathFunc="step"
                renderCustomNodeElement={renderNode}
                separation={{ siblings: 1.6, nonSiblings: 1.8 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Full-screen Modal */}
      <TreeModal
        isOpen={modalOpen !== null}
        treeType={modalOpen}
        treeData={treeData(
          modalOpen === "buy" ? tree?.buy : tree?.sell,
          modalOpen === "buy" ? "BUY" : "SELL",
        )}
        onClose={() => setModalOpen(null)}
      />
    </div>
  );
}
