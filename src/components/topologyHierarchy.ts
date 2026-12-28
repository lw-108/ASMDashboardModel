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
