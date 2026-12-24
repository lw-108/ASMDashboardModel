import { useEffect, useMemo, useRef, useState } from "react"
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  Database,
  Filter,
  Globe,
  Layers,
  Maximize2,
  Minus,
  Monitor,
  Network,
  Plus,
  RefreshCw,
  Router,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react"

interface AssetCategoryMeta {
  id: string
  label: string
  count: number
  color: string
  hex: string
}

const ASSET_CATEGORIES: AssetCategoryMeta[] = [
  { id: "domain", label: "Main Domain", count: 1, color: "text-sky-400", hex: "#38BDF8" },
  { id: "subdomain", label: "Subdomains", count: 45, color: "text-indigo-400", hex: "#818CF8" },
  { id: "ip", label: "IP Addresses", count: 18, color: "text-amber-400", hex: "#FBBF24" },
  { id: "dns", label: "DNS Records", count: 62, color: "text-sky-500", hex: "#0EA5E9" },
  { id: "port", label: "Open Ports", count: 32, color: "text-violet-400", hex: "#A78BFA" },
  { id: "service", label: "Services", count: 20, color: "text-teal-400", hex: "#2DD4BF" },
  { id: "tech", label: "Technologies", count: 14, color: "text-emerald-400", hex: "#34D399" },
  { id: "ssl", label: "SSL Certificates", count: 18, color: "text-slate-300", hex: "#94A3B8" },
  { id: "web", label: "Web Assets", count: 35, color: "text-emerald-400", hex: "#34D399" },
  { id: "finding", label: "Security Findings", count: 12, color: "text-red-400", hex: "#EF4444" },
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

const SUBDOMAINS: GraphNode[] = (() => {
  const list: GraphNode[] = []
  ;[
    { names: RING1_NAMES, ring: 1, r: RING_RADII[0], offset: 0.28 },
    { names: RING2_NAMES, ring: 2, r: RING_RADII[1], offset: 0.0 },
    { names: RING3_NAMES, ring: 3, r: RING_RADII[2], offset: 0.14 },
    { names: RING4_NAMES, ring: 4, r: RING_RADII[3], offset: 0.22 },
  ].forEach(({ names, ring, r, offset }) => {
    names.forEach((name, idx) => {
      const angle = (idx / names.length) * Math.PI * 2 - Math.PI / 2 + offset
      const det: SubdomainDetails = SUBDOMAIN_DETAILS[name] || {
        ip: `192.0.2.${40 + (idx % 12)}`,
        dns: [`A: 192.0.2.${40 + (idx % 12)}`],
        ports: ["443 / HTTPS"],
        services: ["HTTPS"],
        tech: ["Nginx"],
        ssl: { issuer: "Let's Encrypt", status: "Valid", hostname: name, expiry: "2027-06-01" },
        web: { url: `https://${name}`, status: "200", title: name.split(".")[0].toUpperCase() },
        finding: null,
      }
      list.push({
        id: `sub-${name}`,
        name,
        category: "subdomain",
        x: CENTER_X + Math.cos(angle) * r,
        y: CENTER_Y + Math.sin(angle) * r,
        severity: det.finding ? det.finding.severity : "Informational",
        info: `Ring ${ring} · IP: ${det.ip}`,
        details: det,
      })
    })
  })
  return list
})()

const OVERVIEW_CATEGORIES = [
  { id: "cat-web-assets", name: "Web Assets", category: "web", countLabel: "132 assets", rel: "HOSTS", info: "132 web assets · Click to view 14-cluster topology", severity: "Informational" },
  { id: "cat-ip-addresses", name: "IP Addresses", category: "ip", countLabel: "50 assets", rel: "RESOLVES_TO", info: "50 IPv4 / IPv6 addresses", severity: "Informational" },
  { id: "cat-cloud-assets", name: "Cloud Assets", category: "service", countLabel: "50 assets", rel: "RUNS", info: "50 AWS, Azure & GCP cloud assets", severity: "Informational" },
  { id: "cat-dns-assets", name: "DNS Assets", category: "dns", countLabel: "50 assets", rel: "HAS_DNS_RECORD", info: "50 DNS records", severity: "Informational" },
  { id: "cat-network-services", name: "Network Services", category: "port", countLabel: "50 assets", rel: "EXPOSES", info: "50 network services & ports", severity: "Informational" },
  { id: "cat-security-findings", name: "Security Findings", category: "finding", countLabel: "50 findings", rel: "HAS_FINDING", info: "50 security findings", severity: "High" },
]

const WEB_RING_DIST = 370
const WEB_RING_RADIUS = 110
const WEB_RING_META = [
  { ringNum: 1, label: "Ring 1 · 1–10", color: "#0EA5E9", tech: ["Nginx", "React"], port: "443 / HTTPS", svc: "HTTPS" },
  { ringNum: 2, label: "Ring 2 · 11–20", color: "#34D399", tech: ["Envoy", "Node.js"], port: "443 / HTTPS", svc: "HTTPS" },
  { ringNum: 3, label: "Ring 3 · 21–30", color: "#818CF8", tech: ["Cloudflare", "Next.js"], port: "443 / HTTPS", svc: "HTTPS" },
  { ringNum: 4, label: "Ring 4 · 31–40", color: "#F59E0B", tech: ["Apache", "GraphQL"], port: "8443 / HTTPS", svc: "HTTPS" },
  { ringNum: 5, label: "Ring 5 · 41–50", color: "#2DD4BF", tech: ["Kong", "Go"], port: "8080 / HTTP", svc: "HTTP" },
]
const WEB_ASSET_RING_CENTERS = WEB_RING_META.map((meta, idx) => {
  const angle = -Math.PI / 2 + (idx / 5) * Math.PI * 2
  return {
    ...meta,
    angle,
    cx: CENTER_X + Math.cos(angle) * WEB_RING_DIST,
    cy: CENTER_Y + Math.sin(angle) * WEB_RING_DIST,
  }
})

const WEB_ASSET_PREFIXES = [
  "app", "api", "portal", "auth", "sso", "admin", "cdn", "edge", "docs", "status",
  "shop", "pay", "checkout", "billing", "webhooks", "search", "media", "static", "assets", "reports",
  "dashboard", "analytics", "metrics", "console", "gateway", "v1-api", "v2-api", "mobile-api", "partner", "b2b",
  "staging", "beta", "sandbox", "qa", "dev-portal", "preview", "demo", "support", "help", "community",
  "blog", "cms", "store", "orders", "accounts", "profile", "upload", "files", "cdn-eu", "cdn-us",
]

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
  })
  return list
})()

function CategoryIcon({ category, className = "w-4 h-4" }: { category: string; className?: string }) {
  switch (category) {
    case "domain":
      return <Globe className={className} />
    case "subdomain":
      return <Network className={className} />
    case "ip":
      return <Server className={className} />
    case "dns":
      return <Database className={className} />
    case "port":
      return <Router className={className} />
    case "service":
      return <Cpu className={className} />
    case "tech":
      return <Layers className={className} />
    case "ssl":
      return <ShieldCheck className={className} />
    case "web":
      return <Monitor className={className} />
    case "finding":
      return <ShieldAlert className={className} />
    default:
      return <Globe className={className} />
  }
}

const WEB_ASSETS_132: GraphNode[] = Array.from({ length: 132 }, (_, idx) => {
  const base = WEB_ASSETS_50[idx % WEB_ASSETS_50.length]
  const assetNum = idx + 1
  const prefix = WEB_ASSET_PREFIXES[idx] || `${WEB_ASSET_PREFIXES[idx % WEB_ASSET_PREFIXES.length]}-${Math.floor(idx / WEB_ASSET_PREFIXES.length) + 1}`
  const hostname = `${prefix}.example.com`
  return {
    ...base,
    id: `web-asset-${assetNum}`,
    name: hostname,
    shortLabel: `${assetNum}. ${prefix}`,
  }
})

function getCategoryAssets(cat: { id: string; name: string; category: string }): GraphNode[] {
  if (cat.id === "cat-web-assets") return WEB_ASSETS_132
  return WEB_ASSETS_50.map((asset, idx) => {
    const num = idx + 1
    const ip = asset.details?.ip ?? `192.0.2.${10 + num}`
    let name = asset.name
    let shortLabel = asset.shortLabel
    if (cat.category === "ip") {
      name = ip
      shortLabel = `${num}. ${ip}`
    } else if (cat.category === "dns") {
      const rTypes = ["A", "AAAA", "CNAME", "MX", "TXT"]
      const rt = rTypes[idx % rTypes.length]
      name = `${rt}: ${asset.name}`
      shortLabel = `${num}. ${rt} ${asset.name.split(".")[0]}`
    } else if (cat.category === "port") {
      const ports = ["443/HTTPS", "80/HTTP", "22/SSH", "5432/PG", "6379/Redis"]
      const port = ports[idx % ports.length]
      name = `${port} (${asset.name.split(".")[0]})`
      shortLabel = `${num}. ${port}`
    } else if (cat.category === "service") {
      const clouds = ["aws-ec2", "aws-s3", "azure-vm", "gcp-gke", "aws-rds"]
      const cName = clouds[idx % clouds.length]
      name = `${cName}-${num}.example.com`
      shortLabel = `${num}. ${cName}-${num}`
    } else if (cat.category === "finding") {
      name = `CVE-2026-${1000 + num}`
      shortLabel = `${num}. CVE-${1000 + num}`
    }
    return {
      ...asset,
      id: `${cat.id}-${asset.id}`,
      name,
      shortLabel,
      category: cat.category,
    }
  })
}

export function TopologyPanel() {
  const [showFilters, setShowFilters] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  const [exactSearchQuery, setExactSearchQuery] = useState("")
  const [visibleCategories, setVisibleCategories] = useState<Set<string>>(
    () => new Set(ASSET_CATEGORIES.map((c) => c.id))
  )
  const [visibleSeverities, setVisibleSeverities] = useState<Set<string>>(
    () => new Set(SEVERITIES)
  )
  const [visibleRelTypes, setVisibleRelTypes] = useState<Set<string>>(
    () => new Set(REL_TYPES)
  )

  const [focusedCategoryId, setFocusedCategoryId] = useState<string | null>(null)
  const [focusedSubdomainId, setFocusedSubdomainId] = useState<string | null>(null)
  const [showDomainCategories, setShowDomainCategories] = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("domain-example.com")
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null)

  const [zoom, setZoom] = useState(0.62)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const isPanningRef = useRef(false)
  const didPanRef = useRef(false)
  const panStartRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (!isRefreshing) return
    const t = setTimeout(() => setIsRefreshing(false), 450)
    return () => clearTimeout(t)
  }, [isRefreshing])

  const graph = useMemo(() => {
    if (focusedCategoryId) {
      const activeCat =
        OVERVIEW_CATEGORIES.find((c) => c.id === focusedCategoryId) ||
        OVERVIEW_CATEGORIES[0]
      const center: GraphNode = {
        id: activeCat.id,
        name: activeCat.name,
        countLabel: activeCat.countLabel,
        category: activeCat.category,
        x: CENTER_X,
        y: CENTER_Y,
        isCenterFocus: true,
        severity: activeCat.severity,
        info: `${activeCat.name} (${activeCat.countLabel})`,
      }
      const nodes: GraphNode[] = [center]
      const edges: GraphEdge[] = []
      const categoryAssets = getCategoryAssets(activeCat)
      const CHUNK_SIZE = 10
      const chunks: GraphNode[][] = []
      for (let offset = 0; offset < categoryAssets.length; offset += CHUNK_SIZE) {
        chunks.push(categoryAssets.slice(offset, offset + CHUNK_SIZE))
      }

      let groupOffset = 0
      let levelIdx = 0
      let levelCapacity = 5
      while (groupOffset < chunks.length) {
        const levelGroups = chunks.slice(groupOffset, groupOffset + levelCapacity)
        const levelRadius = 250 + levelIdx * 250
        levelGroups.forEach((slice, gIdx) => {
          const cIdx = groupOffset + gIdx
          const clusterAngle =
            -Math.PI / 2 +
            (gIdx / Math.max(1, levelGroups.length)) * Math.PI * 2 +
            (levelIdx % 2 === 1 ? 0.25 : 0)
          const cx = CENTER_X + Math.cos(clusterAngle) * levelRadius
          const cy = CENTER_Y + Math.sin(clusterAngle) * levelRadius
          const rc = WEB_RING_META[cIdx % WEB_RING_META.length]
          const hubId = `${activeCat.id}-cluster-${cIdx + 1}`
          const circleRadius = slice.length <= 2 ? 42 : 78
          nodes.push({
            id: hubId,
            name: `Group ${cIdx + 1} (${slice.length})`,
            category: activeCat.category,
            ringColor: rc.color,
            x: cx,
            y: cy,
            isRingHub: true,
            severity: "Informational",
            info: `${slice.length} assets in Group ${cIdx + 1} (Level ${levelIdx + 1})`,
          })
          edges.push({
            from: center.id,
            to: hubId,
            label: activeCat.rel,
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

    const rootNode: GraphNode = {
      id: "domain-example.com",
      name: "example.com",
      category: "domain",
      x: focusedSubdomainId ? CENTER_X - 310 : CENTER_X,
      y: focusedSubdomainId ? CENTER_Y - 210 : CENTER_Y,
      severity: "Informational",
      info: "Main Domain · Click Web Assets to explore its 50 child assets across 5 rings",
    }

    if (focusedSubdomainId) {
      const targetSub = SUBDOMAINS.find((s) => s.id === focusedSubdomainId)
      if (!targetSub) return { nodes: [rootNode], edges: [] as GraphEdge[] }
      const focusedSub: GraphNode = {
        ...targetSub,
        x: CENTER_X,
        y: CENTER_Y,
        isCenterFocus: true,
        info: "Selected Subdomain (Click Back to Overview to return)",
      }
      const nodes: GraphNode[] = [rootNode, focusedSub]
      const edges: GraphEdge[] = [{ from: rootNode.id, to: focusedSub.id, label: "HAS_SUBDOMAIN" }]
      const d = targetSub.details!
      const childItems: Array<{ id: string; name: string; category: string; rel: string; info: string; severity: string }> = []
      if (d.ip) childItems.push({ id: `ip-${d.ip}`, name: d.ip, category: "ip", rel: "RESOLVES_TO", info: "IPv4 Host", severity: "Informational" })
      d.dns.forEach((r, i) => childItems.push({ id: `dns-${i}`, name: r, category: "dns", rel: "HAS_DNS_RECORD", info: "DNS Record", severity: "Informational" }))
      d.ports.forEach((p, i) => childItems.push({ id: `port-${i}`, name: p, category: "port", rel: "EXPOSES", info: "Open Port", severity: "Informational" }))
      d.tech.forEach((t, i) => childItems.push({ id: `tech-${i}`, name: t, category: "tech", rel: "IDENTIFIED_AS", info: "Detected Technology", severity: "Informational" }))
      if (d.ssl) childItems.push({ id: "ssl-cert", name: `${d.ssl.issuer} (${d.ssl.status})`, category: "ssl", rel: "USES_CERTIFICATE", info: `Expires ${d.ssl.expiry}`, severity: "Informational" })
      if (d.web) childItems.push({ id: "web-ep", name: `${d.web.title} (${d.web.status})`, category: "web", rel: "HOSTS", info: d.web.url, severity: "Informational" })
      if (d.finding) childItems.push({ id: "sec-find", name: d.finding.title, category: "finding", rel: "HAS_FINDING", info: `${d.finding.severity} · ${d.finding.status}`, severity: d.finding.severity })

      childItems.forEach((item, idx) => {
        const angle = -Math.PI / 2 + (idx / Math.max(1, childItems.length)) * Math.PI * 2
        const r = 220
        nodes.push({
          ...item,
          x: CENTER_X + Math.cos(angle) * r,
          y: CENTER_Y + Math.sin(angle) * r,
          parentSub: focusedSub,
        })
        edges.push({ from: focusedSub.id, to: item.id, label: item.rel })
      })
      return { nodes, edges }
    }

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

  const navigateBack = () => {
    if (focusedCategoryId) {
      setFocusedCategoryId(null)
      setSelectedNodeId("domain-example.com")
      setZoom(0.62)
      setPan({ x: 0, y: 0 })
      return
    }
    if (focusedSubdomainId) {
      setFocusedSubdomainId(null)
      setSelectedNodeId("domain-example.com")
      setZoom(0.62)
      setPan({ x: 0, y: 0 })
      return
    }
    if (showDomainCategories) {
      setShowDomainCategories(false)
      setSelectedNodeId("domain-example.com")
    }
  }

  const resetOverview = () => {
    setFocusedCategoryId(null)
    setFocusedSubdomainId(null)
    setShowDomainCategories(false)
    setExactSearchQuery("")
    setSearchInput("")
    setSelectedNodeId("domain-example.com")
    setZoom(0.62)
    setPan({ x: 0, y: 0 })
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-white/[0.06] bg-[#0B0F18] text-[#EEF1F7]">
      {/* A. TOP CONTROL BAR */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#111622] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[14.5px] font-semibold text-white">ASM Attack Surface</h2>
          <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[11px] text-slate-400">
            Illustrative Sample
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded border border-white/10 bg-[#161C2A] px-2.5 py-1 text-xs">
            <Globe className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-mono text-slate-200">example.com</span>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
                if (!e.target.value.trim()) setExactSearchQuery("")
              }}
              placeholder="Search domain, subdomain, IP or asset"
              className="h-8 w-60 rounded border border-white/10 bg-[#161C2A] pr-2.5 pl-8 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-500"
            />
          </form>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-white/10 bg-[#161C2A] px-2.5 text-xs text-slate-200 hover:bg-white/[0.06]"
          >
            <Filter className="h-3.5 w-3.5" />
            Filters
          </button>

          <button
            type="button"
            title="Refresh topology"
            onClick={() => setIsRefreshing(true)}
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/10 bg-[#161C2A] text-slate-300 hover:bg-white/[0.06]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              setZoom(focusedCategoryId ? 0.56 : focusedSubdomainId ? 0.85 : 0.62)
              setPan({ x: 0, y: 0 })
            }}
            className="inline-flex h-8 items-center gap-1 rounded border border-white/10 bg-[#161C2A] px-2.5 text-xs text-slate-200 hover:bg-white/[0.06]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Fit
          </button>

          <div className="flex h-8 items-center rounded border border-white/10 bg-[#161C2A]">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.15).toFixed(2)))}
              className="flex h-full w-7 items-center justify-center text-slate-300 hover:bg-white/[0.06]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 border-x border-white/10 text-center font-mono text-[11px] text-slate-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
              className="flex h-full w-7 items-center justify-center text-slate-300 hover:bg-white/[0.06]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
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
            <div className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded ${stat.cls}`}>
                <stat.icon className="h-4 w-4" />
              </span>
              <span className="text-xs text-slate-400">{stat.label}</span>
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
              </div>
              <div className="space-y-1">
                {ASSET_CATEGORIES.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex cursor-pointer items-center justify-between rounded px-1.5 py-1 hover:bg-white/[0.04]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={visibleCategories.has(cat.id)}
                        onChange={(e) => {
                          const next = new Set(visibleCategories)
                          if (e.target.checked) next.add(cat.id)
                          else next.delete(cat.id)
                          setVisibleCategories(next)
                        }}
                        className="rounded border-white/20 bg-[#161C2A] text-sky-500"
                      />
                      <span className={cat.color}>
                        <CategoryIcon category={cat.id} className="h-3.5 w-3.5" />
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

            <div className="border-t border-white/[0.06] pt-3">
              <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Relationship Types
              </div>
              <div className="space-y-1">
                {REL_TYPES.map((rel) => (
                  <label
                    key={rel}
                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-0.5 hover:bg-white/[0.04]"
                  >
                    <input
                      type="checkbox"
                      checked={visibleRelTypes.has(rel)}
                      onChange={(e) => {
                        const next = new Set(visibleRelTypes)
                        if (e.target.checked) next.add(rel)
                        else next.delete(rel)
                        setVisibleRelTypes(next)
                      }}
                      className="rounded border-white/20 bg-[#161C2A] text-sky-500"
                    />
                    <span className="truncate font-mono text-[11px] text-slate-400">{rel}</span>
                  </label>
                ))}
              </div>
            </div>
          </aside>
        )}

        {/* D. CENTER – INTERACTIVE TOPOLOGY GRAPH */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0B0F18]">
          {/* Breadcrumb Bar */}
          <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#111622] px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2">
              {(focusedCategoryId || focusedSubdomainId) && (
                <button
                  type="button"
                  onClick={resetOverview}
                  className="rounded border border-white/10 bg-[#161C2A] px-2 py-0.5 text-[11px] text-slate-200 hover:bg-white/[0.06]"
                >
                  ← Back to Overview
                </button>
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

            <div className="flex items-center gap-2 text-[11px]">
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
