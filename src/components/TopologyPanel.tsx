import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Cloud,
  Database,
  GitBranch,
  Globe,
  Layers,
  Maximize2,
  Minus,
  Monitor,
  Network,
  Orbit,
  Plus,
  RefreshCw,
  Router,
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

const SEVERITIES = ["Critical", "High", "Medium", "Low", "Informational"] as const
const REL_TYPES = [
  "HAS_SUBDOMAIN",
  "RESOLVES_TO",
  "HAS_DNS_RECORD",
  "EXPOSES",
  "RUNS",
  "IDENTIFIED_AS",
  "USES_CERTIFICATE",
  "HOSTS",
  "HAS_FINDING",
] as const

const RING1_NAMES = ["api.example.com", "admin.example.com", "mail.example.com", "dev.example.com", "app.example.com"]
const RING2_NAMES = [
  "portal.example.com", "staging.example.com", "cdn.example.com", "auth.example.com", "dashboard.example.com",
  "docs.example.com", "status.example.com", "sso.example.com", "metrics.example.com", "edge.example.com",
]
const RING3_NAMES = [
  "v1.example.com", "v2.example.com", "beta.example.com", "billing.example.com", "webhooks.example.com",
  "assets.example.com", "media.example.com", "static.example.com", "search.example.com", "reports.example.com",
  "sandbox.example.com", "qa.example.com", "ci.example.com", "git.example.com", "registry.example.com",
]
const RING4_NAMES = [
  "vpn.example.com", "gw.example.com", "relay.example.com", "mx2.example.com", "imap.example.com",
  "smtp.example.com", "support.example.com", "help.example.com", "community.example.com", "blog.example.com",
  "shop.example.com", "checkout.example.com", "pay.example.com", "partner.example.com", "internal.example.com",
]

interface SubdomainDetails {
  ip: string
  dns: string[]
  ports: string[]
  services: string[]
  tech: string[]
  ssl: { issuer: string; status: string; hostname: string; expiry: string } | null
  web: { url: string; status: string; title: string } | null
  finding: { title: string; severity: string; affected: string; status: string } | null
}

const SUBDOMAIN_DETAILS: Record<string, SubdomainDetails> = {
  "api.example.com": {
    ip: "192.0.2.10",
    dns: ["A: 192.0.2.10", "CNAME: api-edge.example.net"],
    ports: ["443 / HTTPS", "8080 / HTTP"],
    services: ["HTTPS", "HTTP"],
    tech: ["Nginx", "Node.js"],
    ssl: { issuer: "Let's Encrypt", status: "Valid", hostname: "api.example.com", expiry: "2027-03-15" },
    web: { url: "https://api.example.com", status: "200", title: "API Gateway" },
    finding: { title: "Missing security header", severity: "Medium", affected: "api.example.com", status: "Open" },
  },
  "admin.example.com": {
    ip: "192.0.2.20",
    dns: ["A: 192.0.2.20"],
    ports: ["443 / HTTPS"],
    services: ["HTTPS"],
    tech: ["Nginx"],
    ssl: { issuer: "Let's Encrypt", status: "Valid", hostname: "admin.example.com", expiry: "2027-05-01" },
    web: { url: "https://admin.example.com", status: "200", title: "Admin Console" },
    finding: null,
  },
  "mail.example.com": {
    ip: "192.0.2.30",
    dns: ["MX: mail.example.com", "A: 192.0.2.30"],
    ports: ["25 / SMTP", "465 / SMTPS", "993 / IMAPS"],
    services: ["SMTP", "SMTPS", "IMAPS"],
    tech: ["Postfix"],
    ssl: { issuer: "Let's Encrypt", status: "Valid", hostname: "mail.example.com", expiry: "2027-04-12" },
    web: null,
    finding: { title: "Illustrative Low severity finding", severity: "Low", affected: "mail.example.com", status: "Open" },
  },
  "dev.example.com": {
    ip: "192.0.2.10",
    dns: ["A: 192.0.2.10"],
    ports: ["443 / HTTPS", "8080 / HTTP"],
    services: ["HTTPS", "HTTP"],
    tech: ["Nginx", "Node.js"],
    ssl: { issuer: "Let's Encrypt", status: "Valid", hostname: "dev.example.com", expiry: "2027-02-20" },
    web: { url: "https://dev.example.com", status: "200", title: "Developer Sandbox" },
    finding: { title: "Illustrative High severity finding", severity: "High", affected: "dev.example.com", status: "Open" },
  },
}

const CENTER_X = 600
const CENTER_Y = 450
const RING_RADII = [215, 300, 385, 475]

interface GraphNode {
  id: string
  name: string
  category: string
  x: number
  y: number
  severity: string
  info?: string
  countLabel?: string
  isOverviewCategory?: boolean
  isCenterFocus?: boolean
  isRingHub?: boolean
  isWebRingChild?: boolean
  groupItems?: string[]
  shortLabel?: string
  ringColor?: string
  details?: SubdomainDetails
  parentSub?: GraphNode
}

interface GraphEdge {
  from: string
  to: string
  label: string
  subtle?: boolean
}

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

const WEB_ASSETS_50: GraphNode[] = (() => {
  const list: GraphNode[] = []
  WEB_ASSET_RING_CENTERS.forEach((rc, rIdx) => {
    for (let i = 0; i < 10; i++) {
      const assetNum = rIdx * 10 + i + 1
      const prefix = WEB_ASSET_PREFIXES[assetNum - 1] || `web-${assetNum}`
      const hostname = `${prefix}.example.com`
      const nodeAngle = -Math.PI / 2 + (i / 10) * Math.PI * 2
      const ip = `192.0.2.${10 + assetNum}`
      const hasFinding = assetNum % 7 === 0 || assetNum === 2 || assetNum === 15
      const sev = assetNum === 2 ? "Critical" : assetNum % 14 === 0 ? "High" : hasFinding ? "Medium" : "Informational"
      list.push({
        id: `web-asset-${assetNum}`,
        name: hostname,
        shortLabel: `${assetNum}. ${prefix}`,
        category: "web",
        ringColor: rc.color,
        x: rc.cx + Math.cos(nodeAngle) * WEB_RING_RADIUS,
        y: rc.cy + Math.sin(nodeAngle) * WEB_RING_RADIUS,
        isWebRingChild: true,
        severity: sev,
        info: `Web Asset #${assetNum} (Ring ${rc.ringNum}) · ${ip} · ${rc.port}`,
        details: {
          ip,
          dns: [`A: ${ip}`, `CNAME: edge-${rc.ringNum}.example.net`],
          ports: [rc.port, "80 / HTTP"],
          services: [rc.svc, "HTTP"],
          tech: rc.tech,
          ssl: { issuer: "Let's Encrypt", status: "Valid", hostname, expiry: "2027-08-15" },
          web: { url: `https://${hostname}`, status: "200", title: `${prefix.toUpperCase()} Service (#${assetNum})` },
          finding: hasFinding
            ? {
                title: assetNum === 2 ? "Exposed API introspection endpoint" : "Missing Content-Security-Policy header",
                severity: sev,
                affected: hostname,
                status: "Open",
              }
            : null,
        },
      })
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

export function TopologyPanel() {
  const [showFilters, setShowFilters] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  const [exactSearchQuery, setExactSearchQuery] = useState("")
  const [visibleCategories, setVisibleCategories] = useState<Set<string>>(
    () => new Set(ASSET_CATEGORIES.map((c) => c.id))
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

  const [focusedCategoryId, setFocusedCategoryId] = useState<string | null>(null)
  const [focusedSubdomainId, setFocusedSubdomainId] = useState<string | null>(null)
  const [showDomainCategories, setShowDomainCategories] = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("domain-example.com")
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null)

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
          slice.forEach((asset, i) => {
            const nodeAngle = -Math.PI / 2 + (i / Math.max(1, slice.length)) * Math.PI * 2
            const itemId = `${activeCat.id}-${asset.id}`
            nodes.push({
              ...asset,
              id: itemId,
              category: activeCat.category,
              ringColor: rc.color,
              x: cx + Math.cos(nodeAngle) * circleRadius,
              y: cy + Math.sin(nodeAngle) * circleRadius,
            })
            edges.push({
              from: hubId,
              to: itemId,
              label: activeCat.rel,
              subtle: true,
            })
          })
        })
        groupOffset += levelCapacity
        levelIdx += 1
        levelCapacity += 2
      }
      return { nodes, edges }
    }
    return out
  }, [selectedNode, graph])

    const rootNode: GraphNode = {
      id: "domain-example.com",
      name: "example.com",
      category: "domain",
      x: focusedSubdomainId ? CENTER_X - 310 : CENTER_X,
      y: focusedSubdomainId ? CENTER_Y - 210 : CENTER_Y,
      severity: "Informational",
      info: "Main Domain · Click Web Assets to explore its 50 child assets across 5 rings",
    }

  const selectedInterfaces = useMemo(() => {
    if (!selectedNode) return []
    if (selectedNode.level === 1) return ["edge-dns-gw", "primary-mx-relay"]
    if (selectedNode.level === 2) return ["edge-tls-gw", "internal-mesh-01"]
    if (selectedNode.level === 3) return ["eth0-public", "wg-backbone-0"]
    return ["alb-ingress-01", "waf-proxy-edge"]
  }, [selectedNode])

    const nodes: GraphNode[] = [rootNode]
    const edges: GraphEdge[] = []
    if (showDomainCategories && !exactSearchQuery) {
      OVERVIEW_CATEGORIES.forEach((cat, idx) => {
        const angle = -Math.PI / 2 + (idx / OVERVIEW_CATEGORIES.length) * Math.PI * 2
        nodes.push({
          ...cat,
          x: CENTER_X + Math.cos(angle) * 115,
          y: CENTER_Y + Math.sin(angle) * 115,
          isOverviewCategory: true,
        })
        edges.push({ from: rootNode.id, to: cat.id, label: cat.rel })
      })
    }
    if (!showDomainCategories || exactSearchQuery) {
      SUBDOMAINS.forEach((s) => {
        nodes.push(s)
        edges.push({ from: rootNode.id, to: s.id, label: "HAS_SUBDOMAIN", subtle: true })
      })
    }
    return { nodes, edges }
  }, [focusedCategoryId, focusedSubdomainId, exactSearchQuery, showDomainCategories])

  const filteredNodes = useMemo(() => {
    const q = exactSearchQuery.trim().toLowerCase()
    return graph.nodes.filter((n) => {
      if (!visibleCategories.has(n.category)) return false
      if (!visibleSeverities.has(n.severity || "Informational")) return false
      if (q && n.category !== "domain" && !focusedCategoryId && !focusedSubdomainId) {
        return n.name.toLowerCase().includes(q)
      }
      return true
    })
  }, [graph.nodes, visibleCategories, visibleSeverities, exactSearchQuery, focusedCategoryId, focusedSubdomainId])

  const nodeMap = useMemo(() => new Map(filteredNodes.map((n) => [n.id, n])), [filteredNodes])
  const filteredEdges = useMemo(
    () =>
      graph.edges.filter(
        (e) => nodeMap.has(e.from) && nodeMap.has(e.to) && visibleRelTypes.has(e.label)
      ),
    [graph.edges, nodeMap, visibleRelTypes]
  )

  const selectedNode =
    (selectedNodeId && nodeMap.get(selectedNodeId)) ||
    graph.nodes.find((n) => n.id === selectedNodeId) ||
    graph.nodes[0]

  const hoveredNode = hoveredNodeId ? nodeMap.get(hoveredNodeId) ?? null : null

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchInput.trim()
    if (!q) {
      setExactSearchQuery("")
      return
    }
    const ql = q.toLowerCase()
    if (ql === "example.com") {
      setFocusedCategoryId(null)
      setFocusedSubdomainId(null)
      setSelectedNodeId("domain-example.com")
      return
    }
    const exactSub = SUBDOMAINS.find((s) => s.name.toLowerCase() === ql)
    if (exactSub) {
      setFocusedCategoryId(null)
      setFocusedSubdomainId(exactSub.id)
      setSelectedNodeId(exactSub.id)
      setZoom(0.85)
      setPan({ x: 0, y: 0 })
      return
    }
    setExactSearchQuery(q)
  }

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
          </form>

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
      </div>

      {/* B. DISCOVERY SUMMARY CARDS */}
      <div className="grid shrink-0 grid-cols-2 gap-2.5 border-b border-white/[0.06] bg-[#111622] px-4 py-2 sm:grid-cols-4">
        {[
          { label: "Total Subdomains", value: 45, icon: Network, cls: "bg-indigo-500/15 text-indigo-400" },
          { label: "IP Addresses", value: 18, icon: Server, cls: "bg-amber-500/15 text-amber-400" },
          { label: "Open Ports", value: 32, icon: Router, cls: "bg-violet-500/15 text-violet-400" },
          { label: "Security Findings", value: 12, icon: ShieldAlert, cls: "bg-red-500/15 text-red-400" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex items-center justify-between rounded border border-white/[0.08] bg-[#161C2A] px-3 py-2"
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
            <span className="text-base font-semibold text-white tabular-nums">{stat.value}</span>
          </div>
        ))}
      </div>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* C. LEFT SIDEBAR – LEGEND & FILTERS */}
        {showFilters && (
          <aside className="flex w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-white/[0.06] bg-[#111622] p-3">
            <div>
              <div className="mb-2 flex items-center justify-between border-b border-white/[0.06] pb-1.5">
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Asset Type Filters
                </span>
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setVisibleCategories(new Set(ASSET_CATEGORIES.map((c) => c.id)))}
                    className="text-sky-400 hover:underline"
                  >
                    Show All
                  </button>
                  <span className="text-slate-600">/</span>
                  <button
                    type="button"
                    onClick={() => setVisibleCategories(new Set())}
                    className="text-slate-400 hover:underline"
                  >
                    Hide All
                  </button>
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
                      <span className="truncate text-xs text-slate-200">{cat.label}</span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">{cat.count}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t border-white/[0.06] pt-3">
              <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Severity Filters
              </div>
              <div className="space-y-1">
                {SEVERITIES.map((sev) => (
                  <label
                    key={sev}
                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-0.5 hover:bg-white/[0.04]"
                  >
                    <input
                      type="checkbox"
                      checked={visibleSeverities.has(sev)}
                      onChange={(e) => {
                        const next = new Set(visibleSeverities)
                        if (e.target.checked) next.add(sev)
                        else next.delete(sev)
                        setVisibleSeverities(next)
                      }}
                      className="rounded border-white/20 bg-[#161C2A] text-sky-500"
                    />
                    <span className="text-xs text-slate-200">{sev}</span>
                  </label>
                ))}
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
          </aside>
        )}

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
                onClick={resetOverview}
                className="font-mono text-sky-400 hover:underline"
              >
                example.com
              </button>
              {(focusedCategoryId || focusedSubdomainId) && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                  <span className="font-mono text-slate-200">
                    {focusedCategoryId ? "Web Assets" : focusedSubdomainId?.replace("sub-", "")}
                  </span>
                </>
              )}
              <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[11px] text-slate-400">
                {focusedCategoryId
                  ? "5 Rings · 50 Web Assets"
                  : focusedSubdomainId
                    ? "Radial View"
                    : `Overview · ${OVERVIEW_CATEGORIES.length} Categories · ${SUBDOMAINS.length} Subdomains`}
              </span>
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
                onClick={() => {
                  if (focusedCategoryId) resetOverview()
                  else {
                    setFocusedCategoryId("cat-web-assets")
                    setFocusedSubdomainId(null)
                    setSelectedNodeId("cat-web-assets")
                    setZoom(0.56)
                    setPan({ x: 0, y: 0 })
                  }
                }}
                className="text-sky-400 hover:underline"
              >
                {focusedCategoryId ? "Exit Web Assets" : "Focus Web Assets"}
              </button>
              <span className="text-slate-600">|</span>
              <button type="button" onClick={resetOverview} className="text-slate-400 hover:text-white">
                Reset Overview
              </button>
            </div>
          </div>

          {/* Graph Viewport */}
          <div
            className="relative flex-1 cursor-grab overflow-hidden select-none active:cursor-grabbing"
            onMouseDown={(e) => {
              if ((e.target as HTMLElement).closest("button")) return
              isPanningRef.current = true
              didPanRef.current = false
              panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
            }}
            onMouseMove={(e) => {
              if (!isPanningRef.current) return
              const nx = e.clientX - panStartRef.current.x
              const ny = e.clientY - panStartRef.current.y
              if (Math.abs(nx - pan.x) > 4 || Math.abs(ny - pan.y) > 4) {
                didPanRef.current = true
              }
              setPan({ x: nx, y: ny })
            }}
            onMouseUp={(e) => {
              const wasPanning = isPanningRef.current
              isPanningRef.current = false
              if (wasPanning && !didPanRef.current && !(e.target as HTMLElement).closest("button")) {
                navigateBack()
              }
            }}
          >
            <div
              className="absolute inset-0 origin-center"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
            >
              <svg width={1200} height={900} viewBox="0 0 1200 900" className="pointer-events-none overflow-visible">
                {(() => {
                  const SECTOR_COUNT = 6
                  const isOverview = !focusedCategoryId && !focusedSubdomainId && !showDomainCategories
                  const trunkHubs = new Map<number, { x: number; y: number; angle: number; hovered: boolean }>()
                  if (isOverview) {
                    filteredEdges.forEach((e) => {
                      if (!e.subtle) return
                      const n2 = nodeMap.get(e.to)
                      if (!n2) return
                      const angle = Math.atan2(n2.y - CENTER_Y, n2.x - CENTER_X)
                      const norm = (angle + Math.PI * 2) % (Math.PI * 2)
                      const sector = Math.floor((norm / (Math.PI * 2)) * SECTOR_COUNT) % SECTOR_COUNT
                      if (!trunkHubs.has(sector)) {
                        const hubAngle = ((sector + 0.5) / SECTOR_COUNT) * Math.PI * 2
                        trunkHubs.set(sector, {
                          x: CENTER_X + Math.cos(hubAngle) * 84,
                          y: CENTER_Y + Math.sin(hubAngle) * 84,
                          angle: hubAngle,
                          hovered: false,
                        })
                      }
                      if (hoveredNodeId && (hoveredNodeId === e.from || hoveredNodeId === e.to)) {
                        trunkHubs.get(sector)!.hovered = true
                      }
                    })
                  }

                  const trunkLines = Array.from(trunkHubs.entries()).map(([sector, hub]) => (
                    <path
                      key={`trunk-${sector}`}
                      d={`M ${CENTER_X} ${CENTER_Y} L ${hub.x.toFixed(1)} ${hub.y.toFixed(1)}`}
                      fill="none"
                      stroke={hub.hovered ? "#3B82F6" : "#D1D5DB"}
                      strokeWidth={hub.hovered ? 1.6 : 0.75}
                      strokeOpacity={hub.hovered ? 0.95 : 0.65}
                      className="transition-colors duration-150"
                    />
                  ))

                  const edgePaths = [...filteredEdges]
                    .sort((a, b) => {
                      const aHov = hoveredNodeId && (a.from === hoveredNodeId || a.to === hoveredNodeId) ? 1 : 0
                      const bHov = hoveredNodeId && (b.from === hoveredNodeId || b.to === hoveredNodeId) ? 1 : 0
                      return aHov - bHov
                    })
                    .map((edge, idx) => {
                      const n1 = nodeMap.get(edge.from)
                      const n2 = nodeMap.get(edge.to)
                      if (!n1 || !n2) return null
                      const isHoveredEdge =
                        Boolean(hoveredNodeId) &&
                        (hoveredNodeId === edge.from || hoveredNodeId === edge.to)

                      let startX = n1.x
                      let startY = n1.y
                      let d = ""
                      if (isOverview && edge.subtle) {
                        const angle = Math.atan2(n2.y - CENTER_Y, n2.x - CENTER_X)
                        const norm = (angle + Math.PI * 2) % (Math.PI * 2)
                        const sector = Math.floor((norm / (Math.PI * 2)) * SECTOR_COUNT) % SECTOR_COUNT
                        const hub = trunkHubs.get(sector)
                        if (hub) {
                          startX = hub.x
                          startY = hub.y
                          const distFromHub = Math.hypot(n2.x - startX, n2.y - startY) || 1
                          const c1x = startX + Math.cos(hub.angle) * (distFromHub * 0.42)
                          const c1y = startY + Math.sin(hub.angle) * (distFromHub * 0.42)
                          const c2x = n2.x - Math.cos(angle) * (distFromHub * 0.32)
                          const c2y = n2.y - Math.sin(angle) * (distFromHub * 0.32)
                          d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${n2.x.toFixed(1)} ${n2.y.toFixed(1)}`
                        }
                      }

                      if (!d) {
                        const dx = n2.x - startX
                        const dy = n2.y - startY
                        const dist = Math.hypot(dx, dy) || 1
                        const curveOffset = Math.min(22, dist * 0.12)
                        const perpX = -dy / dist
                        const perpY = dx / dist
                        const c1x = startX + dx * 0.35 + perpX * curveOffset
                        const c1y = startY + dy * 0.35 + perpY * curveOffset
                        const c2x = startX + dx * 0.68 + perpX * (curveOffset * 0.45)
                        const c2y = startY + dy * 0.68 + perpY * (curveOffset * 0.45)
                        d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${n2.x.toFixed(1)} ${n2.y.toFixed(1)}`
                      }
                      return (
                        <path
                          key={`${edge.from}-${edge.to}-${idx}`}
                          d={d}
                          fill="none"
                          stroke={isHoveredEdge ? "#3B82F6" : "#D1D5DB"}
                          strokeWidth={isHoveredEdge ? 1.6 : 0.75}
                          strokeOpacity={isHoveredEdge ? 0.95 : edge.subtle ? 0.45 : 0.65}
                          className="transition-colors duration-150"
                        />
                      )
                    })

                  return (
                    <>
                      {trunkLines}
                      {edgePaths}
                    </>
                  )
                })()}
              </svg>

              <div className="absolute top-0 left-0 z-10 h-[900px] w-[1200px]">
                {filteredNodes.map((node) => {
                  const catMeta = ASSET_CATEGORIES.find((c) => c.id === node.category) || ASSET_CATEGORIES[1]
                  const isSelected = selectedNodeId === node.id
                  const isMain = node.id === "domain-example.com"
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onMouseEnter={(e) => {
                        setHoveredNodeId(node.id)
                        setTooltipPos({ x: e.clientX + 12, y: e.clientY + 12 })
                      }}
                      onMouseLeave={() => {
                        setHoveredNodeId(null)
                        setTooltipPos(null)
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (node.id === "domain-example.com") {
                          setShowDomainCategories((v) => !v)
                          setSelectedNodeId("domain-example.com")
                          return
                        }
                        if (node.isOverviewCategory) {
                          if (focusedCategoryId === node.id) resetOverview()
                          else {
                            setFocusedCategoryId(node.id)
                            setFocusedSubdomainId(null)
                            setSelectedNodeId(node.id)
                            setZoom(0.56)
                            setPan({ x: 0, y: 0 })
                          }
                          return
                        }
                        if (node.category === "subdomain") {
                          if (focusedSubdomainId === node.id) {
                            navigateBack()
                            return
                          }
                          setFocusedCategoryId(null)
                          setShowDomainCategories(false)
                          setFocusedSubdomainId(node.id)
                          setSelectedNodeId(node.id)
                          setZoom(0.85)
                          setPan({ x: 0, y: 0 })
                          return
                        }
                        if (selectedNodeId === node.id) {
                          navigateBack()
                          return
                        }
                        setSelectedNodeId(node.id)
                      }}
                      style={{ left: `${node.x}px`, top: `${node.y}px` }}
                      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus:outline-none"
                    >
                      {isMain ? (
                        <>
                          <div
                            className={`flex h-14 w-14 items-center justify-center rounded-full bg-sky-600 text-white shadow-md ${
                              isSelected ? "ring-2 ring-sky-400 ring-offset-2 ring-offset-[#0B0F18]" : ""
                            }`}
                          >
                            <Globe className="h-6 w-6" />
                          </div>
                          <span className="mt-1 rounded border border-white/15 bg-[#161C2A] px-2 py-0.5 font-mono text-[11px] text-white whitespace-nowrap">
                            {node.name}
                          </span>
                        </>
                      ) : node.isRingHub && node.groupItems ? (
                        <div
                          className={`flex h-52 w-52 flex-col items-center justify-center rounded-full border bg-[#161C2A]/95 p-4 text-center shadow-md ${
                            isSelected ? "border-sky-400 ring-2 ring-sky-400/30" : "border-white/15"
                          }`}
                          style={{ borderColor: isSelected ? undefined : node.ringColor }}
                        >
                          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: node.ringColor }} />
                            <span>{node.groupItems.length} assets</span>
                          </div>
                          <div className="flex w-full flex-col gap-0.5 overflow-hidden">
                            {node.groupItems.map((itemName) => (
                              <span
                                key={itemName}
                                className="truncate font-mono text-[10px] leading-tight text-slate-200"
                              >
                                {itemName}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : node.isRingHub ? (
                        <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#161C2A] px-2.5 py-1 text-[11px] text-white whitespace-nowrap">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: node.ringColor }} />
                          {node.name}
                        </div>
                      ) : (
                        <>
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full border bg-[#161C2A] ${catMeta.color} ${
                              isSelected ? "border-sky-400 ring-2 ring-sky-400/30" : "border-white/15"
                            }`}
                          >
                            <CategoryIcon category={node.category} className="h-4 w-4" />
                          </div>
                          <span className="mt-0.5 rounded border border-white/10 bg-[#161C2A]/95 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-200 whitespace-nowrap">
                            {node.isOverviewCategory && node.countLabel
                              ? `${node.name} (${node.countLabel.replace(/[^0-9]/g, "")})`
                              : node.shortLabel ?? node.name}
                          </span>
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {filteredNodes.length === 0 && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B0F18] p-6 text-center">
                <p className="text-sm font-medium text-white">No matching assets found</p>
                <button
                  type="button"
                  onClick={resetOverview}
                  className="mt-3 rounded bg-sky-600 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Reset Filters
                </button>
              </div>
            )}

            {hoveredNode && tooltipPos && (
              <div
                style={{ left: tooltipPos.x, top: tooltipPos.y }}
                className="pointer-events-none fixed z-40 w-56 rounded-md border border-white/15 bg-[#161C2A] p-2.5 shadow-lg"
              >
                <div className="text-xs font-medium text-white">{hoveredNode.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{hoveredNode.info}</div>
              </div>
            )}
          </div>
        </main>

        {/* G. RIGHT SIDEBAR – ASSET DETAILS */}
        <aside className="flex w-76 shrink-0 flex-col overflow-y-auto border-l border-white/[0.06] bg-[#111622]">
          <div className="flex items-start justify-between gap-2 border-b border-white/[0.06] p-3.5">
            <div className="min-w-0">
              <span className="text-[11px] font-medium tracking-wider text-sky-400 uppercase">
                {ASSET_CATEGORIES.find((c) => c.id === selectedNode?.category)?.label ?? "Asset"}
              </span>
              <h3 className="truncate text-sm font-semibold text-white">{selectedNode?.name}</h3>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-[#161C2A] px-2 py-0.5 text-[11px] text-slate-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Active
            </span>
          </div>

          <div className="flex-1 divide-y divide-white/[0.06]">
            <details open className="group">
              <summary className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/[0.03]">
                <span>Overview</span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </summary>
              <div className="space-y-1.5 px-3.5 pb-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Asset Name</span>
                  <span className="font-mono text-slate-200">{selectedNode?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status</span>
                  <span className="text-emerald-400">Active</span>
                </div>
                {selectedNode?.details?.ip && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">IP Address</span>
                    <span className="font-mono text-slate-200">{selectedNode.details.ip}</span>
                  </div>
                )}
              </div>
            </details>

            {selectedNode?.details && (
              <>
                <details open>
                  <summary className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/[0.03]">
                    <span>Ports & Services</span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </summary>
                  <div className="space-y-1 px-3.5 pb-3 font-mono text-[11px] text-slate-300">
                    {selectedNode.details.ports.map((p) => (
                      <div key={p}>{p}</div>
                    ))}
                  </div>
                </details>

                <details open>
                  <summary className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/[0.03]">
                    <span>Security Findings</span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </summary>
                  <div className="px-3.5 pb-3 text-xs">
                    {selectedNode.details.finding ? (
                      <div className="rounded border border-red-500/30 bg-red-500/10 p-2 text-red-300">
                        <div className="font-medium">{selectedNode.details.finding.title}</div>
                        <div className="mt-0.5 text-[11px]">
                          Severity: {selectedNode.details.finding.severity}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">None in this illustrative dataset.</span>
                    )}
                  </div>
                </details>
              </>
            )}
          </div>

          <div className="border-t border-white/[0.06] bg-[#161C2A] p-3 text-[11px] text-slate-400">
            Illustrative prototype data only — not verified Whalvi production scan results.
          </div>
        </aside>
      </div>
    </div>
  )
}
