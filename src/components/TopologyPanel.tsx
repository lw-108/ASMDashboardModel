import { useMemo, useState } from "react"
import { Lock, Maximize2, Minimize2, Minus, Plus, RotateCcw, Search, Unlock, X } from "lucide-react"
import { TOPOLOGY_GRAPH_EDGES, TOPOLOGY_GRAPH_NODES, type TopologyLayerNode } from "@/data/asmData"

const CANVAS_W = 1220
const CANVAS_H = 1160
const NODE_W = 224

export function TopologyPanel() {
  const [search, setSearch] = useState("")
  const [domainFilter, setDomainFilter] = useState("All")
  const [zoom, setZoom] = useState(0.72)
  const [pan, setPan] = useState({ x: 32, y: 42 })
  const [locked, setLocked] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 })
  const [selectedId, setSelectedId] = useState<string | null>("sub-vpn")

  const visibleNodes = useMemo(() => {
    const q = search.trim().toLowerCase()
    return TOPOLOGY_GRAPH_NODES.filter((n) => {
      if (domainFilter !== "All" && n.domain !== domainFilter) return false
      if (!q) return true
      return n.label.toLowerCase().includes(q) || n.meta.toLowerCase().includes(q)
    })
  }, [search, domainFilter])

  const visibleIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes])

  const visibleEdges = useMemo(
    () => TOPOLOGY_GRAPH_EDGES.filter(([a, b]) => visibleIds.has(a) && visibleIds.has(b)),
    [visibleIds]
  )

  const selectedNode = useMemo(
    () => TOPOLOGY_GRAPH_NODES.find((n) => n.id === selectedId) ?? null,
    [selectedId]
  )

  const layerColor = (layer: TopologyLayerNode["layer"]) => {
    switch (layer) {
      case "DOMAIN":
        return "#364EE4"
      case "SUBDOMAIN":
        return "#5B7CFA"
      case "WEB APPLICATION":
        return "#4CD4A9"
      case "IP ADDRESS":
        return "#E0975C"
      case "NAME SERVER":
        return "#9C5BA0"
      case "MAIL SERVER":
        return "#4C92D4"
    }
  }

  const riskBorder = (risk?: TopologyLayerNode["risk"], isSelected?: boolean) => {
    if (isSelected) return "#85A5C8"
    if (risk === "Critical") return "#8A3F49"
    if (risk === "High") return "#8C5B35"
    return "#323A4F"
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Top Bar */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">
            Attack Surface Topology
          </h1>
          <p className="mt-0.5 text-[12px] text-[#98A0B2]">
            Layered relationship graph across root domains, subdomains, web apps, and perimeter IPs
          </p>
        </div>
        <span className="rounded-[4px] border border-[#1C3554] bg-[#132238] px-3 py-1 text-[11.5px] font-medium text-[#4C92D4]">
          {visibleNodes.length} Nodes · {visibleEdges.length} Links
        </span>
      </div>

      <div
        className={
          fullscreen
            ? "fixed inset-4 z-50 flex flex-col overflow-hidden rounded-[8px] border border-[#353D52] bg-[#121828] shadow-2xl"
            : "relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[6px] border border-white/[0.06] bg-[#121828]"
        }
      >
      {/* Dotted Canvas Background */}
      <div
        className="relative flex-1 overflow-hidden"
        style={{
          backgroundImage: "radial-gradient(#273047 1px, transparent 1px)",
          backgroundSize: "18px 18px",
          cursor: locked ? "default" : dragging ? "grabbing" : "grab",
        }}
        onMouseDown={(e) => {
          if (locked) return
          if ((e.target as HTMLElement).closest("[data-topo-interactive='true']")) return
          setDragging(true)
          setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y })
        }}
        onMouseMove={(e) => {
          if (!dragging || locked) return
          setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y })
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
      >
        {/* Top-Left Search + Domain Filter */}
        <div
          data-topo-interactive="true"
          className="absolute top-3.5 left-3.5 z-20 flex flex-wrap items-center gap-2"
        >
          <div className="relative w-[205px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search node..."
              className="w-full rounded-[6px] border border-white/[0.08] bg-[#212735]/95 py-[6.5px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] backdrop-blur focus:border-[#5B7CFA] focus:outline-none"
            />
          </div>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="rounded-[6px] border border-white/[0.08] bg-[#212735]/95 px-3 py-[6.5px] text-[12.5px] text-[#DCE2EE] backdrop-blur focus:outline-none"
          >
            <option value="All">All domains</option>
            <option value="acme-fin.com">acme-fin.com</option>
            <option value="paybridge-eu.io">paybridge-eu.io</option>
          </select>
        </div>

        {/* Top-Right Fullscreen Toggle */}
        <button
          type="button"
          data-topo-interactive="true"
          onClick={() => setFullscreen((v) => !v)}
          aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen topology"}
          className="absolute top-3.5 right-3.5 z-20 rounded-[6px] border border-white/[0.08] bg-[#212735]/95 p-2 text-[#BCC3D1] hover:border-[#85A5C8] hover:text-white"
        >
          {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        {/* Transformed Layered Topology Canvas */}
        <div
          className="origin-top-left transition-transform duration-75"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            width: `${CANVAS_W}px`,
            height: `${CANVAS_H}px`,
          }}
        >
          {/* Bezier Connection Curves */}
          <svg
            viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {visibleEdges.map(([fromId, toId]) => {
              const a = visibleNodes.find((n) => n.id === fromId)
              const b = visibleNodes.find((n) => n.id === toId)
              if (!a || !b) return null
              const x1 = a.x + NODE_W
              const y1 = a.y + 42
              const x2 = b.x
              const y2 = b.y + 42
              const cx = (x1 + x2) / 2
              const isHighlighted = selectedId === a.id || selectedId === b.id
              return (
                <path
                  key={`${fromId}-${toId}`}
                  d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={isHighlighted ? "#85A5C8" : "#35405A"}
                  strokeWidth={isHighlighted ? 2.2 : 1.35}
                  opacity={selectedId && !isHighlighted ? 0.35 : 0.95}
                />
              )
            })}
          </svg>

          {/* Layered Infrastructure Nodes (Non-overlapping 108-126px spacing) */}
          {visibleNodes.map((node) => {
            const isSelected = selectedId === node.id
            const dot = layerColor(node.layer)
            return (
              <button
                key={node.id}
                type="button"
                data-topo-interactive="true"
                onClick={() => setSelectedId(node.id)}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${NODE_W}px`,
                  borderColor: riskBorder(node.risk, isSelected),
                }}
                className={`absolute rounded-[6px] border px-3 py-2.5 text-left transition-colors ${
                  isSelected ? "bg-[#2B3347] shadow-lg" : "bg-[#212735]/95 hover:bg-[#272E40]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold tracking-[0.06em] text-[#8E98AB] uppercase">
                    <span className="h-[6px] w-[6px] rounded-full" style={{ backgroundColor: dot }} />
                    {node.layer}
                  </span>
                  {node.statusCode && (
                    <span className="rounded-full bg-[#132B25] px-1.5 text-[9px] font-semibold text-[#4CD4A9]">
                      {node.statusCode}
                    </span>
                  )}
                </div>

                <div className="mt-1 truncate text-[12px] font-medium text-[#F4F6FA]">
                  {node.label}
                </div>

                <div className="mt-0.5 truncate text-[10px] text-[#838C9E]">{node.meta}</div>

                {node.badges.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {node.badges.slice(0, 4).map((b) => (
                      <span
                        key={b}
                        className={`rounded-[3px] px-1.5 py-[0.5px] text-[9px] font-medium ${
                          b.includes("CVE") || b.includes("Exposed") || b.includes("Shadow")
                            ? "border border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
                            : "border border-white/[0.07] bg-[#161C2A] text-[#BCC3D1]"
                        }`}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Bottom-Left Zoom & Pan Controls */}
        <div
          data-topo-interactive="true"
          className="absolute bottom-3.5 left-3.5 z-20 flex flex-col overflow-hidden rounded-[6px] border border-white/[0.08] bg-[#212735]/95"
        >
          <button
            type="button"
            title="Zoom in"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className="border-b border-white/[0.06] p-2 text-[#CBD2DF] hover:bg-white/[0.05] hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
            className="border-b border-white/[0.06] p-2 text-[#CBD2DF] hover:bg-white/[0.05] hover:text-white"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Reset viewport"
            onClick={() => {
              setZoom(0.72)
              setPan({ x: 32, y: 42 })
            }}
            className="border-b border-white/[0.06] p-2 text-[#CBD2DF] hover:bg-white/[0.05] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title={locked ? "Unlock canvas pan" : "Lock canvas pan"}
            onClick={() => setLocked((v) => !v)}
            className={`p-2 hover:bg-white/[0.05] ${
              locked ? "text-[#D16B74]" : "text-[#CBD2DF] hover:text-white"
            }`}
          >
            {locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Selected Node Detail Card */}
        {selectedNode && (
          <div
            data-topo-interactive="true"
            className="absolute bottom-3.5 left-16 z-20 w-[280px] rounded-[6px] border border-[#353D52] bg-[#212735]/95 p-3 shadow-xl backdrop-blur"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold tracking-wider text-[#85A5C8] uppercase">
                  {selectedNode.layer}
                </div>
                <div className="mt-0.5 truncate text-[13px] font-medium text-[#F4F6FA]">
                  {selectedNode.label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="shrink-0 rounded p-0.5 text-[#838C9E] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-1 text-[11.5px] text-[#98A0B2]">{selectedNode.meta}</div>
            <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11px] text-[#838C9E]">
              <span>Root: {selectedNode.domain}</span>
              <span>
                Links:{" "}
                <strong className="text-[#EEF1F7]">
                  {visibleEdges.filter(([a, b]) => a === selectedNode.id || b === selectedNode.id).length}
                </strong>
              </span>
            </div>
          </div>
        )}

        {/* Bottom-Right Interactive Minimap */}
        <div
          data-topo-interactive="true"
          className="absolute right-3.5 bottom-3.5 z-20 hidden h-[112px] w-[172px] overflow-hidden rounded-[6px] border border-white/[0.08] bg-[#1B2130]/95 p-1.5 sm:block"
        >
          <svg viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`} className="h-full w-full">
            {visibleEdges.map(([aId, bId]) => {
              const a = visibleNodes.find((n) => n.id === aId)
              const b = visibleNodes.find((n) => n.id === bId)
              if (!a || !b) return null
              return (
                <line
                  key={`m-${aId}-${bId}`}
                  x1={a.x + 110}
                  y1={a.y + 38}
                  x2={b.x + 110}
                  y2={b.y + 38}
                  stroke="#36425E"
                  strokeWidth="8"
                />
              )
            })}
            {visibleNodes.map((n) => (
              <rect
                key={`m-${n.id}`}
                x={n.x}
                y={n.y}
                width={200}
                height={60}
                rx={10}
                fill={layerColor(n.layer)}
                opacity={selectedId === n.id ? 1 : 0.72}
              />
            ))}
            <rect
              x={Math.max(0, -pan.x / zoom)}
              y={Math.max(0, -pan.y / zoom)}
              width={920 / zoom}
              height={620 / zoom}
              fill="rgba(133, 165, 200, 0.08)"
              stroke="#85A5C8"
              strokeWidth="12"
            />
          </svg>
        </div>
      </div>
    </div>
    </div>
  )
}
