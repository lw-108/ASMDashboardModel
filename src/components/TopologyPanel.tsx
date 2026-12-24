import { useMemo, useRef, useState } from "react"
import {
  Cloud,
  Database,
  Globe,
  Link2,
  Lock,
  Mail,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Network,
  Plus,
  RotateCcw,
  Search,
  Server,
  Unlock,
  X,
} from "lucide-react"
import { AssetFullDetail } from "@/components/AssetFullDetail"
import { useTheme } from "@/components/theme-provider"
import {
  ASM_SERVICES,
  TOPOLOGY_GRAPH_EDGES,
  TOPOLOGY_GRAPH_NODES,
  type AsmServiceRecord,
  type TopologyLayerNode,
} from "@/data/asmData"

const LAYER_ORDER: TopologyLayerNode["layer"][] = [
  "DOMAIN",
  "SUBDOMAIN",
  "WEB APPLICATION",
  "IP ADDRESS",
  "NAME SERVER",
  "MAIL SERVER",
]

const LAYER_LABEL: Record<TopologyLayerNode["layer"], string> = {
  DOMAIN: "Domain",
  SUBDOMAIN: "Subdomain",
  "WEB APPLICATION": "Web App",
  "IP ADDRESS": "IP Address",
  "NAME SERVER": "Name Server",
  "MAIL SERVER": "Mail Server",
}

const COLUMN_HEADERS = [
  { label: "DOMAINS", x: 110 },
  { label: "SUBDOMAINS", x: 350 },
  { label: "WEB APPS", x: 590 },
  { label: "IP ADDRESSES", x: 830 },
  { label: "SERVERS & INFRA", x: 1060 },
]

function getLayerColor(
  layer: TopologyLayerNode["layer"],
  isDark: boolean,
  isMono: boolean
) {
  if (isMono) {
    return isDark ? "#E4E4E7" : "#27272A"
  }
  switch (layer) {
    case "DOMAIN":
      return isDark ? "#38BDF8" : "#0284C7"
    case "SUBDOMAIN":
      return isDark ? "#818CF8" : "#4F46E5"
    case "WEB APPLICATION":
      return isDark ? "#34D399" : "#059669"
    case "IP ADDRESS":
      return isDark ? "#FBBF24" : "#D97706"
    case "NAME SERVER":
      return isDark ? "#C084FC" : "#7C3AED"
    case "MAIL SERVER":
      return isDark ? "#FB7185" : "#E11D48"
  }
}

function LayerIcon({
  layer,
  label,
  color,
}: {
  layer: TopologyLayerNode["layer"]
  label: string
  color: string
}) {
  const cls = "h-[20px] w-[20px]"
  const lower = label.toLowerCase()
  if (lower.includes("db") || lower.includes("postgres") || lower.includes("redis")) {
    return <Database className={cls} style={{ color }} />
  }
  if (lower.includes("s3") || lower.includes("aws") || lower.includes("cloud")) {
    return <Cloud className={cls} style={{ color }} />
  }
  switch (layer) {
    case "DOMAIN":
      return <Globe className={cls} style={{ color }} />
    case "SUBDOMAIN":
      return <Link2 className={cls} style={{ color }} />
    case "WEB APPLICATION":
      return <Monitor className={cls} style={{ color }} />
    case "IP ADDRESS":
      return <Network className={cls} style={{ color }} />
    case "MAIL SERVER":
      return <Mail className={cls} style={{ color }} />
    case "NAME SERVER":
    default:
      return <Server className={cls} style={{ color }} />
  }
}

function getStateDotColor(node: TopologyLayerNode): string {
  if (node.meta.toLowerCase().includes("no dns")) return "#64748B" // Gray: inactive/unresolved
  if (node.risk === "Critical") return "#22C55E" // Online active (ring highlights critical severity)
  if (node.risk === "High") return "#F59E0B" // Warning
  if (node.risk === "Medium") return "#22C55E" // Active
  return "#22C55E"
}

export function TopologyPanel() {
  const { resolvedTheme, colorTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const isMono = colorTheme === "mono"

  const [search, setSearch] = useState("")
  const [domainFilter, setDomainFilter] = useState("All")
  const [locked, setLocked] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [fullDetailAsset, setFullDetailAsset] = useState<AsmServiceRecord | null>(null)

  const [zoom, setZoom] = useState(0.84)
  const [pan, setPan] = useState({ x: 24, y: 36 })
  const dragRef = useRef<{ active: boolean; startX: number; startY: number }>({
    active: false,
    startX: 0,
    startY: 0,
  })

  const visibleNodes = useMemo(() => {
    const q = search.trim().toLowerCase()
    return TOPOLOGY_GRAPH_NODES.filter((n) => {
      if (domainFilter !== "All" && n.domain !== domainFilter) return false
      if (!q) return true
      return (
        n.label.toLowerCase().includes(q) ||
        n.meta.toLowerCase().includes(q) ||
        n.layer.toLowerCase().includes(q)
      )
    })
  }, [search, domainFilter])

  // Lay out nodes neatly into crisp vertical columns matching reference screenshot
  const positionedNodes = useMemo(() => {
    const byCol = new Map<number, TopologyLayerNode[]>()
    for (const node of visibleNodes) {
      const colIdx =
        node.layer === "DOMAIN"
          ? 0
          : node.layer === "SUBDOMAIN"
            ? 1
            : node.layer === "WEB APPLICATION"
              ? 2
              : node.layer === "IP ADDRESS"
                ? 3
                : 4
      const list = byCol.get(colIdx) ?? []
      list.push(node)
      byCol.set(colIdx, list)
    }

    const totalH = 740
    const placed: Array<TopologyLayerNode & { px: number; py: number }> = []
    for (const [colIdx, list] of byCol.entries()) {
      const colX = COLUMN_HEADERS[colIdx]?.x ?? 110
      const step = list.length === 1 ? 0 : Math.min(118, (totalH - 120) / Math.max(1, list.length - 1))
      const startY =
        list.length === 1
          ? totalH / 2
          : (totalH - step * (list.length - 1)) / 2
      list.forEach((n, idx) => {
        placed.push({
          ...n,
          px: colX,
          py: Math.round(startY + idx * step),
        })
      })
    }
    return placed
  }, [visibleNodes])

  const nodeById = useMemo(
    () => new Map(positionedNodes.map((n) => [n.id, n])),
    [positionedNodes]
  )

  const visibleIds = useMemo(
    () => new Set(positionedNodes.map((n) => n.id)),
    [positionedNodes]
  )

  const visibleEdges = useMemo(
    () =>
      TOPOLOGY_GRAPH_EDGES.filter(
        ([a, b]) => visibleIds.has(a) && visibleIds.has(b)
      ),
    [visibleIds]
  )

  const focusId = hoveredId ?? selectedId

  // Full upstream (start/root) to downstream (end/leaf) path tracing via BFS
  const activePath = useMemo(() => {
    if (!focusId) return null
    const nodes = new Set<string>([focusId])
    const edges = new Set<string>()

    // Walk upstream (parents -> root domain)
    const upQueue = [focusId]
    while (upQueue.length > 0) {
      const cur = upQueue.shift()!
      for (const [fromId, toId] of visibleEdges) {
        if (toId === cur) {
          edges.add(`${fromId}->${toId}`)
          if (!nodes.has(fromId)) {
            nodes.add(fromId)
            upQueue.push(fromId)
          }
        }
      }
    }

    // Walk downstream (children -> end IP/server)
    const downQueue = [focusId]
    while (downQueue.length > 0) {
      const cur = downQueue.shift()!
      for (const [fromId, toId] of visibleEdges) {
        if (fromId === cur) {
          edges.add(`${fromId}->${toId}`)
          if (!nodes.has(toId)) {
            nodes.add(toId)
            downQueue.push(toId)
          }
        }
      }
    }

    return { nodes, edges }
  }, [focusId, visibleEdges])

  const selectedNode = useMemo(
    () => TOPOLOGY_GRAPH_NODES.find((n) => n.id === selectedId) ?? null,
    [selectedId]
  )

  const selectedServiceMatch = useMemo(() => {
    if (!selectedNode) return null
    const clean = selectedNode.label.replace(/^https?:\/\//, "")
    return (
      ASM_SERVICES.find(
        (s) => s.host === clean || s.ip === clean || `${s.host}:${s.port}` === clean
      ) ??
      ASM_SERVICES.find((s) => s.domain === selectedNode.domain) ??
      null
    )
  }, [selectedNode])

  const relationships = useMemo(() => {
    if (!selectedNode) return []
    const byId = new Map(TOPOLOGY_GRAPH_NODES.map((n) => [n.id, n]))
    const out: Array<{
      id: string
      direction: "in" | "out"
      relation: string
      node: TopologyLayerNode
    }> = []

    const relLabel = (from: TopologyLayerNode, to: TopologyLayerNode) => {
      if (from.layer === "DOMAIN" && to.layer === "SUBDOMAIN") return "Subdomain"
      if (from.layer === "SUBDOMAIN" && to.layer === "WEB APPLICATION") return "Serves"
      if (from.layer === "WEB APPLICATION" && to.layer === "IP ADDRESS") return "Resolves to"
      if (from.layer === "DOMAIN" && to.layer === "NAME SERVER") return "Nameserver"
      if (from.layer === "DOMAIN" && to.layer === "MAIL SERVER") return "Mail route"
      return "Linked"
    }

    for (const [fromId, toId] of visibleEdges) {
      if (toId === selectedNode.id) {
        const fromNode = byId.get(fromId)
        if (fromNode) {
          out.push({
            id: `in-${fromId}`,
            direction: "in",
            relation: relLabel(fromNode, selectedNode),
            node: fromNode,
          })
        }
      } else if (fromId === selectedNode.id) {
        const toNode = byId.get(toId)
        if (toNode) {
          out.push({
            id: `out-${toId}`,
            direction: "out",
            relation: relLabel(selectedNode, toNode),
            node: toNode,
          })
        }
      }
    }
    return out
  }, [selectedNode, visibleEdges])

  if (fullDetailAsset) {
    return (
      <AssetFullDetail
        asset={fullDetailAsset}
        onBack={() => setFullDetailAsset(null)}
        onOpenScreenshot={() => {}}
      />
    )
  }

  const canvasW = 1190
  const canvasH = 780

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Top Bar */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-foreground">
            Attack Surface Topology
          </h1>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Animated attack surface topology tracing live paths from root domains to exposed infrastructure
          </p>
        </div>
        <span className="rounded-[4px] border border-border bg-card px-3 py-1 text-[11.5px] font-medium text-foreground">
          {positionedNodes.length} Nodes · {visibleEdges.length} Links
        </span>
      </div>

      <div
        className={
          fullscreen
            ? "fixed inset-4 z-50 flex flex-row overflow-hidden rounded-[8px] border border-border bg-card shadow-2xl"
            : "relative flex min-h-0 flex-1 flex-row overflow-hidden rounded-[8px] border border-border bg-card"
        }
      >
        {/* Dotted Interactive Canvas */}
        <div
          className="relative min-w-0 flex-1 overflow-hidden select-none"
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in srgb, var(--border) 70%, transparent) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
            cursor: locked ? "default" : "grab",
          }}
          onMouseDown={(e) => {
            if (locked) return
            if ((e.target as HTMLElement).closest("[data-topo-ui='true']")) return
            dragRef.current = {
              active: true,
              startX: e.clientX - pan.x,
              startY: e.clientY - pan.y,
            }
          }}
          onMouseMove={(e) => {
            if (!dragRef.current.active || locked) return
            setPan({
              x: e.clientX - dragRef.current.startX,
              y: e.clientY - dragRef.current.startY,
            })
          }}
          onMouseUp={() => {
            dragRef.current.active = false
          }}
          onMouseLeave={() => {
            dragRef.current.active = false
          }}
          onWheel={(e) => {
            if (locked) return
            const delta = e.deltaY < 0 ? 0.08 : -0.08
            setZoom((z) => Math.max(0.45, Math.min(1.6, Number((z + delta).toFixed(2)))))
          }}
        >
          {/* Top-Left Search + Domain Filter */}
          <div
            data-topo-ui="true"
            className="absolute top-3.5 left-3.5 z-20 flex flex-wrap items-center gap-2"
          >
            <div className="relative w-[195px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search node..."
                className="w-full rounded-[6px] border border-border bg-popover/95 py-[6px] pr-3 pl-8 text-[12px] text-foreground placeholder:text-muted-foreground backdrop-blur focus:border-primary focus:outline-none"
              />
            </div>

            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="rounded-[6px] border border-border bg-popover/95 px-2.5 py-[6px] text-[12px] text-foreground backdrop-blur focus:border-primary focus:outline-none"
            >
              <option value="All">All domains</option>
              <option value="acme-fin.com">acme-fin.com</option>
              <option value="paybridge-eu.io">paybridge-eu.io</option>
            </select>
          </div>

          {/* Top-Right Fullscreen Toggle */}
          <button
            type="button"
            data-topo-ui="true"
            onClick={() => setFullscreen((v) => !v)}
            aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen topology"}
            className="absolute top-3.5 right-3.5 z-20 rounded-[6px] border border-border bg-popover/95 p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {fullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          {/* Transformed Graph Stage */}
          <div
            className="origin-top-left"
            style={{
              width: `${canvasW}px`,
              height: `${canvasH}px`,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {/* Smooth Animated Curved Bezier Connections */}
            <svg
              viewBox={`0 0 ${canvasW} ${canvasH}`}
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <marker
                  id="topo-arrow"
                  viewBox="0 0 8 8"
                  refX="6"
                  refY="4"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path
                    d="M 1 1 L 7 4 L 1 7"
                    fill="none"
                    stroke={isDark ? "#52607A" : "#94A3B8"}
                    strokeWidth="1.4"
                  />
                </marker>
                <marker
                  id="topo-arrow-active"
                  viewBox="0 0 8 8"
                  refX="6"
                  refY="4"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path
                    d="M 1 1 L 7 4 L 1 7"
                    fill="none"
                    stroke={isDark ? "#7D9BFF" : "#3B5BFE"}
                    strokeWidth="1.6"
                  />
                </marker>
              </defs>
              {visibleEdges.map(([fromId, toId], idx) => {
                const a = nodeById.get(fromId)
                const b = nodeById.get(toId)
                if (!a || !b) return null
                const x1 = a.px + 28
                const y1 = a.py
                const x2 = b.px - 28
                const y2 = b.py
                const cx = (x1 + x2) / 2
                const isActive =
                  activePath !== null && activePath.edges.has(`${fromId}->${toId}`)
                const dimmed = activePath !== null && !isActive
                return (
                  <path
                    key={`e-${idx}-${fromId}-${toId}`}
                    d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={
                      isActive
                        ? isDark
                          ? "#7D9BFF"
                          : "#3B5BFE"
                        : isDark
                          ? "#475569"
                          : "#94A3B8"
                    }
                    strokeWidth={isActive ? 2.2 : 1.35}
                    opacity={dimmed ? 0.16 : isActive ? 0.95 : 0.7}
                    className={
                      isActive
                        ? "animate-vector-flow-fast"
                        : dimmed
                          ? ""
                          : "animate-vector-flow"
                    }
                    markerEnd={isActive ? "url(#topo-arrow-active)" : "url(#topo-arrow)"}
                  />
                )
              })}
            </svg>

            {/* Icon Nodes with Severity Rings & State Dots */}
            {positionedNodes.map((node) => {
              const color = getLayerColor(node.layer, isDark, isMono)
              const isSelected = selectedId === node.id
              const isOnPath = activePath !== null && activePath.nodes.has(node.id)
              const isDimmed = activePath !== null && !isOnPath
              const hasCriticalRing = node.risk === "Critical"
              const hasHighRing = node.risk === "High"
              const dotColor = getStateDotColor(node)
              const displayLabel = node.label.replace(/^https?:\/\//, "")

              const ringClass = isSelected
                ? "ring-2 ring-primary border-primary bg-primary/12 shadow-lg"
                : hasCriticalRing
                  ? isMono
                    ? "border-foreground/70 ring-1 ring-foreground/30 bg-card"
                    : "border-red-500/75 ring-1 ring-red-500/25 bg-red-500/[0.06]"
                  : hasHighRing
                    ? isMono
                      ? "border-foreground/45 bg-card"
                      : "border-amber-500/65 ring-1 ring-amber-500/20 bg-amber-500/[0.05]"
                    : "border-transparent bg-transparent hover:border-border hover:bg-muted/40"

              return (
                <button
                  key={node.id}
                  type="button"
                  data-topo-ui="true"
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                  onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                  style={{
                    left: `${node.px}px`,
                    top: `${node.py}px`,
                    opacity: isDimmed ? 0.28 : 1,
                  }}
                  className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 transition-opacity focus:outline-none"
                >
                  {/* Circular Icon Badge + Severity Ring + Top-Right State Dot */}
                  <span
                    className={`relative flex h-[48px] w-[48px] items-center justify-center rounded-full border-[1.5px] transition-all duration-150 group-hover:scale-105 ${ringClass}`}
                  >
                    <LayerIcon layer={node.layer} label={node.label} color={color} />
                    <span
                      title={
                        node.meta.toLowerCase().includes("no dns")
                          ? "Unresolved / Inactive"
                          : node.risk === "High"
                            ? "Warning"
                            : "Online"
                      }
                      className="absolute top-[2px] right-[2px] h-[9px] w-[9px] rounded-full border-[1.5px] border-card"
                      style={{ backgroundColor: dotColor }}
                    />
                  </span>

                  {/* Concise Label Underneath */}
                  <span
                    className={`max-w-[144px] truncate rounded px-1 text-[11px] leading-tight transition-colors ${
                      isSelected
                        ? "font-semibold text-foreground"
                        : "font-medium text-foreground/85 group-hover:text-foreground"
                    }`}
                  >
                    {displayLabel}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Bottom-Left Zoom / Reset / Lock Controls */}
          <div
            data-topo-ui="true"
            className="absolute bottom-3.5 left-3.5 z-20 flex flex-col overflow-hidden rounded-[6px] border border-border bg-popover/95 shadow-xs"
          >
            <button
              type="button"
              title="Zoom in"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
              className="border-b border-border p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Zoom out"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
              className="border-b border-border p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Reset view"
              aria-label="Reset view"
              onClick={() => {
                setZoom(0.84)
                setPan({ x: 24, y: 36 })
              }}
              className="border-b border-border p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title={locked ? "Unlock canvas" : "Lock canvas"}
              aria-label={locked ? "Unlock canvas" : "Lock canvas"}
              onClick={() => setLocked((v) => !v)}
              className={`p-2 transition-colors hover:bg-accent ${
                locked ? "text-destructive" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {locked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Unlock className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Bottom-Right Compact Legend */}
          <div
            data-topo-ui="true"
            className="absolute right-3.5 bottom-3.5 z-20 hidden rounded-[8px] border border-border bg-popover/95 px-3 py-2 shadow-xs backdrop-blur sm:block"
          >
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10.5px] text-muted-foreground">
              {LAYER_ORDER.map((layer) => (
                <div key={layer} className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: getLayerColor(layer, isDark, isMono) }}
                  />
                  <span className="whitespace-nowrap">{LAYER_LABEL[layer]}</span>
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex items-center gap-3 border-t border-border pt-1.5 text-[10px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full border border-red-500 bg-red-500/20" />
                Critical ring
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                Online
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                Warn
              </span>
            </div>
          </div>
        </div>

        {/* Docked Right-Side Node Details Panel */}
        {selectedNode && (
          <aside
            aria-label={`Node details for ${selectedNode.label}`}
            className="flex h-full w-[300px] shrink-0 flex-col border-l border-border bg-card text-foreground sm:w-[320px]"
          >
            <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border px-4 py-3.5">
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  {selectedNode.layer}
                </div>
                <div className="mt-0.5 truncate text-[14px] font-semibold text-foreground">
                  {selectedNode.label}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close node details"
                onClick={() => setSelectedId(null)}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-[12.5px]">
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">Last seen</span>
                <span className="font-medium tabular-nums text-foreground">
                  {selectedServiceMatch?.time ?? "Dec 11, 2026 04:15 AM"}
                </span>
              </div>

              <div>
                <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  DNS Records
                </div>
                <div className="mt-2 space-y-1.5">
                  {selectedServiceMatch ? (
                    <div className="flex items-center gap-4">
                      <span className="w-8 font-mono text-[11px] font-semibold text-muted-foreground">
                        {selectedServiceMatch.dnsType}
                      </span>
                      <span className="truncate font-medium tabular-nums text-foreground">
                        {selectedServiceMatch.dnsValue}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[12px] text-muted-foreground">
                      {selectedNode.meta}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Relationships
                </div>
                <div className="mt-2 space-y-2">
                  {relationships.length > 0 ? (
                    relationships.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => setSelectedId(rel.node.id)}
                        className="flex w-full flex-col rounded-[8px] border border-border bg-muted/25 px-3 py-2.5 text-left transition-colors hover:border-primary/60 hover:bg-accent/50"
                      >
                        <span className="text-[11px] text-muted-foreground">
                          {rel.direction === "in"
                            ? `← ${rel.relation} · ${LAYER_LABEL[rel.node.layer]}`
                            : `${rel.relation} → · ${LAYER_LABEL[rel.node.layer]}`}
                        </span>
                        <span className="mt-0.5 truncate text-[12.5px] font-semibold text-foreground">
                          {rel.node.label}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="text-[12px] text-muted-foreground">
                      No linked nodes in current filter.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end border-t border-border bg-card px-4 py-3">
              <button
                type="button"
                disabled={!selectedServiceMatch}
                onClick={() => {
                  if (selectedServiceMatch) {
                    setFullDetailAsset(selectedServiceMatch)
                  }
                }}
                className="inline-flex items-center justify-center rounded-[6px] bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Asset details
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
