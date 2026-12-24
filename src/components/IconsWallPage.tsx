import { useMemo, useRef, useState, type ReactNode } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  AtSign,
  Ban,
  Bell,
  Bot,
  Building2,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Code2,
  Copy,
  Cpu,
  CreditCard,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Fingerprint,
  Folder,
  Globe,
  Headphones,
  HelpCircle,
  Inbox,
  Info,
  KeyRound,
  Layers,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Moon,
  MoreHorizontal,
  Network,
  Palette,
  Paperclip,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Unlock,
  UploadCloud,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import {
  ClientAvatarIcon,
  CybercriminalIcon,
  ExposureVectorIcon,
  NationStateIcon,
  SidebarAskIcon,
  SidebarAssetsIcon,
  SidebarAttacksIcon,
  SidebarChangesIcon,
  SidebarCollapseIcon,
  SidebarCompromisedIcon,
  SidebarDashboardIcon,
  SidebarEnginesIcon,
  SidebarExposureIcon,
  SidebarFindingsIcon,
  SidebarGraphIcon,
  SidebarIntegrationsIcon,
  SidebarJobRegistryIcon,
  SidebarMalwareIcon,
  SidebarPlanIcon,
  SidebarReportExportIcon,
  SidebarScansIcon,
  SidebarServiceDeskIcon,
  SidebarSettingsIcon,
  SidebarSuspiciousIpIcon,
  SidebarTargetsIcon,
  SidebarThreatsIcon,
  SidebarTopologyIcon,
  SidebarUrlsIcon,
} from "@/components/icons"

import { TechIcon } from "@/components/TechIcon"

type IconCategory =
  | "All"
  | "Custom App"
  | "CDN Tech"
  | "Security"
  | "Navigation"
  | "Actions"
  | "Status & Data"

interface WallIconItem {
  id: string
  name: string
  category: Exclude<IconCategory, "All">
  node: ReactNode
}

const CATEGORIES: IconCategory[] = [
  "All",
  "Custom App",
  "CDN Tech",
  "Security",
  "Navigation",
  "Actions",
  "Status & Data",
]

const CDN_TECH_ICONS = [
  "Nginx",
  "OpenResty",
  "Express",
  "HSTS",
  "Apache",
  "ArgoCD",
  "ASP.NET",
  "AWS",
  "AWS S3",
  "Cloudflare",
  "Docusaurus",
  "Envoy",
  "Fastly",
  "Go",
  "Grafana",
  "GraphQL",
  "gRPC",
  "Java",
  "Jenkins",
  "Jetty",
  "jQuery",
  "Keycloak",
  "Kong Gateway",
  "Kubernetes",
  "Laravel",
  "Windows Server",
  "Next.js",
  "Node.js",
  "Okta",
  "OpenSSH",
  "OpenSSL",
  "OpenVPN",
  "PAN-OS",
  "PHP",
  "PostgreSQL",
  "Prometheus",
  "React",
  "Redis",
  "Stripe",
  "Swagger UI",
  "Tailwind CSS",
  "Ubuntu",
] as const

const ICON_WALL: WallIconItem[] = [
  // Custom App SVG Icons from @/components/icons
  { id: "c-dashboard", name: "SidebarDashboardIcon", category: "Custom App", node: <SidebarDashboardIcon active className="h-6 w-6" /> },
  { id: "c-ask", name: "SidebarAskIcon", category: "Custom App", node: <SidebarAskIcon active className="h-6 w-6" /> },
  { id: "c-targets", name: "SidebarTargetsIcon", category: "Custom App", node: <SidebarTargetsIcon active className="h-6 w-6" /> },
  { id: "c-assets", name: "SidebarAssetsIcon", category: "Custom App", node: <SidebarAssetsIcon active className="h-6 w-6" /> },
  { id: "c-urls", name: "SidebarUrlsIcon", category: "Custom App", node: <SidebarUrlsIcon active className="h-6 w-6" /> },
  { id: "c-topology", name: "SidebarTopologyIcon", category: "Custom App", node: <SidebarTopologyIcon active className="h-6 w-6" /> },
  { id: "c-findings", name: "SidebarFindingsIcon", category: "Custom App", node: <SidebarFindingsIcon active className="h-6 w-6" /> },
  { id: "c-exposure", name: "SidebarExposureIcon", category: "Custom App", node: <SidebarExposureIcon active className="h-6 w-6" /> },
  { id: "c-changes", name: "SidebarChangesIcon", category: "Custom App", node: <SidebarChangesIcon active className="h-6 w-6" /> },
  { id: "c-report", name: "SidebarReportExportIcon", category: "Custom App", node: <SidebarReportExportIcon active className="h-6 w-6" /> },
  { id: "c-engines", name: "SidebarEnginesIcon", category: "Custom App", node: <SidebarEnginesIcon active className="h-6 w-6" /> },
  { id: "c-scans", name: "SidebarScansIcon", category: "Custom App", node: <SidebarScansIcon active className="h-6 w-6" /> },
  { id: "c-jobs", name: "SidebarJobRegistryIcon", category: "Custom App", node: <SidebarJobRegistryIcon active className="h-6 w-6" /> },
  { id: "c-integrations", name: "SidebarIntegrationsIcon", category: "Custom App", node: <SidebarIntegrationsIcon active className="h-6 w-6" /> },
  { id: "c-plan", name: "SidebarPlanIcon", category: "Custom App", node: <SidebarPlanIcon active className="h-6 w-6" /> },
  { id: "c-threats", name: "SidebarThreatsIcon", category: "Custom App", node: <SidebarThreatsIcon active className="h-6 w-6" /> },
  { id: "c-compromised", name: "SidebarCompromisedIcon", category: "Custom App", node: <SidebarCompromisedIcon active className="h-6 w-6" /> },
  { id: "c-malware", name: "SidebarMalwareIcon", category: "Custom App", node: <SidebarMalwareIcon active className="h-6 w-6" /> },
  { id: "c-attacks", name: "SidebarAttacksIcon", category: "Custom App", node: <SidebarAttacksIcon active className="h-6 w-6" /> },
  { id: "c-susp-ip", name: "SidebarSuspiciousIpIcon", category: "Custom App", node: <SidebarSuspiciousIpIcon active className="h-6 w-6" /> },
  { id: "c-graph", name: "SidebarGraphIcon", category: "Custom App", node: <SidebarGraphIcon active className="h-6 w-6" /> },
  { id: "c-desk", name: "SidebarServiceDeskIcon", category: "Custom App", node: <SidebarServiceDeskIcon active className="h-6 w-6" /> },
  { id: "c-settings", name: "SidebarSettingsIcon", category: "Custom App", node: <SidebarSettingsIcon active className="h-6 w-6" /> },
  { id: "c-collapse", name: "SidebarCollapseIcon", category: "Custom App", node: <SidebarCollapseIcon collapsed={false} /> },
  { id: "c-avatar", name: "ClientAvatarIcon", category: "Custom App", node: <ClientAvatarIcon className="h-6 w-6" /> },
  { id: "c-cyber", name: "CybercriminalIcon", category: "Custom App", node: <CybercriminalIcon className="h-6 w-6" /> },
  { id: "c-nation", name: "NationStateIcon", category: "Custom App", node: <NationStateIcon className="h-6 w-6" /> },
  { id: "c-exp-cve", name: "ExposureVector (CVE)", category: "Custom App", node: <ExposureVectorIcon vector="cve" className="h-6 w-6" /> },
  { id: "c-exp-cloud", name: "ExposureVector (Cloud)", category: "Custom App", node: <ExposureVectorIcon vector="cloud" className="h-6 w-6" /> },
  { id: "c-exp-ports", name: "ExposureVector (Ports)", category: "Custom App", node: <ExposureVectorIcon vector="ports" className="h-6 w-6" /> },
  { id: "c-exp-web", name: "ExposureVector (Web)", category: "Custom App", node: <ExposureVectorIcon vector="web" className="h-6 w-6" /> },
  { id: "c-exp-tls", name: "ExposureVector (TLS)", category: "Custom App", node: <ExposureVectorIcon vector="tls" className="h-6 w-6" /> },

  // CDN & Local Technology Icons (via TechIcon)
  ...CDN_TECH_ICONS.map((name) => ({
    id: `cdn-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name,
    category: "CDN Tech" as const,
    node: <TechIcon name={name} className="h-6 w-6" />,
  })),

  // Security & Infra
  { id: "l-shield", name: "Shield", category: "Security", node: <Shield className="h-5 w-5" /> },
  { id: "l-shield-alert", name: "ShieldAlert", category: "Security", node: <ShieldAlert className="h-5 w-5" /> },
  { id: "l-shield-check", name: "ShieldCheck", category: "Security", node: <ShieldCheck className="h-5 w-5" /> },
  { id: "l-lock", name: "Lock", category: "Security", node: <Lock className="h-5 w-5" /> },
  { id: "l-unlock", name: "Unlock", category: "Security", node: <Unlock className="h-5 w-5" /> },
  { id: "l-key", name: "KeyRound", category: "Security", node: <KeyRound className="h-5 w-5" /> },
  { id: "l-fingerprint", name: "Fingerprint", category: "Security", node: <Fingerprint className="h-5 w-5" /> },
  { id: "l-ban", name: "Ban", category: "Security", node: <Ban className="h-5 w-5" /> },
  { id: "l-globe", name: "Globe", category: "Security", node: <Globe className="h-5 w-5" /> },
  { id: "l-server", name: "Server", category: "Security", node: <Server className="h-5 w-5" /> },
  { id: "l-db", name: "Database", category: "Security", node: <Database className="h-5 w-5" /> },
  { id: "l-cloud", name: "Cloud", category: "Security", node: <Cloud className="h-5 w-5" /> },
  { id: "l-network", name: "Network", category: "Security", node: <Network className="h-5 w-5" /> },
  { id: "l-terminal", name: "Terminal", category: "Security", node: <Terminal className="h-5 w-5" /> },
  { id: "l-cpu", name: "Cpu", category: "Security", node: <Cpu className="h-5 w-5" /> },
  { id: "l-code", name: "Code2", category: "Security", node: <Code2 className="h-5 w-5" /> },
  { id: "l-wrench", name: "Wrench", category: "Security", node: <Wrench className="h-5 w-5" /> },
  { id: "l-monitor", name: "Monitor", category: "Security", node: <Monitor className="h-5 w-5" /> },

  // Navigation
  { id: "l-arrow-left", name: "ArrowLeft", category: "Navigation", node: <ArrowLeft className="h-5 w-5" /> },
  { id: "l-arrow-right", name: "ArrowRight", category: "Navigation", node: <ArrowRight className="h-5 w-5" /> },
  { id: "l-arrow-down", name: "ArrowDown", category: "Navigation", node: <ArrowDown className="h-5 w-5" /> },
  { id: "l-chev-left", name: "ChevronLeft", category: "Navigation", node: <ChevronLeft className="h-5 w-5" /> },
  { id: "l-chev-right", name: "ChevronRight", category: "Navigation", node: <ChevronRight className="h-5 w-5" /> },
  { id: "l-chev-down", name: "ChevronDown", category: "Navigation", node: <ChevronDown className="h-5 w-5" /> },
  { id: "l-search", name: "Search", category: "Navigation", node: <Search className="h-5 w-5" /> },
  { id: "l-filter", name: "Filter", category: "Navigation", node: <Filter className="h-5 w-5" /> },
  { id: "l-sliders", name: "SlidersHorizontal", category: "Navigation", node: <SlidersHorizontal className="h-5 w-5" /> },
  { id: "l-layers", name: "Layers", category: "Navigation", node: <Layers className="h-5 w-5" /> },
  { id: "l-more", name: "MoreHorizontal", category: "Navigation", node: <MoreHorizontal className="h-5 w-5" /> },
  { id: "l-settings", name: "Settings", category: "Navigation", node: <Settings className="h-5 w-5" /> },
  { id: "l-logout", name: "LogOut", category: "Navigation", node: <LogOut className="h-5 w-5" /> },

  // Actions
  { id: "l-plus", name: "Plus", category: "Actions", node: <Plus className="h-5 w-5" /> },
  { id: "l-minus", name: "Minus", category: "Actions", node: <Minus className="h-5 w-5" /> },
  { id: "l-x", name: "X", category: "Actions", node: <X className="h-5 w-5" /> },
  { id: "l-check", name: "Check", category: "Actions", node: <Check className="h-5 w-5" /> },
  { id: "l-check-check", name: "CheckCheck", category: "Actions", node: <CheckCheck className="h-5 w-5" /> },
  { id: "l-copy", name: "Copy", category: "Actions", node: <Copy className="h-5 w-5" /> },
  { id: "l-pencil", name: "Pencil", category: "Actions", node: <Pencil className="h-5 w-5" /> },
  { id: "l-trash", name: "Trash2", category: "Actions", node: <Trash2 className="h-5 w-5" /> },
  { id: "l-download", name: "Download", category: "Actions", node: <Download className="h-5 w-5" /> },
  { id: "l-upload", name: "UploadCloud", category: "Actions", node: <UploadCloud className="h-5 w-5" /> },
  { id: "l-play", name: "Play", category: "Actions", node: <Play className="h-5 w-5" /> },
  { id: "l-pause", name: "Pause", category: "Actions", node: <Pause className="h-5 w-5" /> },
  { id: "l-refresh", name: "RefreshCw", category: "Actions", node: <RefreshCw className="h-5 w-5" /> },
  { id: "l-rotate-ccw", name: "RotateCcw", category: "Actions", node: <RotateCcw className="h-5 w-5" /> },
  { id: "l-rotate-cw", name: "RotateCw", category: "Actions", node: <RotateCw className="h-5 w-5" /> },
  { id: "l-max", name: "Maximize2", category: "Actions", node: <Maximize2 className="h-5 w-5" /> },
  { id: "l-min", name: "Minimize2", category: "Actions", node: <Minimize2 className="h-5 w-5" /> },
  { id: "l-zoom-in", name: "ZoomIn", category: "Actions", node: <ZoomIn className="h-5 w-5" /> },
  { id: "l-zoom-out", name: "ZoomOut", category: "Actions", node: <ZoomOut className="h-5 w-5" /> },
  { id: "l-eye", name: "Eye", category: "Actions", node: <Eye className="h-5 w-5" /> },
  { id: "l-link", name: "Link2", category: "Actions", node: <Link2 className="h-5 w-5" /> },
  { id: "l-paperclip", name: "Paperclip", category: "Actions", node: <Paperclip className="h-5 w-5" /> },

  // Status & Data
  { id: "l-info", name: "Info", category: "Status & Data", node: <Info className="h-5 w-5" /> },
  { id: "l-help", name: "HelpCircle", category: "Status & Data", node: <HelpCircle className="h-5 w-5" /> },
  { id: "l-alert-circle", name: "AlertCircle", category: "Status & Data", node: <AlertCircle className="h-5 w-5" /> },
  { id: "l-alert-tri", name: "AlertTriangle", category: "Status & Data", node: <AlertTriangle className="h-5 w-5" /> },
  { id: "l-check-circle", name: "CheckCircle2", category: "Status & Data", node: <CheckCircle2 className="h-5 w-5" /> },
  { id: "l-activity", name: "Activity", category: "Status & Data", node: <Activity className="h-5 w-5" /> },
  { id: "l-bell", name: "Bell", category: "Status & Data", node: <Bell className="h-5 w-5" /> },
  { id: "l-calendar", name: "Calendar", category: "Status & Data", node: <Calendar className="h-5 w-5" /> },
  { id: "l-file-text", name: "FileText", category: "Status & Data", node: <FileText className="h-5 w-5" /> },
  { id: "l-file-sheet", name: "FileSpreadsheet", category: "Status & Data", node: <FileSpreadsheet className="h-5 w-5" /> },
  { id: "l-folder", name: "Folder", category: "Status & Data", node: <Folder className="h-5 w-5" /> },
  { id: "l-inbox", name: "Inbox", category: "Status & Data", node: <Inbox className="h-5 w-5" /> },
  { id: "l-mail", name: "Mail", category: "Status & Data", node: <Mail className="h-5 w-5" /> },
  { id: "l-building", name: "Building2", category: "Status & Data", node: <Building2 className="h-5 w-5" /> },
  { id: "l-card", name: "CreditCard", category: "Status & Data", node: <CreditCard className="h-5 w-5" /> },
  { id: "l-headphones", name: "Headphones", category: "Status & Data", node: <Headphones className="h-5 w-5" /> },
  { id: "l-bot", name: "Bot", category: "Status & Data", node: <Bot className="h-5 w-5" /> },
  { id: "l-at", name: "AtSign", category: "Status & Data", node: <AtSign className="h-5 w-5" /> },
  { id: "l-sparkles", name: "Sparkles", category: "Status & Data", node: <Sparkles className="h-5 w-5" /> },
  { id: "l-sun", name: "Sun", category: "Status & Data", node: <Sun className="h-5 w-5" /> },
  { id: "l-moon", name: "Moon", category: "Status & Data", node: <Moon className="h-5 w-5" /> },
  { id: "l-palette", name: "Palette", category: "Status & Data", node: <Palette className="h-5 w-5" /> },
  { id: "l-loader", name: "Loader2", category: "Status & Data", node: <Loader2 className="h-5 w-5" /> },
]

function IconWallCard({
  item,
  copied,
  onCopy,
}: {
  item: WallIconItem
  copied: boolean
  onCopy: (id: string, name: string, container: HTMLDivElement | null) => void
}) {
  const iconBoxRef = useRef<HTMLDivElement>(null)

  return (
    <div className="group flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/60">
      <div
        ref={iconBoxRef}
        className="flex h-12 items-center justify-center rounded-md bg-muted/40 text-foreground"
      >
        {item.node}
      </div>
      <div className="truncate text-center text-[11px] font-medium text-foreground" title={item.name}>
        {item.name}
      </div>
      <button
        type="button"
        onClick={() => onCopy(item.id, item.name, iconBoxRef.current)}
        className={`inline-flex h-7 w-full items-center justify-center gap-1 rounded-md text-[11px] font-medium transition-colors ${
          copied
            ? "bg-primary text-primary-foreground"
            : "border border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
        }`}
      >
        {copied ? (
          <>
            <Check className="h-3 w-3" />
            Copied SVG
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            Copy SVG
          </>
        )}
      </button>
    </div>
  )
}

export function IconsWallPage({ onBack }: { onBack: () => void }) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<IconCategory>("All")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ICON_WALL.filter((item) => {
      if (category !== "All" && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      )
    })
  }, [search, category])

  const handleCopySvg = async (id: string, _name: string, container: HTMLDivElement | null) => {
    if (!container) return
    const svgEl = container.querySelector("svg")
    const imgEl = container.querySelector("img")
    let markup = ""

    if (svgEl) {
      markup = svgEl.outerHTML
    } else if (imgEl?.src) {
      try {
        const res = await fetch(imgEl.src)
        markup = res.ok ? await res.text() : imgEl.outerHTML
      } catch {
        markup = imgEl.outerHTML
      }
    }

    if (!markup) return
    navigator.clipboard?.writeText(markup).catch(() => {})
    setCopiedId(id)
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800)
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:opacity-80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Design Studio
          </button>
          <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.015em] text-foreground">
            Icons Wall
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            All custom SVG and Lucide icons used across the application — click Copy SVG on any tile for instant reuse.
          </p>
        </div>

        <span className="rounded-md border border-border bg-card px-3 py-1 text-[11.5px] font-medium tabular-nums text-foreground">
          {filtered.length} / {ICON_WALL.length} icons
        </span>
      </div>

      {/* Search + Category Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1 sm:max-w-[300px]">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search icons..."
            className="h-8 w-full rounded-md border border-border bg-card pr-3 pl-8 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                category === cat
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Wall Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
        {filtered.map((item) => (
          <IconWallCard
            key={item.id}
            item={item}
            copied={copiedId === item.id}
            onCopy={handleCopySvg}
          />
        ))}
      </div>
    </div>
  )
}
