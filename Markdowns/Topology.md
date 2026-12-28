# Topology Page

## Dependencies
```bash
npm install lucide-react @base-ui/react clsx tailwind-merge
```

## Files to Copy
- `src/components/TopologyPanel.tsx`
- `src/components/topologyHierarchy.ts`
- `src/components/TechIcon.tsx`
- `src/components/theme-provider.tsx`
- `src/components/ui/select-dropdown.tsx`
- `src/components/ui/dropdown-menu.tsx`
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- `TOPOLOGY_GRAPH_NODES`, `TOPOLOGY_GRAPH_EDGES`, `ASM_SERVICES` in `src/data/asmData.ts`

## Key Sections
- 4-tier hierarchy: Domain → Subdomain/Host → IP → Service/Port
- Click-to-expand/collapse subtrees (`expandedNodeIds` separated from `nodeOffsets`)
- Left vertical rail (`Expand`, `Collapse`, `Hierarchy`, `Clusters`, `Organic`)
- Right vertical rail (`Full`, `In`, `Out`, `Reset`, `Lock`)
- Find Node search with auto-expand & recenter + docked details panel + Asset details modal

## Code Paste Area

### `src/components/TopologyPanel.tsx`
```tsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Cloud,
  Database,
  GitBranch,
  Globe,
  Link2,
  Lock,
  Mail,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Network,
  Orbit,
  Plus,
  RotateCcw,
  Search,
  Server,
  Sparkles,
  Unlock,
  X,
} from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { TechIcon } from "@/components/TechIcon"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import { ASM_SERVICES, type TopologyLayerNode } from "@/data/asmData"
import {
  buildHierarchyGraph,
  computeLayoutPositions,
  getAncestorIds,
  getVisibleSubtree,
  type HierarchyNode,
  type TopologyLayoutMode,
} from "@/components/topologyHierarchy"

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
  "WEB APPLICATION": "Service / Port",
  "IP ADDRESS": "IP Address",
  "NAME SERVER": "Name Server",
  "MAIL SERVER": "Mail Server",
}

const LAYOUT_OPTIONS: Array<{
  id: TopologyLayoutMode
  label: string
  icon: typeof GitBranch
}> = [
  { id: "hierarchy", label: "Hierarchy", icon: GitBranch },
  { id: "clusters", label: "Clusters", icon: Orbit },
  { id: "organic", label: "Organic", icon: Sparkles },
]

function getLayerColor(
  layer: TopologyLayerNode["layer"],
  isDark: boolean
) {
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

// High-contrast hand cursors for light theme (visible over pure white canvas & borders)
const LIGHT_GRAB_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#ffffff" d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path fill="#ffffff" d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path fill="#ffffff" d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path fill="#ffffff" d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>`
)}") 12 12, grab`

const LIGHT_GRABBING_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#0f172a" d="M18 11.5V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1.4"/><path fill="#0f172a" d="M14 10V8a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path fill="#0f172a" d="M10 9.9V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v5"/><path fill="#0f172a" d="M6 14a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path fill="#0f172a" d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8 2 2 0 1 1 4 0"/></svg>`
)}") 12 12, grabbing`

const CANVAS_W = 1320
const CANVAS_H = 860

export function TopologyPanel() {
  const { resolvedTheme, colorTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const isMono = colorTheme === "mono"

  // Build normalized 4-tier hierarchy graph once from flat asset/service data
  const graph = useMemo(() => buildHierarchyGraph(), [])

  // State separated cleanly: expansion tree state vs manual node coordinate offsets
  const [expandedNodeIds, setExpandedNodeIds] = useState<Set<string>>(
    () => new Set(graph.rootIds)
  )
  const [nodeOffsets, setNodeOffsets] = useState<Record<string, { x: number; y: number }>>({})
  const [layoutMode, setLayoutMode] = useState<TopologyLayoutMode>("hierarchy")

  const [search, setSearch] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)
  const [domainFilter, setDomainFilter] = useState("All")
  const [locked, setLocked] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [assetModalOpen, setAssetModalOpen] = useState(false)

  useEffect(() => {
    if (!assetModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAssetModalOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [assetModalOpen])

  const [zoom, setZoom] = useState(0.82)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null)

  const panDragRef = useRef<{ active: boolean; startX: number; startY: number }>({
    active: false,
    startX: 0,
    startY: 0,
  })
  const nodeDragRef = useRef<{
    id: string | null
    startClientX: number
    startClientY: number
    origOffsetX: number
    origOffsetY: number
    moved: boolean
  }>({
    id: null,
    startClientX: 0,
    startClientY: 0,
    origOffsetX: 0,
    origOffsetY: 0,
    moved: false,
  })

  // Visibility strictly follows expandedNodeIds from roots downward
  const { visibleIds, visibleNodes, visibleEdges } = useMemo(
    () => getVisibleSubtree(graph, expandedNodeIds, domainFilter),
    [graph, expandedNodeIds, domainFilter]
  )

  // Compute deterministic layout positions for active visible subtree
  const layoutPositions = useMemo(
    () =>
      computeLayoutPositions(
        graph,
        visibleIds,
        visibleNodes,
        visibleEdges,
        layoutMode,
        CANVAS_W,
        CANVAS_H
      ),
    [graph, visibleIds, visibleNodes, visibleEdges, layoutMode]
  )

  // Combine layout positions with manual user drag offsets (preserved across toggles)
  const positionedNodes = useMemo(
    () =>
      visibleNodes.map((n) => {
        const base = layoutPositions.get(n.id) ?? { x: CANVAS_W / 2, y: CANVAS_H / 2 }
        const off = nodeOffsets[n.id] ?? { x: 0, y: 0 }
        return {
          ...n,
          px: base.x + off.x,
          py: base.y + off.y,
        }
      }),
    [visibleNodes, layoutPositions, nodeOffsets]
  )

  const nodeById = useMemo(
    () => new Map(positionedNodes.map((n) => [n.id, n])),
    [positionedNodes]
  )

  // Live "Find Node" matches across the entire 4-tier hierarchy (including collapsed nodes)
  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return graph.allNodes
      .filter((n) => {
        if (domainFilter !== "All" && n.domain !== domainFilter) return false
        return (
          n.label.toLowerCase().includes(q) ||
          n.meta.toLowerCase().includes(q) ||
          n.layer.toLowerCase().includes(q)
        )
      })
      .slice(0, 8)
  }, [graph.allNodes, search, domainFilter])

  const handleToggleExpand = useCallback((nodeId: string) => {
    setExpandedNodeIds((prev) => {
      const next = new Set(prev)
      if (next.has(nodeId)) {
        next.delete(nodeId)
      } else {
        next.add(nodeId)
      }
      return next
    })
  }, [])

  const handleExpandAll = useCallback(() => {
    const expandable = graph.allNodes
      .filter((n) => n.childIds.length > 0)
      .map((n) => n.id)
    setExpandedNodeIds(new Set(expandable))
  }, [graph.allNodes])

  const handleCollapseAll = useCallback(() => {
    setExpandedNodeIds(new Set())
    setSelectedId(null)
    setPan({ x: 0, y: 0 })
    setZoom(0.85)
  }, [])

  const handleResetView = useCallback(() => {
    setZoom(0.82)
    setPan({ x: 0, y: 0 })
    setNodeOffsets({})
  }, [])

  const handleFocusNode = useCallback(
    (node: HierarchyNode) => {
      // Auto-expand all ancestors so the target node & its path become visible
      const ancestors = getAncestorIds(graph, node.id)
      const nextExpanded = new Set(expandedNodeIds)
      for (const aid of ancestors) nextExpanded.add(aid)
      setExpandedNodeIds(nextExpanded)
      setSelectedId(node.id)
      setSearch(node.label.replace(/^https?:\/\//, ""))
      setSearchOpen(false)

      // Compute fresh target position and smoothly recenter camera on it
      const nextSubtree = getVisibleSubtree(graph, nextExpanded, domainFilter)
      const nextPositions = computeLayoutPositions(
        graph,
        nextSubtree.visibleIds,
        nextSubtree.visibleNodes,
        nextSubtree.visibleEdges,
        layoutMode,
        CANVAS_W,
        CANVAS_H
      )
      const targetPos = nextPositions.get(node.id)
      if (targetPos) {
        const off = nodeOffsets[node.id] ?? { x: 0, y: 0 }
        const tx = targetPos.x + off.x
        const ty = targetPos.y + off.y
        setZoom((z) => Math.max(z, 0.88))
        setPan({
          x: Math.round((CANVAS_W / 2 - tx) * Math.max(zoom, 0.88)),
          y: Math.round((CANVAS_H / 2 - ty) * Math.max(zoom, 0.88)),
        })
      }
    },
    [graph, expandedNodeIds, domainFilter, layoutMode, nodeOffsets, zoom]
  )

  const focusId = hoveredId ?? selectedId

  // Full upstream/downstream path tracing inside the visible subtree
  const activePath = useMemo(() => {
    if (!focusId) return null
    const nodes = new Set<string>([focusId])
    const edges = new Set<string>()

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
    () => (selectedId ? graph.nodesById.get(selectedId) ?? null : null),
    [graph.nodesById, selectedId]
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
    const out: Array<{
      id: string
      direction: "in" | "out"
      relation: string
      node: HierarchyNode
    }> = []

    const relLabel = (from: HierarchyNode, to: HierarchyNode) => {
      if (from.level === 1 && to.level === 2) {
        if (to.layer === "NAME SERVER") return "Nameserver"
        if (to.layer === "MAIL SERVER") return "Mail route"
        return "Subdomain"
      }
      if (from.level === 2 && to.level === 3) return "Resolves to"
      if (from.level === 3 && to.level === 4) return "Exposes port"
      if (from.level === 2 && to.level === 4) return "Service"
      return "Linked"
    }

    for (const [fromId, toId] of graph.edges) {
      if (toId === selectedNode.id) {
        const fromNode = graph.nodesById.get(fromId)
        if (fromNode) {
          out.push({
            id: `in-${fromId}`,
            direction: "in",
            relation: relLabel(fromNode, selectedNode),
            node: fromNode,
          })
        }
      } else if (fromId === selectedNode.id) {
        const toNode = graph.nodesById.get(toId)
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
  }, [selectedNode, graph])

  const selectedSecurityScore = useMemo(() => {
    if (!selectedNode) return 0
    switch (selectedNode.risk) {
      case "Critical":
        return 42
      case "High":
        return 64
      case "Medium":
        return 78
      case "Clean":
      default:
        return 94
    }
  }, [selectedNode])

  const selectedInterfaces = useMemo(() => {
    if (!selectedNode) return []
    if (selectedNode.level === 1) return ["edge-dns-gw", "primary-mx-relay"]
    if (selectedNode.level === 2) return ["edge-tls-gw", "internal-mesh-01"]
    if (selectedNode.level === 3) return ["eth0-public", "wg-backbone-0"]
    return ["alb-ingress-01", "waf-proxy-edge"]
  }, [selectedNode])

  const selectedIpAddress = useMemo(() => {
    if (!selectedNode) return "—"
    if (selectedNode.layer === "IP ADDRESS") return selectedNode.label
    if (selectedServiceMatch?.ip) return selectedServiceMatch.ip
    const connectedIp = relationships.find((r) => r.node.layer === "IP ADDRESS")
    if (connectedIp) return connectedIp.node.label
    return "198.51.100.14"
  }, [selectedNode, selectedServiceMatch, relationships])

  const selectedIsUnresolved = useMemo(
    () => selectedNode?.meta.toLowerCase().includes("no dns") ?? false,
    [selectedNode]
  )

  const activeLayers = useMemo(() => {
    const present = new Set(positionedNodes.map((n) => n.layer))
    return LAYER_ORDER.filter((l) => present.has(l))
  }, [positionedNodes])

  const criticalCount = useMemo(
    () => positionedNodes.filter((n) => n.risk === "Critical").length,
    [positionedNodes]
  )

  const highCount = useMemo(
    () => positionedNodes.filter((n) => n.risk === "High").length,
    [positionedNodes]
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Top Bar */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-foreground">
            Attack Surface Topology
          </h1>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Click any parent node to expand or collapse its subtree · 4-tier hierarchy from domains to open services
          </p>
        </div>
        <div className="flex items-center gap-2">
          {criticalCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-red-500/45 bg-red-500/12 px-2.5 py-1 text-[11.5px] font-medium text-red-600 dark:text-red-400">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-red-500" />
              {criticalCount} Critical
            </span>
          )}
          <span className="rounded-[4px] border border-border bg-card px-3 py-1 text-[11.5px] font-medium text-foreground">
            {positionedNodes.length}/{graph.allNodes.length} Nodes · {visibleEdges.length} Links
          </span>
        </div>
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
            cursor: locked
              ? "default"
              : isDark
                ? isDragging || draggingNodeId
                  ? "grabbing"
                  : "grab"
                : isDragging || draggingNodeId
                  ? LIGHT_GRABBING_CURSOR
                  : LIGHT_GRAB_CURSOR,
          }}
          onMouseDown={(e) => {
            if (locked) return
            if ((e.target as HTMLElement).closest("[data-topo-ui='true']")) return
            setSearchOpen(false)
            panDragRef.current = {
              active: true,
              startX: e.clientX - pan.x,
              startY: e.clientY - pan.y,
            }
            setIsDragging(true)
          }}
          onMouseMove={(e) => {
            if (locked) return
            if (nodeDragRef.current.id) {
              const dx = (e.clientX - nodeDragRef.current.startClientX) / zoom
              const dy = (e.clientY - nodeDragRef.current.startClientY) / zoom
              if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                nodeDragRef.current.moved = true
              }
              const id = nodeDragRef.current.id
              setNodeOffsets((prev) => ({
                ...prev,
                [id]: {
                  x: Math.round(nodeDragRef.current.origOffsetX + dx),
                  y: Math.round(nodeDragRef.current.origOffsetY + dy),
                },
              }))
              return
            }
            if (!panDragRef.current.active) return
            setPan({
              x: e.clientX - panDragRef.current.startX,
              y: e.clientY - panDragRef.current.startY,
            })
          }}
          onMouseUp={() => {
            panDragRef.current.active = false
            nodeDragRef.current.id = null
            setIsDragging(false)
            setDraggingNodeId(null)
          }}
          onMouseLeave={() => {
            panDragRef.current.active = false
            nodeDragRef.current.id = null
            setIsDragging(false)
            setDraggingNodeId(null)
          }}
          onWheel={(e) => {
            if (locked) return
            const delta = e.deltaY < 0 ? 0.08 : -0.08
            setZoom((z) => Math.max(0.35, Math.min(1.8, Number((z + delta).toFixed(2)))))
          }}
        >
          {/* Top-Left Search + Domain Filter */}
          <div
            data-topo-ui="true"
            className="absolute top-3.5 left-3.5 z-20 flex flex-wrap items-center gap-2"
          >
            {/* Find Node Search with Auto-Expand Dropdown */}
            <div className="relative w-[205px]">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setSearchOpen(true)
                }}
                placeholder="Find node..."
                className="w-full rounded-[6px] border border-border bg-popover/95 py-[6px] pr-7 pl-8 text-[12px] text-foreground placeholder:text-muted-foreground backdrop-blur focus:border-primary focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("")
                    setSearchOpen(false)
                  }}
                  className="absolute top-1/2 right-2 z-10 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
              {searchOpen && search.trim().length > 0 && (
                <div className="absolute left-0 mt-1.5 w-[270px] overflow-hidden rounded-[8px] border border-border bg-popover shadow-xl">
                  {searchMatches.length === 0 ? (
                    <div className="px-3 py-2.5 text-[11.5px] text-muted-foreground">
                      No matching nodes
                    </div>
                  ) : (
                    <div className="max-h-[240px] overflow-y-auto p-1">
                      {searchMatches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleFocusNode(m)}
                          className="flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[12px] transition-colors hover:bg-accent"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-foreground">
                              {m.label.replace(/^https?:\/\//, "")}
                            </div>
                            <div className="truncate text-[10.5px] text-muted-foreground">
                              L{m.level} · {LAYER_LABEL[m.layer]}
                            </div>
                          </div>
                          {!visibleIds.has(m.id) && (
                            <span className="shrink-0 rounded border border-border bg-muted/60 px-1.5 py-[1px] text-[9.5px] text-muted-foreground">
                              Reveal
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <SelectDropdown
              value={domainFilter}
              onValueChange={(val) => {
                setDomainFilter(val)
                setPan({ x: 0, y: 0 })
              }}
              ariaLabel="Filter by domain"
              className="bg-popover/95 backdrop-blur"
              options={[
                { value: "All", label: "All domains" },
                ...graph.domainIds.map((d) => ({ value: d, label: d })),
              ]}
            />
          </div>

          {/* Left Side Vertical Action Rail: Expand/Collapse + Layout Modes */}
          <div
            data-topo-ui="true"
            className="absolute top-1/2 left-3 z-20 flex -translate-y-1/2 flex-col items-stretch overflow-hidden rounded-[8px] border border-border bg-popover/95 shadow-xs backdrop-blur"
          >
            <button
              type="button"
              title="Expand all nodes"
              aria-label="Expand all nodes"
              onClick={handleExpandAll}
              className="flex w-[58px] flex-col items-center gap-0.5 border-b border-border px-1.5 py-2 text-[9.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ChevronsUpDown className="h-3.5 w-3.5" />
              <span>Expand</span>
            </button>
            <button
              type="button"
              title="Collapse all branches"
              aria-label="Collapse all branches"
              onClick={handleCollapseAll}
              className="flex w-[58px] flex-col items-center gap-0.5 border-b border-border px-1.5 py-2 text-[9.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ChevronsDownUp className="h-3.5 w-3.5" />
              <span>Collapse</span>
            </button>

            {LAYOUT_OPTIONS.map(({ id, label, icon: Icon }, idx) => {
              const active = layoutMode === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  title={`${label} layout`}
                  onClick={() => {
                    setLayoutMode(id)
                    setNodeOffsets({})
                    setPan({ x: 0, y: 0 })
                  }}
                  className={`flex w-[58px] flex-col items-center gap-0.5 px-1.5 py-2 text-[9.5px] font-medium transition-colors ${
                    idx < LAYOUT_OPTIONS.length - 1 ? "border-b border-border" : ""
                  } ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>

          {/* Right Side Vertical Control Rail: Fullscreen, Zoom, Reset, Lock */}
          <div
            data-topo-ui="true"
            className="absolute top-1/2 right-3 z-20 flex -translate-y-1/2 flex-col items-stretch overflow-hidden rounded-[8px] border border-border bg-popover/95 shadow-xs backdrop-blur"
          >
            <button
              type="button"
              onClick={() => setFullscreen((v) => !v)}
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen topology"}
              title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="flex w-[54px] flex-col items-center gap-0.5 border-b border-border px-1.5 py-2 text-[9.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {fullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span>{fullscreen ? "Exit" : "Full"}</span>
            </button>
            <button
              type="button"
              title="Zoom in"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(2))))}
              className="flex w-[54px] flex-col items-center gap-0.5 border-b border-border px-1.5 py-2 text-[9.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>In</span>
            </button>
            <button
              type="button"
              title="Zoom out"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.28, Number((z - 0.1).toFixed(2))))}
              className="flex w-[54px] flex-col items-center gap-0.5 border-b border-border px-1.5 py-2 text-[9.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Minus className="h-3.5 w-3.5" />
              <span>Out</span>
            </button>
            <button
              type="button"
              title="Reset view"
              aria-label="Reset view"
              onClick={handleResetView}
              className="flex w-[54px] flex-col items-center gap-0.5 border-b border-border px-1.5 py-2 text-[9.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              title={locked ? "Unlock nodes & canvas" : "Lock nodes & canvas"}
              aria-label={locked ? "Unlock nodes & canvas" : "Lock nodes & canvas"}
              onClick={() => setLocked((v) => !v)}
              className={`flex w-[54px] flex-col items-center gap-0.5 px-1.5 py-2 text-[9.5px] font-medium transition-colors hover:bg-accent ${
                locked ? "text-destructive" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {locked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Unlock className="h-3.5 w-3.5" />
              )}
              <span>{locked ? "Locked" : "Lock"}</span>
            </button>
          </div>

          {/* Transformed Graph Stage (always centered around canvas middle) */}
          <div
            className="absolute top-1/2 left-1/2 origin-center"
            style={{
              width: `${CANVAS_W}px`,
              height: `${CANVAS_H}px`,
              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})`,
            }}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("[data-topo-ui='true']")) return
              setSelectedId(null)
              setSearchOpen(false)
            }}
          >
            {/* Smooth Animated Curved Bezier Connections (overflow-visible prevents clipping expanded trees) */}
            <svg
              viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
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
                <marker
                  id="topo-arrow-critical"
                  viewBox="0 0 8 8"
                  refX="6"
                  refY="4"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto"
                >
                  <path
                    d="M 1 1 L 7 4 L 1 7"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="1.8"
                  />
                </marker>
              </defs>
              {visibleEdges.map(([fromId, toId], idx) => {
                const a = nodeById.get(fromId)
                const b = nodeById.get(toId)
                if (!a || !b) return null
                const x1 = a.px
                const y1 = a.py
                const angle = Math.atan2(b.py - a.py, b.px - a.px)
                const x2 = layoutMode === "hierarchy" ? b.px - 28 : b.px - Math.cos(angle) * 28
                const y2 = layoutMode === "hierarchy" ? b.py : b.py - Math.sin(angle) * 28
                const cx = (x1 + x2) / 2
                const d =
                  layoutMode === "hierarchy"
                    ? `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`
                    : `M ${x1} ${y1} L ${x2} ${y2}`
                const isActive =
                  activePath !== null && activePath.edges.has(`${fromId}->${toId}`)
                const isCritical = a.risk === "Critical" || b.risk === "Critical"
                const dimmed = activePath !== null && !isActive

                if (isCritical) {
                  return (
                    <g key={`e-${idx}-${fromId}-${toId}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth={isActive ? 6.5 : 5}
                        strokeLinecap="round"
                        opacity={dimmed ? 0.1 : isActive ? 0.45 : 0.32}
                        className="animate-pulse"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth={isActive ? 2.8 : 2.2}
                        opacity={dimmed ? 0.28 : 1}
                        className="animate-vector-flow-fast"
                        markerEnd="url(#topo-arrow-critical)"
                      />
                    </g>
                  )
                }

                return (
                  <path
                    key={`e-${idx}-${fromId}-${toId}`}
                    d={d}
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

            {/* Icon Nodes with Opaque Unfilled Surface, High-Visibility Outer Rings & Expand/Collapse */}
            {positionedNodes.map((node) => {
              const layerColor = getLayerColor(node.layer, isDark)
              const isSelected = selectedId === node.id
              const isOnPath = activePath !== null && activePath.nodes.has(node.id)
              const isDimmed = activePath !== null && !isOnPath
              const hasCriticalRing = node.risk === "Critical"
              const hasHighRing = node.risk === "High"
              const displayLabel = node.label.replace(/^https?:\/\//, "")
              const hasChildren = node.childIds.length > 0
              const isExpanded = expandedNodeIds.has(node.id)

              const ringColor = hasCriticalRing
                ? "#ef4444"
                : hasHighRing
                  ? "#f59e0b"
                  : isSelected
                    ? "var(--primary)"
                    : layerColor

              const ringStyle = {
                backgroundColor: "var(--card)",
                borderColor: ringColor,
                borderWidth: hasCriticalRing || hasHighRing || isSelected ? "2.5px" : "2px",
                boxShadow: isSelected
                  ? `0 0 0 4px color-mix(in srgb, var(--primary) 30%, transparent), 0 0 0 1px ${ringColor}`
                  : hasCriticalRing
                    ? "0 0 0 3px rgba(239, 68, 68, 0.28)"
                    : hasHighRing
                      ? "0 0 0 2.5px rgba(245, 158, 11, 0.22)"
                      : undefined,
              }

              const iconColor = isMono
                ? isDark
                  ? "#F4F4F5"
                  : "#09090B"
                : hasCriticalRing
                  ? "#ef4444"
                  : hasHighRing
                    ? "#f59e0b"
                    : layerColor

              return (
                <button
                  key={node.id}
                  type="button"
                  data-topo-ui="true"
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                  onMouseDown={(e) => {
                    if (locked || e.button !== 0) return
                    e.stopPropagation()
                    const off = nodeOffsets[node.id] ?? { x: 0, y: 0 }
                    nodeDragRef.current = {
                      id: node.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origOffsetX: off.x,
                      origOffsetY: off.y,
                      moved: false,
                    }
                    setDraggingNodeId(node.id)
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (nodeDragRef.current.moved) {
                      nodeDragRef.current.moved = false
                      return
                    }
                    setSelectedId(node.id)
                    if (hasChildren) {
                      handleToggleExpand(node.id)
                    }
                  }}
                  style={{
                    left: `${node.px}px`,
                    top: `${node.py}px`,
                    opacity: isDimmed ? 0.28 : 1,
                  }}
                  className={`group absolute flex h-[50px] w-[50px] -translate-x-1/2 -translate-y-1/2 items-center justify-center focus:outline-none ${
                    draggingNodeId === node.id
                      ? ""
                      : "transition-[left,top,opacity] duration-300 ease-out"
                  }`}
                >
                  {/* Solid Opaque Unfilled Circle with High-Visibility Outer Ring */}
                  <span
                    style={ringStyle}
                    className="relative flex h-[50px] w-[50px] items-center justify-center rounded-full border-solid transition-transform duration-150 group-hover:scale-110"
                  >
                    <LayerIcon
                      layer={node.layer}
                      label={node.label}
                      color={iconColor}
                    />

                    {/* Subtle Expand / Collapse indicator badge on parent nodes */}
                    {hasChildren && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-1.5 -bottom-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-border bg-card px-1 text-[9.5px] leading-none font-semibold text-foreground shadow-xs"
                      >
                        {isExpanded ? "−" : `+${node.childIds.length}`}
                      </span>
                    )}
                  </span>

                  {/* Concise Label Underneath with opaque backing so names never clash over lines */}
                  <span
                    title={displayLabel}
                    className={`pointer-events-none absolute top-full left-1/2 z-10 mt-1.5 max-w-[138px] -translate-x-1/2 truncate rounded border px-1.5 py-[1px] text-[10.5px] leading-tight whitespace-nowrap shadow-xs transition-colors ${
                      isSelected
                        ? "border-primary/40 bg-card font-semibold text-foreground"
                        : hasCriticalRing && !isMono
                          ? "border-red-500/35 bg-card/95 font-semibold text-red-600 dark:text-red-400"
                          : "border-border/60 bg-card/90 font-medium text-foreground/90 group-hover:text-foreground"
                    }`}
                  >
                    {displayLabel}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Bottom-Right Compact Legend (only shows items currently in use) */}
          {(activeLayers.length > 0 || criticalCount > 0 || highCount > 0) && (
            <div
              data-topo-ui="true"
              className="absolute right-3.5 bottom-3.5 z-20 hidden rounded-[8px] border border-border bg-popover/95 px-3 py-2 shadow-xs backdrop-blur sm:block"
            >
              {activeLayers.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10.5px] text-muted-foreground">
                  {activeLayers.map((layer) => (
                    <div key={layer} className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: getLayerColor(layer, isDark) }}
                      />
                      <span className="whitespace-nowrap">{LAYER_LABEL[layer]}</span>
                    </div>
                  ))}
                </div>
              )}
              {(criticalCount > 0 || highCount > 0) && (
                <div
                  className={`flex items-center gap-3 text-[10.5px] text-muted-foreground ${
                    activeLayers.length > 0 ? "mt-1.5 border-t border-border pt-1.5" : ""
                  }`}
                >
                  {criticalCount > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-[3px] border-2"
                        style={{
                          borderColor: "#ef4444",
                          backgroundColor: "rgba(239, 68, 68, 0.16)",
                        }}
                      />
                      Critical ({criticalCount})
                    </span>
                  )}
                  {highCount > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-[3px] border-2"
                        style={{
                          borderColor: "#f59e0b",
                          backgroundColor: "rgba(245, 158, 11, 0.16)",
                        }}
                      />
                      High ({highCount})
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Docked Right-Side Node Details Panel */}
        {selectedNode && (
          <aside
            aria-label={`Node details for ${selectedNode.label}`}
            className="flex h-full w-[310px] shrink-0 flex-col border-l border-border bg-card text-foreground sm:w-[330px]"
          >
            {/* Header with Layer Icon Box + Title + Subtitle */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-border bg-muted/40">
                  <LayerIcon
                    layer={selectedNode.layer}
                    label={selectedNode.label}
                    color={
                      isMono
                        ? isDark
                          ? "#F4F4F5"
                          : "#09090B"
                        : getLayerColor(selectedNode.layer, isDark)
                    }
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-semibold text-foreground">
                    {selectedNode.label}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                    Level {selectedNode.level} · {LAYER_LABEL[selectedNode.layer]}
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close node details"
                onClick={() => {
                  setAssetModalOpen(false)
                  setSelectedId(null)
                }}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Detail Sections */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-[12.5px]">
              {/* ASSET INFORMATION */}
              <div>
                <div className="mb-2 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Asset Information
                </div>
                <div className="space-y-2.5 rounded-[8px] border border-border bg-muted/20 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Criticality</span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        selectedNode.risk === "Critical"
                          ? "border-red-500/50 bg-red-500/15 text-red-600 dark:text-red-400"
                          : selectedNode.risk === "High"
                            ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            : selectedNode.risk === "Medium"
                              ? "border-yellow-500/50 bg-yellow-500/15 text-yellow-700 dark:text-yellow-400"
                              : "border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {selectedNode.risk === "Clean" ? "Low" : selectedNode.risk ?? "Low"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Status</span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        selectedIsUnresolved
                          ? "border-border bg-muted/60 text-muted-foreground"
                          : "border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {selectedIsUnresolved ? "Unresolved" : "Active"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Subtree</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {selectedNode.childIds.length > 0
                        ? `${selectedNode.childIds.length} direct · ${selectedNode.descendantCount} total`
                        : "Leaf node"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-muted-foreground">Security Score</span>
                    <div className="flex flex-1 items-center justify-end gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${selectedSecurityScore}%`,
                            backgroundColor:
                              selectedSecurityScore < 50
                                ? "#ef4444"
                                : selectedSecurityScore < 75
                                  ? "#f59e0b"
                                  : "var(--primary)",
                          }}
                        />
                      </div>
                      <span className="w-6 text-right font-semibold tabular-nums text-foreground">
                        {selectedSecurityScore}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* NETWORK INFORMATION */}
              <div>
                <div className="mb-2 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Network Information
                </div>
                <div className="rounded-[8px] border border-border bg-muted/20 p-3.5">
                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <span className="text-muted-foreground">IP Address</span>
                    <span className="font-mono text-[12px] font-medium tabular-nums text-foreground">
                      {selectedIpAddress}
                    </span>
                  </div>
                  <div className="border-t border-border pt-2.5">
                    <div className="mb-1.5 text-[11.5px] text-muted-foreground">
                      Network Interfaces
                    </div>
                    <div className="space-y-1 font-mono text-[11.5px] text-foreground">
                      {selectedInterfaces.map((iface) => (
                        <div key={iface}>{iface}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* RELATIONSHIPS */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Relationships
                  </span>
                  <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                    {relationships.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {relationships.length > 0 ? (
                    relationships.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => handleFocusNode(rel.node)}
                        className="flex w-full items-center justify-between gap-2.5 rounded-[8px] border border-border bg-muted/20 px-3 py-2.5 text-left transition-colors hover:border-primary/60 hover:bg-accent/50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0">
                            <LayerIcon
                              layer={rel.node.layer}
                              label={rel.node.label}
                              color={
                                isMono
                                  ? isDark
                                    ? "#E4E4E7"
                                    : "#18181B"
                                  : getLayerColor(rel.node.layer, isDark)
                              }
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-semibold text-foreground">
                              {rel.node.label}
                            </div>
                            <div className="truncate text-[11px] text-muted-foreground">
                              {rel.relation}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] font-medium whitespace-nowrap text-primary">
                          {rel.direction === "in" ? "← Parent" : "Child →"}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="rounded-[8px] border border-border bg-muted/20 px-3 py-2.5 text-[12px] text-muted-foreground">
                      No linked nodes.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-card px-4 py-3">
              {selectedNode.childIds.length > 0 ? (
                <button
                  type="button"
                  onClick={() => handleToggleExpand(selectedNode.id)}
                  className="inline-flex items-center justify-center rounded-[6px] border border-border bg-muted/40 px-3 py-2 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
                >
                  {expandedNodeIds.has(selectedNode.id) ? "Collapse" : "Expand"}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setAssetModalOpen(true)}
                className="inline-flex items-center justify-center rounded-[6px] bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Asset details
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Asset Details Modal Dialog */}
      {assetModalOpen && selectedNode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[3px]"
          onClick={() => setAssetModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Asset details for ${selectedNode.label}`}
        >
          <div
            className="flex max-h-[82vh] w-full max-w-[600px] flex-col overflow-hidden rounded-[10px] border border-border bg-card text-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dialog Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div className="min-w-0">
                <h2 className="truncate text-[16px] font-semibold text-foreground">
                  {selectedNode.label}
                </h2>
                <div className="mt-0.5 text-[12px] text-muted-foreground">
                  Level {selectedNode.level} · {LAYER_LABEL[selectedNode.layer]}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setAssetModalOpen(false)}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Dialog Scrollable Content */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4 text-[12.5px]">
              {/* ADDRESSES */}
              <section>
                <div className="mb-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Addresses
                </div>
                <div className="font-medium text-foreground">
                  {selectedNode.label}
                </div>
              </section>

              {/* DETAILS */}
              <section>
                <div className="mb-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Details
                </div>
                {selectedNode.meta ? (
                  <div className="text-foreground/90">{selectedNode.meta}</div>
                ) : (
                  <div className="text-muted-foreground">No details recorded.</div>
                )}
              </section>

              {/* OPEN SERVICES */}
              <section>
                <div className="mb-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Open Services
                </div>
                {selectedServiceMatch ? (
                  <div className="flex flex-wrap items-center gap-2 text-foreground/90">
                    <span className="rounded-[4px] border border-border bg-muted/50 px-2 py-0.5 font-mono text-[11.5px]">
                      {selectedServiceMatch.port}/{selectedServiceMatch.protocol}
                    </span>
                    {selectedServiceMatch.title && (
                      <span>{selectedServiceMatch.title}</span>
                    )}
                    {selectedServiceMatch.statusCode && (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        HTTP {selectedServiceMatch.statusCode}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="text-muted-foreground">No open services recorded.</div>
                )}
              </section>

              {/* DNS RECORDS */}
              <section>
                <div className="mb-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  DNS Records
                </div>
                {selectedServiceMatch ? (
                  <div className="flex items-center gap-4">
                    <span className="w-10 font-mono text-[11.5px] font-semibold text-muted-foreground">
                      {selectedServiceMatch.dnsType}
                    </span>
                    <span className="font-mono font-medium tabular-nums text-foreground">
                      {selectedServiceMatch.dnsValue}
                    </span>
                  </div>
                ) : selectedIpAddress && selectedIpAddress !== "—" ? (
                  <div className="flex items-center gap-4">
                    <span className="w-10 font-mono text-[11.5px] font-semibold text-muted-foreground">
                      A
                    </span>
                    <span className="font-mono font-medium tabular-nums text-foreground">
                      {selectedIpAddress}
                    </span>
                  </div>
                ) : (
                  <div className="text-muted-foreground">No DNS records recorded.</div>
                )}
              </section>

              {/* CERTIFICATES */}
              <section>
                <div className="mb-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Certificates
                </div>
                {selectedServiceMatch?.certificate ? (
                  <div className="space-y-1 text-foreground/90">
                    <div className="font-medium">
                      {selectedServiceMatch.certificate.issuer}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground">
                      {selectedServiceMatch.certificate.daysLeft <= 0
                        ? "Expired"
                        : `Expires in ${selectedServiceMatch.certificate.daysLeft}d`}{" "}
                      · {selectedServiceMatch.certificate.tlsVersion}
                    </div>
                  </div>
                ) : (
                  <div className="text-muted-foreground">No certificates recorded.</div>
                )}
              </section>

              {/* TECHNOLOGIES */}
              <section>
                <div className="mb-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  Technologies
                </div>
                {selectedServiceMatch && selectedServiceMatch.technologies.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedServiceMatch.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11.5px] text-foreground"
                      >
                        <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                        <span>{tech}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-muted-foreground">No technologies recorded.</div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
```

### `src/components/topologyHierarchy.ts`
```ts
import {
  ASM_SERVICES,
  TOPOLOGY_GRAPH_EDGES,
  TOPOLOGY_GRAPH_NODES,
  type TopologyLayerNode,
} from "@/data/asmData"

export type HierarchyLevel = 1 | 2 | 3 | 4
export type TopologyLayoutMode = "hierarchy" | "clusters" | "organic"

export interface HierarchyNode extends TopologyLayerNode {
  /** Underlying raw node id (for looking up ASM services / details) */
  rawId: string
  level: HierarchyLevel
  parentId: string | null
  childIds: string[]
  descendantCount: number
  port?: number
}

export interface HierarchyGraph {
  nodesById: Map<string, HierarchyNode>
  allNodes: HierarchyNode[]
  rootIds: string[]
  edges: Array<[string, string]>
  domainIds: string[]
}

export interface NodePosition {
  x: number
  y: number
}

/**
 * Normalizes flat topology & service records into a strict 4-tier tree:
 *  - Level 1: Root target / domain
 *  - Level 2: Hosts / subdomains (plus NS/MX hosts)
 *  - Level 3: Infrastructure / IP addresses
 *  - Level 4: Services / open ports (host:port)
 */
export function buildHierarchyGraph(): HierarchyGraph {
  const rawById = new Map(TOPOLOGY_GRAPH_NODES.map((n) => [n.id, n]))
  const rawChildren = new Map<string, string[]>()
  for (const [from, to] of TOPOLOGY_GRAPH_EDGES) {
    const list = rawChildren.get(from) ?? []
    list.push(to)
    rawChildren.set(from, list)
  }

  const nodesById = new Map<string, HierarchyNode>()
  const rootIds: string[] = []
  const edges: Array<[string, string]> = []

  const addNode = (node: Omit<HierarchyNode, "childIds" | "descendantCount">) => {
    nodesById.set(node.id, { ...node, childIds: [], descendantCount: 0 })
    if (node.parentId) {
      const parent = nodesById.get(node.parentId)
      if (parent && !parent.childIds.includes(node.id)) {
        parent.childIds.push(node.id)
        edges.push([parent.id, node.id])
      }
    } else {
      rootIds.push(node.id)
    }
  }

  // Helper: collect unique IP raw nodes reachable from a subdomain (direct or via web app)
  const findIpsForHost = (hostRawId: string): TopologyLayerNode[] => {
    const direct = rawChildren.get(hostRawId) ?? []
    const ipIds = new Set<string>()
    for (const cid of direct) {
      const child = rawById.get(cid)
      if (!child) continue
      if (child.layer === "IP ADDRESS") {
        ipIds.add(child.id)
      } else if (child.layer === "WEB APPLICATION") {
        for (const gcid of rawChildren.get(child.id) ?? []) {
          const grand = rawById.get(gcid)
          if (grand?.layer === "IP ADDRESS") ipIds.add(grand.id)
        }
      }
    }
    return Array.from(ipIds)
      .map((id) => rawById.get(id))
      .filter((n): n is TopologyLayerNode => Boolean(n))
  }

  // Helper: find matching ports/services for a host + optional IP
  const findServicesForEndpoint = (
    hostNode: TopologyLayerNode,
    ipNode: TopologyLayerNode | null
  ): Array<{ port: number; label: string; meta: string; statusCode?: number; risk: TopologyLayerNode["risk"] }> => {
    const cleanHost = hostNode.label.replace(/^https?:\/\//, "")
    const byService = ASM_SERVICES.filter(
      (s) =>
        s.host === cleanHost ||
        (ipNode !== null && s.ip === ipNode.label && s.domain === hostNode.domain)
    )

    const out = new Map<
      number,
      { port: number; label: string; meta: string; statusCode?: number; risk: TopologyLayerNode["risk"] }
    >()

    for (const svc of byService) {
      if (out.has(svc.port)) continue
      out.set(svc.port, {
        port: svc.port,
        label: `${cleanHost}:${svc.port}`,
        meta: `${svc.protocol.toUpperCase()}${svc.statusCode ? ` · ${svc.statusCode}` : ""}${svc.webServer ? ` · ${svc.webServer}` : ""}`,
        statusCode: svc.statusCode,
        risk:
          svc.riskLevel === "Critical"
            ? "Critical"
            : svc.riskLevel === "High"
              ? "High"
              : svc.riskLevel === "Medium"
                ? "Medium"
                : "Clean",
      })
    }

    // Fallback to port badges on the IP node if no ASM_SERVICES row matched directly
    if (out.size === 0 && ipNode) {
      for (const badge of ipNode.badges) {
        const parsed = Number(badge)
        if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) continue
        if (out.has(parsed)) continue
        const proto = parsed === 443 || parsed === 8443 || parsed === 4443 ? "HTTPS" : parsed === 80 || parsed === 8080 ? "HTTP" : parsed === 22 ? "SSH" : parsed === 5432 ? "POSTGRES" : "TCP"
        out.set(parsed, {
          port: parsed,
          label: `${cleanHost}:${parsed}`,
          meta: `${proto} endpoint`,
          risk: ipNode.risk ?? "Clean",
        })
      }
    }

    return Array.from(out.values()).sort((a, b) => a.port - b.port).slice(0, 4)
  }

  // Level 1: Root domains
  const domainNodes = TOPOLOGY_GRAPH_NODES.filter((n) => n.layer === "DOMAIN")
  for (const dom of domainNodes) {
    addNode({
      ...dom,
      id: dom.id,
      rawId: dom.id,
      level: 1,
      parentId: null,
    })

    // Level 2: Hosts / subdomains (plus NS & MX hosts under this domain)
    const childRawIds = rawChildren.get(dom.id) ?? []
    const hostNodes = childRawIds
      .map((id) => rawById.get(id))
      .filter(
        (n): n is TopologyLayerNode =>
          Boolean(n) &&
          (n!.layer === "SUBDOMAIN" || n!.layer === "NAME SERVER" || n!.layer === "MAIL SERVER")
      )

    for (const host of hostNodes) {
      const hostId = host.id
      addNode({
        ...host,
        id: hostId,
        rawId: host.id,
        level: 2,
        parentId: dom.id,
      })

      // Level 3: Infrastructure / IP nodes linked to this host
      const ips = findIpsForHost(host.id)
      if (ips.length > 0) {
        for (const ip of ips) {
          const ipTreeId = `${hostId}::${ip.id}`
          addNode({
            ...ip,
            id: ipTreeId,
            rawId: ip.id,
            level: 3,
            parentId: hostId,
          })

          // Level 4: Services / open ports on this IP
          const services = findServicesForEndpoint(host, ip)
          for (const svc of services) {
            const svcId = `${ipTreeId}::${svc.port}`
            addNode({
              id: svcId,
              rawId: ip.id,
              layer: "WEB APPLICATION",
              label: svc.label,
              meta: svc.meta,
              domain: host.domain,
              x: 0,
              y: 0,
              badges: [String(svc.port)],
              statusCode: svc.statusCode,
              risk: svc.risk,
              level: 4,
              parentId: ipTreeId,
              port: svc.port,
            })
          }
        }
      } else if (host.layer === "MAIL SERVER") {
        // Attach SMTP ports directly under mail server host if no separate IP node exists
        for (const port of [25, 587]) {
          const svcId = `${hostId}::port-${port}`
          addNode({
            id: svcId,
            rawId: host.id,
            layer: "WEB APPLICATION",
            label: `${host.label}:${port}`,
            meta: port === 25 ? "SMTP relay" : "SMTPS submission",
            domain: host.domain,
            x: 0,
            y: 0,
            badges: [String(port)],
            risk: host.risk ?? "Clean",
            level: 4,
            parentId: hostId,
            port,
          })
        }
      }
    }
  }

  // Compute descendant counts bottom-up
  const countDesc = (id: string): number => {
    const node = nodesById.get(id)
    if (!node) return 0
    let total = 0
    for (const cid of node.childIds) {
      total += 1 + countDesc(cid)
    }
    node.descendantCount = total
    return total
  }
  for (const rootId of rootIds) countDesc(rootId)

  return {
    nodesById,
    allNodes: Array.from(nodesById.values()),
    rootIds,
    edges,
    domainIds: domainNodes.map((d) => d.label),
  }
}

/** Collects visible node IDs by walking from roots through expandedNodeIds only. */
export function getVisibleSubtree(
  graph: HierarchyGraph,
  expandedNodeIds: Set<string>,
  domainFilter: string
): {
  visibleIds: Set<string>
  visibleNodes: HierarchyNode[]
  visibleEdges: Array<[string, string]>
} {
  const visibleIds = new Set<string>()
  const visibleNodes: HierarchyNode[] = []

  const walk = (id: string) => {
    const node = graph.nodesById.get(id)
    if (!node) return
    if (domainFilter !== "All" && node.domain !== domainFilter) return
    visibleIds.add(id)
    visibleNodes.push(node)
    if (expandedNodeIds.has(id)) {
      for (const cid of node.childIds) {
        walk(cid)
      }
    }
  }

  for (const rootId of graph.rootIds) {
    walk(rootId)
  }

  const visibleEdges = graph.edges.filter(
    ([from, to]) => visibleIds.has(from) && visibleIds.has(to)
  )

  return { visibleIds, visibleNodes, visibleEdges }
}

/** Computes positions for all currently visible nodes in the active layout mode. */
export function computeLayoutPositions(
  graph: HierarchyGraph,
  visibleIds: Set<string>,
  visibleNodes: HierarchyNode[],
  visibleEdges: Array<[string, string]>,
  mode: TopologyLayoutMode,
  canvasW: number,
  canvasH: number
): Map<string, NodePosition> {
  const positions = new Map<string, NodePosition>()
  if (visibleNodes.length === 0) return positions

  const activeRoots = graph.rootIds.filter((id) => visibleIds.has(id))

  const getVisibleChildren = (id: string): string[] => {
    const node = graph.nodesById.get(id)
    if (!node) return []
    return node.childIds.filter((cid) => visibleIds.has(cid))
  }

  // Leaf count inside the currently visible subtree
  const leafCountCache = new Map<string, number>()
  const getVisibleLeafCount = (id: string): number => {
    const cached = leafCountCache.get(id)
    if (cached !== undefined) return cached
    const children = getVisibleChildren(id)
    const count =
      children.length === 0
        ? 1
        : children.reduce((sum, cid) => sum + getVisibleLeafCount(cid), 0)
    leafCountCache.set(id, count)
    return count
  }

  if (mode === "hierarchy") {
    const colX: Record<HierarchyLevel, number> = {
      1: 120,
      2: 470,
      3: 830,
      4: 1190,
    }

    const totalLeaves = Math.max(
      1,
      activeRoots.reduce((sum, rid) => sum + getVisibleLeafCount(rid), 0)
    )
    const rowStep = 112
    const totalHeight = Math.max(canvasH - 140, (totalLeaves - 1) * rowStep)
    const startY = (canvasH - totalHeight) / 2

    let cursor = 0
    const placeTree = (id: string) => {
      const node = graph.nodesById.get(id)
      if (!node) return
      const children = getVisibleChildren(id)
      if (children.length === 0) {
        const y =
          totalLeaves === 1
            ? canvasH / 2
            : startY + (cursor / Math.max(1, totalLeaves - 1)) * totalHeight
        positions.set(id, { x: colX[node.level], y: Math.round(y) })
        cursor += 1
        return
      }
      for (const cid of children) placeTree(cid)
      const ys = children
        .map((cid) => positions.get(cid)?.y)
        .filter((y): y is number => y !== undefined)
      const avgY = ys.length > 0 ? ys.reduce((a, b) => a + b, 0) / ys.length : canvasH / 2
      positions.set(id, { x: colX[node.level], y: Math.round(avgY) })
    }

    for (const rid of activeRoots) placeTree(rid)
    return positions
  }

  // Clusters layout: radial parent-grouped sectors around each root domain
  const rootCount = Math.max(1, activeRoots.length)
  const centerY = canvasH / 2
  const ringRadii: Record<HierarchyLevel, number> = {
    1: 0,
    2: 245,
    3: 425,
    4: 610,
  }

  activeRoots.forEach((rid, idx) => {
    const cx =
      rootCount === 1
        ? canvasW / 2
        : (canvasW / (rootCount + 1)) * (idx + 1)
    const cy = centerY
    positions.set(rid, { x: Math.round(cx), y: Math.round(cy) })

    const placeRadial = (id: string, startAngle: number, endAngle: number) => {
      const children = getVisibleChildren(id)
      if (children.length === 0) return
      const totalWeight = children.reduce((sum, cid) => sum + getVisibleLeafCount(cid), 0)
      let angleCursor = startAngle
      for (const cid of children) {
        const childNode = graph.nodesById.get(cid)
        if (!childNode) continue
        const weight = getVisibleLeafCount(cid)
        const slice = ((endAngle - startAngle) * weight) / Math.max(1, totalWeight)
        const mid = angleCursor + slice / 2
        const r = ringRadii[childNode.level]
        positions.set(cid, {
          x: Math.round(cx + Math.cos(mid) * r),
          y: Math.round(cy + Math.sin(mid) * r),
        })
        placeRadial(cid, angleCursor, angleCursor + slice)
        angleCursor += slice
      }
    }

    placeRadial(rid, -Math.PI, Math.PI)
  })

  if (mode === "clusters") {
    return positions
  }

  // Organic mode: deterministic force-directed relaxation seeded from cluster positions
  const coords = new Map<string, { x: number; y: number }>()
  for (const n of visibleNodes) {
    const p = positions.get(n.id) ?? { x: canvasW / 2, y: canvasH / 2 }
    coords.set(n.id, { x: p.x, y: p.y })
  }

  const iterations = 75
  const idealLen = 185
  const kRepulse = 32000
  const kSpring = 0.045
  const kGravity = 0.012
  const cx = canvasW / 2
  const cy = canvasH / 2

  for (let it = 0; it < iterations; it++) {
    const forces = new Map<string, { fx: number; fy: number }>()
    for (const n of visibleNodes) forces.set(n.id, { fx: 0, fy: 0 })

    // Pairwise repulsion
    for (let i = 0; i < visibleNodes.length; i++) {
      const a = visibleNodes[i]
      const pa = coords.get(a.id)!
      const fa = forces.get(a.id)!
      for (let j = i + 1; j < visibleNodes.length; j++) {
        const b = visibleNodes[j]
        const pb = coords.get(b.id)!
        const fb = forces.get(b.id)!
        let dx = pb.x - pa.x
        let dy = pb.y - pa.y
        const distSq = dx * dx + dy * dy + 0.01
        const dist = Math.sqrt(distSq)
        const rep = kRepulse / distSq
        dx = (dx / dist) * rep
        dy = (dy / dist) * rep
        fa.fx -= dx
        fa.fy -= dy
        fb.fx += dx
        fb.fy += dy
      }
    }

    // Spring attraction along visible edges
    for (const [fromId, toId] of visibleEdges) {
      const pa = coords.get(fromId)
      const pb = coords.get(toId)
      const fa = forces.get(fromId)
      const fb = forces.get(toId)
      if (!pa || !pb || !fa || !fb) continue
      const dx = pb.x - pa.x
      const dy = pb.y - pa.y
      const dist = Math.sqrt(dx * dx + dy * dy) || 1
      const stretch = (dist - idealLen) * kSpring
      const sx = (dx / dist) * stretch
      const sy = (dy / dist) * stretch
      fa.fx += sx
      fa.fy += sy
      fb.fx -= sx
      fb.fy -= sy
    }

    // Mild centering force (stronger on roots)
    for (const n of visibleNodes) {
      const p = coords.get(n.id)!
      const f = forces.get(n.id)!
      const g = n.level === 1 ? kGravity * 2.5 : kGravity
      f.fx += (cx - p.x) * g
      f.fy += (cy - p.y) * g

      const stepLimit = 22
      p.x += Math.max(-stepLimit, Math.min(stepLimit, f.fx))
      p.y += Math.max(-stepLimit, Math.min(stepLimit, f.fy))
    }
  }

  for (const [id, p] of coords.entries()) {
    positions.set(id, { x: Math.round(p.x), y: Math.round(p.y) })
  }
  return positions
}

/** Returns ancestor chain from root down to parentId (inclusive) for auto-expanding found nodes. */
export function getAncestorIds(graph: HierarchyGraph, nodeId: string): string[] {
  const ancestors: string[] = []
  let cur = graph.nodesById.get(nodeId)?.parentId ?? null
  while (cur) {
    ancestors.push(cur)
    cur = graph.nodesById.get(cur)?.parentId ?? null
  }
  return ancestors
}
```

### `src/components/TechIcon.tsx`
```tsx
import { useState } from "react"
import {
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Monitor,
  Server,
  Shield,
  Terminal,
  Wrench,
} from "lucide-react"

interface TechMeta {
  src?: string
  invertDark?: boolean
  slug?: string
  color?: string
  fallback: "cloud" | "code" | "cpu" | "db" | "globe" | "key" | "lock" | "mail" | "monitor" | "server" | "shield" | "terminal" | "wrench"
}

const TECH_RULES: Array<[RegExp, TechMeta]> = [
  [/nginx/i, { slug: "nginx", color: "009639", fallback: "server" }],
  [/openresty/i, { src: "/openresty.svg", fallback: "server" }],
  [/express/i, { src: "/express.svg", invertDark: true, fallback: "code" }],
  [/hsts/i, { src: "/hsts.svg", fallback: "lock" }],
  [/apache/i, { slug: "apache", color: "D22128", fallback: "server" }],
  [/argocd/i, { slug: "argo", color: "EF7B4D", fallback: "cpu" }],
  [/asp\.net/i, { slug: "dotnet", color: "512BD4", fallback: "code" }],
  [/aws\s*s3|\bs3\b/i, { src: "/aws-s3.svg", fallback: "cloud" }],
  [/aws/i, { slug: "amazonaws", color: "FF9900", fallback: "cloud" }],
  [/cloudflare/i, { slug: "cloudflare", color: "F38020", fallback: "cloud" }],
  [/docusaurus/i, { slug: "docusaurus", color: "3ECC5F", fallback: "code" }],
  [/envoy/i, { slug: "envoyproxy", color: "AC6199", fallback: "server" }],
  [/fastly/i, { slug: "fastly", color: "FF282D", fallback: "cloud" }],
  [/\bgo\b/i, { slug: "go", color: "00ADD8", fallback: "code" }],
  [/grafana/i, { slug: "grafana", color: "F46800", fallback: "monitor" }],
  [/graphql/i, { slug: "graphql", color: "E10098", fallback: "code" }],
  [/grpc/i, { slug: "grpc", color: "244C5A", fallback: "cpu" }],
  [/java\b/i, { slug: "openjdk", color: "ED8B00", fallback: "code" }],
  [/jenkins/i, { slug: "jenkins", color: "D24939", fallback: "wrench" }],
  [/jetty/i, { slug: "eclipsejetty", color: "F7941E", fallback: "server" }],
  [/jquery/i, { slug: "jquery", color: "0769AD", fallback: "code" }],
  [/keycloak/i, { slug: "keycloak", color: "4D9FDB", fallback: "key" }],
  [/kong/i, { slug: "kong", color: "003459", fallback: "server" }],
  [/kubernetes/i, { slug: "kubernetes", color: "326CE5", fallback: "cpu" }],
  [/laravel/i, { slug: "laravel", color: "FF2D20", fallback: "code" }],
  [/iis|windows server/i, { slug: "windows", color: "0078D6", fallback: "monitor" }],
  [/next\.js/i, { slug: "nextdotjs", color: "808080", fallback: "code" }],
  [/node\.js/i, { slug: "nodedotjs", color: "339933", fallback: "code" }],
  [/okta/i, { slug: "okta", color: "007DC1", fallback: "key" }],
  [/openssh/i, { slug: "gnubash", color: "4EAA25", fallback: "terminal" }],
  [/openssl/i, { slug: "openssl", color: "721412", fallback: "lock" }],
  [/openvpn/i, { slug: "openvpn", color: "EA7E20", fallback: "shield" }],
  [/pan-os|globalprotect/i, { slug: "paloaltonetworks", color: "FA582D", fallback: "shield" }],
  [/php/i, { slug: "php", color: "777BB4", fallback: "code" }],
  [/postfix|spf|dmarc/i, { fallback: "mail" }],
  [/postgresql/i, { slug: "postgresql", color: "4169E1", fallback: "db" }],
  [/prometheus/i, { slug: "prometheus", color: "E6522C", fallback: "monitor" }],
  [/react/i, { slug: "react", color: "61DAFB", fallback: "code" }],
  [/redis/i, { slug: "redis", color: "FF4438", fallback: "db" }],
  [/stripe/i, { slug: "stripe", color: "635BFF", fallback: "globe" }],
  [/swagger/i, { slug: "swagger", color: "85EA2D", fallback: "code" }],
  [/tailwind/i, { slug: "tailwindcss", color: "06B6D4", fallback: "code" }],
  [/ubuntu/i, { slug: "ubuntu", color: "E95420", fallback: "terminal" }],
  [/http\/3/i, { fallback: "globe" }],
  [/rdp/i, { fallback: "monitor" }],
  [/listacl/i, { fallback: "shield" }],
  [/tr-069/i, { fallback: "cpu" }],
]

function resolveTechMeta(name: string): TechMeta {
  for (const [re, meta] of TECH_RULES) {
    if (re.test(name)) return meta
  }
  return { fallback: "code" }
}

function FallbackIcon({
  kind,
  className,
}: {
  kind: TechMeta["fallback"]
  className: string
}) {
  switch (kind) {
    case "cloud":
      return <Cloud className={className} />
    case "cpu":
      return <Cpu className={className} />
    case "db":
      return <Database className={className} />
    case "globe":
      return <Globe className={className} />
    case "key":
      return <KeyRound className={className} />
    case "lock":
      return <Lock className={className} />
    case "mail":
      return <Mail className={className} />
    case "monitor":
      return <Monitor className={className} />
    case "server":
      return <Server className={className} />
    case "shield":
      return <Shield className={className} />
    case "terminal":
      return <Terminal className={className} />
    case "wrench":
      return <Wrench className={className} />
    default:
      return <Code2 className={className} />
  }
}

export function TechIcon({
  name,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  name: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const meta = resolveTechMeta(name)

  if ((!meta.src && !meta.slug) || failed) {
    return <FallbackIcon kind={meta.fallback} className={`${className} text-muted-foreground`} />
  }

  const src =
    meta.src ??
    (meta.color
      ? `https://cdn.simpleicons.org/${meta.slug}/${meta.color}`
      : `https://cdn.simpleicons.org/${meta.slug}`)

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} object-contain${meta.invertDark ? " dark:invert" : ""}`}
    />
  )
}
```

### `src/components/theme-provider.tsx`
```tsx
import * as React from "react"

type Theme = "dark" | "light" | "system"
type ResolvedTheme = "dark" | "light"
export type ColorTheme = "gradient" | "mono" | "marine"

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  defaultColorTheme?: ColorTheme
  storageKey?: string
  colorStorageKey?: string
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
  colorTheme: ColorTheme
  setColorTheme: (colorTheme: ColorTheme) => void
}

const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)"
const THEME_VALUES: Theme[] = ["dark", "light", "system"]

const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined)

function isTheme(value: string | null): value is Theme {
  if (value === null) {
    return false
  }

  return THEME_VALUES.includes(value as Theme)
}

function getSystemTheme(): ResolvedTheme {
  if (window.matchMedia(COLOR_SCHEME_QUERY).matches) {
    return "dark"
  }

  return "light"
}

function disableTransitionsTemporarily() {
  const style = document.createElement("style")
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"
    )
  )
  document.head.appendChild(style)

  return () => {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        style.remove()
      })
    })
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const editableParent = target.closest(
    "input, textarea, select, [contenteditable='true']"
  )
  if (editableParent) {
    return true
  }

  return false
}

export function ThemeProvider({
  children,
  defaultTheme = "dark",
  defaultColorTheme = "mono",
  storageKey = "theme",
  colorStorageKey = "color-theme",
  disableTransitionOnChange = true,
  ...props
}: ThemeProviderProps) {
  // Always start strictly on the configured default theme (shadcn + dark mode).
  const [theme, setThemeState] = React.useState<Theme>(defaultTheme)
  const [colorTheme, setColorThemeState] = React.useState<ColorTheme>(defaultColorTheme)

  const applyThemeDom = React.useCallback(
    (nextTheme: Theme, nextColorTheme: ColorTheme, skipTransitionReset = false) => {
      const root = document.documentElement
      const nextResolved =
        nextTheme === "system" ? getSystemTheme() : nextTheme
      const restoreTransitions =
        disableTransitionOnChange && !skipTransitionReset
          ? disableTransitionsTemporarily()
          : null

      root.classList.remove("light", "dark")
      root.classList.add(nextResolved)
      root.dataset.colorTheme = nextColorTheme

      const faviconMap: Record<ColorTheme, string> = {
        gradient: "/Logogradient.svg",
        mono: "/Logoshadcn.svg",
        marine: "/Logomarine.svg",
      }
      const favicon = document.querySelector<HTMLLinkElement>("link[rel='icon']")
      if (favicon) {
        favicon.href = faviconMap[nextColorTheme]
      }

      if (restoreTransitions) {
        restoreTransitions()
      }
    },
    [disableTransitionOnChange]
  )

  const runViewTransition = React.useCallback(
    (nextTheme: Theme, nextColorTheme: ColorTheme) => {
      const update = () => {
        applyThemeDom(nextTheme, nextColorTheme, true)
        setThemeState(nextTheme)
        setColorThemeState(nextColorTheme)
      }

      const startVT = (
        document as Document & {
          startViewTransition?: (cb: () => void) => unknown
        }
      ).startViewTransition

      if (typeof startVT !== "function") {
        update()
        return
      }

      startVT.call(document, update)
    },
    [applyThemeDom]
  )

  const setTheme = React.useCallback(
    (nextTheme: Theme) => {
      localStorage.setItem(storageKey, nextTheme)
      runViewTransition(nextTheme, colorTheme)
    },
    [storageKey, colorTheme, runViewTransition]
  )

  const setColorTheme = React.useCallback(
    (nextColorTheme: ColorTheme) => {
      localStorage.setItem(colorStorageKey, nextColorTheme)
      runViewTransition(theme, nextColorTheme)
    },
    [colorStorageKey, theme, runViewTransition]
  )

  const resolvedTheme: ResolvedTheme =
    theme === "system" ? getSystemTheme() : theme

  React.useEffect(() => {
    applyThemeDom(theme, colorTheme)

    if (theme !== "system") {
      return undefined
    }

    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleChange = () => {
      applyThemeDom("system", colorTheme)
    }

    mediaQuery.addEventListener("change", handleChange)

    return () => {
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [theme, colorTheme, applyThemeDom])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (isEditableTarget(event.target)) {
        return
      }

      const key = event.key.toLowerCase()

      if (key === "d") {
        const nextTheme: Theme =
          theme === "dark"
            ? "light"
            : theme === "light"
              ? "dark"
              : getSystemTheme() === "dark"
                ? "light"
                : "dark"

        localStorage.setItem(storageKey, nextTheme)
        runViewTransition(nextTheme, colorTheme)
        return
      }

      if (key === "s") {
        setColorTheme("mono")
        return
      }

      if (key === "g") {
        setColorTheme("gradient")
        return
      }

      if (key === "m") {
        setColorTheme("marine")
      }
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [storageKey, theme, colorTheme, setColorTheme, runViewTransition])

  React.useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) {
        return
      }

      if (event.key !== storageKey) {
        return
      }

      if (isTheme(event.newValue)) {
        setThemeState(event.newValue)
        return
      }

      setThemeState(defaultTheme)
    }

    window.addEventListener("storage", handleStorageChange)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
    }
  }, [defaultTheme, storageKey])

  const value = React.useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      colorTheme,
      setColorTheme,
    }),
    [theme, resolvedTheme, setTheme, colorTheme, setColorTheme]
  )

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext)

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }

  return context
}
```

### `src/components/ui/select-dropdown.tsx`
```tsx
import { ChevronDown } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

export interface SelectDropdownOption<T extends string = string> {
  value: T
  label: string
}

export interface SelectDropdownProps<T extends string = string> {
  value: T
  onValueChange: (value: T) => void
  options: SelectDropdownOption<T>[]
  placeholder?: string
  ariaLabel?: string
  className?: string
  contentClassName?: string
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  size?: "sm" | "md"
}

export function SelectDropdown<T extends string = string>({
  value,
  onValueChange,
  options,
  placeholder = "Select...",
  ariaLabel,
  className,
  contentClassName,
  align = "start",
  side = "bottom",
  size = "md",
}: SelectDropdownProps<T>) {
  const selected = options.find((o) => o.value === value)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "inline-flex items-center justify-between gap-2 rounded-md border border-border bg-card text-foreground shadow-xs transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 data-popup-open:border-ring data-popup-open:bg-accent",
          size === "sm"
            ? "h-7 px-2 text-[11.5px]"
            : "h-8 px-2.5 text-[12px]",
          className
        )}
      >
        <span className="truncate whitespace-nowrap">
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
          strokeWidth={2}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        side={side}
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "max-h-[260px] min-w-[140px] space-y-0.5 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl",
          contentClassName
        )}
      >
        {options.map((opt) => {
          const isActive = opt.value === value
          return (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => onValueChange(opt.value)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1.5 text-[12px] whitespace-nowrap transition-colors",
                isActive
                  ? "bg-primary font-medium text-primary-foreground focus:bg-primary focus:text-primary-foreground"
                  : "text-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {opt.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

### `src/components/ui/dropdown-menu.tsx`
```tsx
import * as React from "react"
import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { cn } from "cn"
import { ChevronRightIcon, CheckIcon } from "lucide-react"

function DropdownMenu({ ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuPortal({ ...props }: MenuPrimitive.Portal.Props) {
  return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

function DropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn("z-50 max-h-(--available-height) w-(--anchor-width) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-2xl bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95", className )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(
        "px-2 py-1 text-xs text-muted-foreground data-inset:pl-7",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean
  variant?: "default" | "destructive"
}) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "group/dropdown-menu-item relative flex min-h-7 cursor-default items-center gap-2 rounded-xl px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuSub({ ...props }: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "flex min-h-7 cursor-default items-center gap-2 rounded-xl px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-popup-open:bg-accent data-popup-open:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "right",
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cn("w-auto min-w-[96px] rounded-2xl bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", className )}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        "relative flex min-h-7 cursor-default items-center gap-2 rounded-xl py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <MenuPrimitive.CheckboxItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: MenuPrimitive.RadioItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        "relative flex min-h-7 cursor-default items-center gap-2 rounded-xl py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <MenuPrimitive.RadioItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border/50", className)}
      {...props}
    />
  )
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
```

### `src/lib/utils.ts`
```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```
