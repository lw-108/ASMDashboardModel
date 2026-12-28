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
