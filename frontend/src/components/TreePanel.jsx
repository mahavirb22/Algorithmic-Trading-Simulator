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

export default function TreePanel({ tree }) {
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold text-white">
          Red-Black Tree Visualizer
        </h2>
        <span className="mono text-xs text-white/60 md:text-right">
          Node color + structure updates in real time
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-black/20 p-2">
          <p className="mb-2 text-sm font-semibold text-mint">BUY Tree</p>
          <div className="h-[380px] w-full overflow-hidden">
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

        <div className="rounded-lg border border-white/10 bg-black/20 p-2">
          <p className="mb-2 text-sm font-semibold text-coral">SELL Tree</p>
          <div className="h-[380px] w-full overflow-hidden">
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
  );
}
