import { useEffect, useRef, useState } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Globe,
  HelpCircle,
  Inbox,
  Info,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Moon,
  Network,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react"
import { useTheme, type ColorTheme } from "@/components/theme-provider"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { TechIcon } from "@/components/TechIcon"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import { IconsWallPage } from "@/components/IconsWallPage"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ToastItem {
  id: number
  kind: "info" | "success" | "warning" | "error"
  title: string
  description: string
}

interface SampleRow {
  id: string
  component: string
  category: string
  status: "In use" | "Available"
  themeSupport: string
  updated: string
}

const SAMPLE_TABLE_ROWS: SampleRow[] = [
  { id: "r1", component: "DataTable", category: "Data Display", status: "In use", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r2", component: "SelectDropdown", category: "Navigation", status: "In use", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r3", component: "Tooltip (Arrow)", category: "Overlay", status: "In use", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r4", component: "Accordion", category: "Disclosure", status: "Available", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r5", component: "Toast Stack", category: "Feedback", status: "Available", themeSupport: "All 6 presets", updated: "Today" },
]

const ACCORDION_ITEMS = [
  {
    id: "acc-1",
    title: "How do presets adapt across Light and Dark modes?",
    body: "Every component reads semantic CSS variables (--background, --card, --popover, --primary, --muted, --accent, --border, --foreground, --muted-foreground) defined in index.css for Shadcn (Mono), Marine, and Gradient in both Light and Dark modes.",
  },
  {
    id: "acc-2",
    title: "Which alignment rule does DataTable enforce?",
    body: "The first column header and body cells are strictly left-aligned (with pl-5 on the first header) and every subsequent column header and body cell is strictly center-aligned.",
  },
  {
    id: "acc-3",
    title: "How are tooltips styled across the app?",
    body: "Tooltips use a rounded speech-bubble container with a clean triangular SVG pointer arrow filled with the foreground token so it adapts seamlessly in both light and dark modes.",
  },
]

function SectionCard({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-[12px] text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function DesignStudio() {
  const { resolvedTheme, setTheme, colorTheme, setColorTheme } = useTheme()

  // Interactive showcase states
  const [selectVal, setSelectVal] = useState("active")
  const [switchA, setSwitchA] = useState(true)
  const [switchB, setSwitchB] = useState(false)
  const [checkedA, setCheckedA] = useState(true)
  const [checkedB, setCheckedB] = useState(false)
  const [radioVal, setRadioVal] = useState("standard")
  const [sliderVal, setSliderVal] = useState(64)
  const [openAccordion, setOpenAccordion] = useState<string>("acc-1")
  const [innerTab, setInnerTab] = useState<"overview" | "tokens" | "states">("overview")
  const [chips, setChips] = useState(["CVE-2024-3400", "Shadow IT", "TLS 1.3", "Production"])
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [zoomAvatar, setZoomAvatar] = useState<{ src: string; alt: string } | null>(null)
  const [isDraggingFile, setIsDraggingFile] = useState(false)

  useEffect(() => {
    if (!zoomAvatar) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomAvatar(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [zoomAvatar])
  const [droppedFiles, setDroppedFiles] = useState<Array<{ name: string; size: string }>>([
    { name: "targets-scope-q4.csv", size: "18 KB" },
    { name: "nmap-external.xml", size: "142 KB" },
  ])
  const [demoPage, setDemoPage] = useState(1)
  const [showIconsWall, setShowIconsWall] = useState(false)
  const [copiedIconName, setCopiedIconName] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const toastIdRef = useRef(0)

  const handleCopyPreviewIcon = (name: string, el: HTMLElement | null) => {
    const svg = el?.querySelector("svg")
    if (!svg) return
    navigator.clipboard?.writeText(svg.outerHTML).catch(() => {})
    setCopiedIconName(name)
    pushToast("success", "SVG copied", `Copied ${name} SVG markup to clipboard.`)
    window.setTimeout(() => setCopiedIconName((cur) => (cur === name ? null : cur)), 1600)
  }

  if (showIconsWall) {
    return <IconsWallPage onBack={() => setShowIconsWall(false)} />
  }

  const handleAddDroppedFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
    const next = Array.from(list).map((f) => ({
      name: f.name,
      size: f.size > 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }))
    setDroppedFiles((prev) => [...next, ...prev])
    pushToast("success", "Files added", `${next.length} file(s) ready to import.`)
  }

  const pushToast = (kind: ToastItem["kind"], title: string, description: string) => {
    toastIdRef.current += 1
    const id = toastIdRef.current
    setToasts((prev) => [...prev.slice(-3), { id, kind, title, description }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const tableColumns: DataTableColumn<SampleRow>[] = [
    {
      key: "component",
      header: "Component",
      cellClassName: "font-semibold text-[12.5px] text-foreground",
      render: (r) => r.component,
    },
    {
      key: "category",
      header: "Category",
      cellClassName: "text-[12px] text-muted-foreground",
      render: (r) => r.category,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            r.status === "In use"
              ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
              : "border-primary/40 bg-primary/10 text-primary"
          }`}
        >
          {r.status}
        </span>
      ),
    },
    {
      key: "themeSupport",
      header: "Themes",
      cellClassName: "text-[12px] text-foreground/85",
      render: (r) => r.themeSupport,
    },
    {
      key: "updated",
      header: "Updated",
      cellClassName: "text-[12px] text-muted-foreground",
      render: (r) => r.updated,
    },
  ]

  const themeOptions: Array<{ id: ColorTheme; label: string; swatch: string }> = [
    {
      id: "mono",
      label: "Shadcn",
      swatch: "linear-gradient(135deg, #09090b 50%, #fafafa 50%)",
    },
    {
      id: "marine",
      label: "Marine",
      swatch: "linear-gradient(135deg, #020c10 0%, #1b7289 55%, #84d8e4 100%)",
    },
    {
      id: "gradient",
      label: "Gradient",
      swatch: "linear-gradient(135deg, #3b5bfe 0%, #745aa1 55%, #d16b74 100%)",
    },
  ]

  return (
    <TooltipProvider delay={100}>
      <div className="space-y-4 pb-6">
        {/* Live Preset Switcher Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">
              Interactive Component &amp; Theme Studio
            </h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Preview every used and unused shadcn-style component live across all 3 presets in Light &amp; Dark mode.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1">
              {themeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColorTheme(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    colorTheme === opt.id
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-[3px] border border-border/60"
                    style={{ background: opt.swatch }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  resolvedTheme === "light"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  resolvedTheme === "dark"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </div>
        </div>

        {/* 1. Color Tokens & Typography */}
        <SectionCard
          title="Color Tokens & Typography"
          description="Live CSS variables updating instantaneously for the selected preset and mode."
        >
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { name: "Background", cls: "bg-background border border-border" },
              { name: "Card", cls: "bg-card border border-border" },
              { name: "Muted", cls: "bg-muted border border-border" },
              { name: "Accent", cls: "bg-accent border border-border" },
              { name: "Primary", cls: "bg-primary" },
              { name: "Destructive", cls: "bg-destructive" },
            ].map((tok) => (
              <div key={tok.name} className="space-y-1.5">
                <div className={`h-10 w-full rounded-md ${tok.cls}`} />
                <div className="text-[11px] font-medium text-foreground">{tok.name}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-2">
            <div>
              <div className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
                Heading Large (22px)
              </div>
              <div className="text-[15px] font-semibold text-foreground">
                Section Title (15px)
              </div>
              <div className="text-[12.5px] text-foreground/90">
                Body Copy (12.5px) — Crisp UI legibility across themes.
              </div>
              <div className="text-[11px] text-muted-foreground">
                Muted Caption (11px) · Tabular 0123456789
              </div>
            </div>
            <div className="flex flex-col justify-center gap-1 font-mono text-[12px]">
              <code className="rounded-md border border-border bg-muted/60 px-2.5 py-1 text-foreground">
                GET /api/v1/assets?scope=confirmed
              </code>
              <code className="rounded-md border border-border bg-muted/60 px-2.5 py-1 text-primary">
                CVE-2024-3400 · CVSS 10.0 · 198.51.100.14
              </code>
            </div>
          </div>
        </SectionCard>

        {/* 2. Buttons */}
        <SectionCard
          title="Buttons"
          description="Variants, sizes, icon buttons, loading, and disabled states."
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Primary
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-muted px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              Secondary
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:bg-accent"
            >
              <Download className="h-3.5 w-3.5" />
              Outline
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              Ghost
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-destructive px-3 text-[12px] font-medium text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Destructive
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1 px-2 text-[12px] font-medium text-primary hover:underline"
            >
              Link button
            </button>
            <button
              type="button"
              disabled
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground opacity-50"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading
            </button>
            <button
              type="button"
              aria-label="Add item"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-accent"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Copy"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground hover:bg-accent"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </SectionCard>

        {/* 3. Badges, Severity Pills & Chips */}
        <SectionCard
          title="Badges, Severity Pills & Technology Chips"
          description="Global status badges, semantic severity indicators, removable filter chips, and CDN tech chips."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground">
                Default
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                Secondary
              </span>
              <span className="rounded-full border border-border bg-transparent px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                Outline
              </span>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Succeeded
              </span>
              <span data-severity="Critical" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Critical
              </span>
              <span data-severity="High" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                High
              </span>
              <span data-severity="Medium" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Medium
              </span>
              <span data-severity="Low" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Low
              </span>
              <span data-severity="Info" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Info
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-transparent px-2 py-0.5 text-[11.5px] font-medium text-foreground"
                >
                  {chip}
                  <button
                    type="button"
                    aria-label={`Remove ${chip}`}
                    onClick={() => setChips((prev) => prev.filter((c) => c !== chip))}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {chips.length === 0 && (
                <button
                  type="button"
                  onClick={() => setChips(["CVE-2024-3400", "Shadow IT", "TLS 1.3", "Production"])}
                  className="text-[11.5px] font-medium text-primary hover:underline"
                >
                  Restore chips
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {["Nginx", "React", "Node.js", "PostgreSQL", "AWS S3", "Cloudflare", "Kong Gateway"].map(
                (tech) => (
                  <span
                    key={tech}
                    className="inline-flex h-[24px] items-center gap-1.5 rounded-md border border-border bg-card px-2 text-[11px] font-medium whitespace-nowrap text-foreground"
                  >
                    <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                    <span>{tech}</span>
                  </span>
                )
              )}
            </div>
          </div>
        </SectionCard>

        {/* 4. Dropdowns & Tooltips */}
        <SectionCard
          title="Dropdowns & Speech-Bubble Tooltips"
          description="Global SelectDropdown (primary highlight, no tick), DropdownMenu, and clean SVG-arrow Tooltip."
        >
          <div className="flex flex-wrap items-center gap-3">
            <SelectDropdown
              value={selectVal}
              onValueChange={setSelectVal}
              ariaLabel="Sample select dropdown"
              options={[
                { value: "active", label: "Active assets" },
                { value: "proposed", label: "Proposed targets" },
                { value: "archived", label: "Archived items" },
                { value: "all", label: "All records" },
              ]}
            />

            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-xs hover:bg-accent">
                Actions menu
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-44 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl">
                <DropdownMenuLabel className="px-2 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Row Actions
                </DropdownMenuLabel>
                <DropdownMenuItem className="cursor-pointer rounded-md px-2 py-1.5 text-[12px]">
                  Inspect details
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer rounded-md px-2 py-1.5 text-[12px]">
                  Export JSON
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-border" />
                <DropdownMenuItem className="cursor-pointer rounded-md px-2 py-1.5 text-[12px] text-destructive">
                  Delete record
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Help tooltip"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </button>
                }
              />
              <TooltipContent side="top">This is a tooltip</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="cursor-default rounded-md border border-dashed border-border px-2.5 py-1 text-[12px] text-muted-foreground">
                    Hover for bottom tooltip
                  </span>
                }
              />
              <TooltipContent side="bottom">Clean speech-bubble arrow</TooltipContent>
            </Tooltip>
          </div>
        </SectionCard>

        {/* 5. Form Controls */}
        <SectionCard
          title="Form Controls"
          description="Inputs, search bar, textarea, checkboxes, radios, switches, and range slider."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Text Input</label>
                <input
                  type="text"
                  placeholder="Enter domain or IPv4..."
                  className="h-8 w-full rounded-md border border-border bg-background px-3 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Search Input</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search components..."
                    className="h-8 w-full rounded-md border border-border bg-background pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Textarea</label>
                <textarea
                  rows={2}
                  placeholder="Write remediation notes..."
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-[11.5px] font-medium text-foreground">Switches</div>
                {[
                  { label: "Continuous monitoring", val: switchA, toggle: () => setSwitchA((v) => !v) },
                  { label: "Auto-create Jira tickets", val: switchB, toggle: () => setSwitchB((v) => !v) },
                ].map((sw) => (
                  <div key={sw.label} className="flex items-center justify-between">
                    <span className="text-[12px] text-foreground/90">{sw.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sw.val}
                      onClick={sw.toggle}
                      className={`inline-flex h-5 w-9 items-center rounded-full border border-border p-0.5 transition-colors ${
                        sw.val ? "justify-end bg-primary" : "justify-start bg-muted"
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full bg-background shadow-xs" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-6">
                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-medium text-foreground">Checkboxes</div>
                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-foreground/90">
                    <input
                      type="checkbox"
                      checked={checkedA}
                      onChange={() => setCheckedA((v) => !v)}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    Confirmed only
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-foreground/90">
                    <input
                      type="checkbox"
                      checked={checkedB}
                      onChange={() => setCheckedB((v) => !v)}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    Include archived
                  </label>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-medium text-foreground">Radio Group</div>
                  {(["passive", "standard", "full"] as const).map((mode) => (
                    <label
                      key={mode}
                      className="flex cursor-pointer items-center gap-2 text-[12px] capitalize text-foreground/90"
                    >
                      <input
                        type="radio"
                        name="studio-radio"
                        checked={radioVal === mode}
                        onChange={() => setRadioVal(mode)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      {mode}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-foreground">Slider</span>
                  <span className="tabular-nums text-muted-foreground">{sliderVal}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderVal}
                  onChange={(e) => setSliderVal(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
            </div>
          </div>
        </SectionCard>

        {/* 6. Tabs, Breadcrumbs & Accordion */}
        <SectionCard
          title="Tabs, Breadcrumbs & Accordion"
          description="Navigation, disclosure, and progressive detail components."
        >
          <div className="space-y-4">
            <nav className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span className="hover:text-foreground">Workspace</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="hover:text-foreground">Settings</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-foreground">Design Studio</span>
            </nav>

            <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
              {(["overview", "tokens", "states"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInnerTab(t)}
                  className={`rounded-md px-3 py-1 text-[12px] font-medium capitalize transition-colors ${
                    innerTab === t
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
              {ACCORDION_ITEMS.map((item) => {
                const isOpen = openAccordion === item.id
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? "" : item.id)}
                      className="flex w-full items-center justify-between gap-2 bg-card px-4 py-3 text-left text-[12.5px] font-medium text-foreground transition-colors hover:bg-accent/40"
                    >
                      <span>{item.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-border bg-muted/25 px-4 py-3 text-[12px] leading-relaxed text-muted-foreground">
                        {item.body}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </SectionCard>

        {/* 7. Alerts & Toast Notifications */}
        <SectionCard
          title="Alerts & Toast Notifications"
          description="Inline status callouts and interactive floating toast triggers."
        >
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-lg border border-primary/40 bg-transparent px-3.5 py-2.5 text-[12px] text-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <div className="font-semibold">Info callout</div>
                <div className="text-muted-foreground">Minimal thin primary-outlined banner style.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-[12px] text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Success</div>
                <div className="opacity-85">All 24 scan pipeline steps finished cleanly.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3.5 py-2.5 text-[12px] text-amber-700 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Warning</div>
                <div className="opacity-85">9 TLS certificates expire within 30 days.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3.5 py-2.5 text-[12px] text-red-700 dark:text-red-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Destructive</div>
                <div className="opacity-85">Critical exposure detected on vpn.eu.acme-fin.com.</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => pushToast("info", "Sync started", "Refreshing external asset telemetry.")}
              className="inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-accent"
            >
              Show Info Toast
            </button>
            <button
              type="button"
              onClick={() => pushToast("success", "Saved changes", "Workspace presets updated successfully.")}
              className="inline-flex h-8 items-center rounded-md bg-emerald-600 px-3 text-[12px] font-medium text-white hover:opacity-90"
            >
              Show Success Toast
            </button>
            <button
              type="button"
              onClick={() => pushToast("warning", "Certificate warning", "TLS cert expires in 9 days.")}
              className="inline-flex h-8 items-center rounded-md bg-amber-500 px-3 text-[12px] font-medium text-white hover:opacity-90"
            >
              Show Warning Toast
            </button>
            <button
              type="button"
              onClick={() => pushToast("error", "Scan failed", "Worker exited with status code 1.")}
              className="inline-flex h-8 items-center rounded-md bg-destructive px-3 text-[12px] font-medium text-white hover:opacity-90"
            >
              Show Error Toast
            </button>
          </div>
        </SectionCard>

        {/* 8. Progress, Skeletons, Avatars, Dialog & Empty State */}
        <SectionCard
          title="Progress, Skeletons, Avatars, Dialog & Empty State"
          description="Feedback, loading, identity, and overlay patterns."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-foreground">Ready (100%)</span>
                  <span className="tabular-nums text-muted-foreground">12/12</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-full rounded-full bg-emerald-500" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-foreground">Partially ready (68%)</span>
                  <span className="tabular-nums text-muted-foreground">19/28</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-[68%] rounded-full bg-amber-500" />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="text-[11.5px] font-medium text-foreground">Skeleton Loaders</div>
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted" />
                    <div className="h-2 w-3/4 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                {[
                  { src: "/shadcn.svg", alt: "Shadcn theme avatar" },
                  { src: "/marine.svg", alt: "Marine theme avatar" },
                  { src: "/gradient.svg", alt: "Gradient theme avatar" },
                ].map((av) => (
                  <button
                    key={av.src}
                    type="button"
                    onClick={() => setZoomAvatar(av)}
                    className="cursor-zoom-in rounded-full border border-border transition-transform hover:scale-110 hover:border-primary focus:outline-none"
                  >
                    <img
                      src={av.src}
                      alt={av.alt}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="ml-auto inline-flex h-8 items-center rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs hover:opacity-90"
                >
                  Open Dialog
                </button>
              </div>

              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 p-5 text-center">
                <Inbox className="h-6 w-6 text-muted-foreground" />
                <div className="mt-1.5 text-[12.5px] font-medium text-foreground">No records found</div>
                <div className="text-[11.5px] text-muted-foreground">
                  Try adjusting your filters or run a new discovery scan.
                </div>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* 9. File Import Area (Drag & Drop) */}
        <SectionCard
          title="Import Area (Drag & Drop)"
          description="Interactive dropzone with browse trigger, drag-over feedback, and queued file list."
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              handleAddDroppedFiles(e.target.files)
              e.target.value = ""
            }}
          />
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDraggingFile(true)
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDraggingFile(false)
              handleAddDroppedFiles(e.dataTransfer.files)
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              isDraggingFile
                ? "border-primary bg-primary/10"
                : "border-border bg-muted/25 hover:border-primary/60 hover:bg-muted/40"
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-primary shadow-xs">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div className="mt-3 text-[13px] font-semibold text-foreground">
              Drag &amp; drop files here, or <span className="text-primary underline-offset-2 hover:underline">browse</span>
            </div>
            <div className="mt-1 text-[11.5px] text-muted-foreground">
              Supports CSV, XLSX, JSON, XML, and TXT scope files up to 25 MB
            </div>
          </div>

          {droppedFiles.length > 0 && (
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-muted/20">
              {droppedFiles.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2 text-[12px]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate font-medium text-foreground">{file.name}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{file.size}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setDroppedFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* 10. Icons Library */}
        <SectionCard
          title="Icons"
          description="Consistent Lucide and custom app icons — copy any icon as raw SVG or open the full Icons Wall."
          action={
            <button
              type="button"
              onClick={() => setShowIconsWall(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              View full page
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-10">
            {[
              { name: "Globe", Icon: Globe },
              { name: "Shield", Icon: Shield },
              { name: "Lock", Icon: Lock },
              { name: "Server", Icon: Server },
              { name: "Database", Icon: Database },
              { name: "Cloud", Icon: Cloud },
              { name: "Terminal", Icon: Terminal },
              { name: "Key", Icon: KeyRound },
              { name: "Activity", Icon: Activity },
              { name: "Bell", Icon: Bell },
              { name: "Calendar", Icon: Calendar },
              { name: "Settings", Icon: Settings },
              { name: "Upload", Icon: UploadCloud },
              { name: "CSV", Icon: FileText },
              { name: "XLSX", Icon: FileSpreadsheet },
              { name: "Network", Icon: Network },
              { name: "Eye", Icon: Eye },
              { name: "Layers", Icon: Layers },
              { name: "Filter", Icon: Filter },
              { name: "Refresh", Icon: RefreshCw },
            ].map(({ name, Icon }) => {
              const isCopied = copiedIconName === name
              return (
                <button
                  key={name}
                  type="button"
                  onClick={(e) => handleCopyPreviewIcon(name, e.currentTarget)}
                  title={`Copy ${name} SVG`}
                  className={`group flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-center transition-colors ${
                    isCopied
                      ? "border-primary bg-primary/10"
                      : "border-border bg-muted/25 hover:border-primary/60 hover:bg-accent/40"
                  }`}
                >
                  <Icon className="h-4 w-4 text-foreground" />
                  <span className="text-[10px] text-muted-foreground">{name}</span>
                  <span className="inline-flex items-center gap-1 text-[9.5px] font-medium text-primary">
                    {isCopied ? (
                      <>
                        <Check className="h-2.5 w-2.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5" />
                        SVG
                      </>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </SectionCard>

        {/* 11. Stepper, Pagination, Kbd & Metadata */}
        <SectionCard
          title="Stepper, Pagination, Shortcuts & Metadata"
          description="Workflow steps, standalone pagination, keyboard shortcut hints, and key-value lists."
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {["Scope", "Discover", "Verify", "Report"].map((label, idx) => (
                  <div key={label} className="flex flex-1 items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                        idx < 2
                          ? "bg-primary text-primary-foreground"
                          : idx === 2
                            ? "border-2 border-primary text-primary"
                            : "border border-border bg-muted text-muted-foreground"
                      }`}
                    >
                      {idx < 2 ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                    </span>
                    <span className={`text-[11.5px] font-medium ${idx <= 2 ? "text-foreground" : "text-muted-foreground"}`}>
                      {label}
                    </span>
                    {idx < 3 && <div className="h-px flex-1 bg-border" />}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <button
                  type="button"
                  onClick={() => setDemoPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-accent"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                {[1, 2, 3, 4].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDemoPage(p)}
                    className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-[12px] font-medium tabular-nums transition-colors ${
                      demoPage === p
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-card text-foreground hover:bg-accent"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setDemoPage((p) => Math.min(4, p + 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-accent"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  Search <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground">Ctrl+K</kbd>
                </span>
                <span className="inline-flex items-center gap-1">
                  Close <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground">Esc</kbd>
                </span>
                <span className="inline-flex items-center gap-1">
                  Submit <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground">Enter</kbd>
                </span>
              </div>
            </div>

            <dl className="divide-y divide-border rounded-lg border border-border bg-muted/20 text-[12px]">
              {[
                { k: "Active preset", v: colorTheme === "mono" ? "Shadcn (Mono)" : colorTheme === "marine" ? "Marine" : "Gradient" },
                { k: "Color mode", v: resolvedTheme === "dark" ? "Dark" : "Light" },
                { k: "Border radius", v: "0.375rem (6px)" },
                { k: "Font family", v: "Inter Variable" },
              ].map((row) => (
                <div key={row.k} className="flex items-center justify-between px-3.5 py-2">
                  <dt className="text-muted-foreground">{row.k}</dt>
                  <dd className="font-medium text-foreground">{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </SectionCard>

        {/* 12. Global DataTable */}
        <SectionCard
          title="Table (Global DataTable)"
          description="First column strictly left-aligned; all remaining columns strictly center-aligned."
        >
          <DataTable
            data={SAMPLE_TABLE_ROWS}
            columns={tableColumns}
            getRowKey={(r) => r.id}
            fillContainer={false}
            defaultPerPage={5}
            perPageOptions={[5, 10]}
          />
        </SectionCard>

        {/* Floating Toast Stack (matching inline Alert styling exactly) */}
        {toasts.length > 0 && (
          <div className="fixed right-4 bottom-4 z-50 flex w-[340px] flex-col gap-2">
            {toasts.map((t) => {
              const toneCls =
                t.kind === "success"
                  ? "border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                  : t.kind === "warning"
                    ? "border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-400"
                    : t.kind === "error"
                      ? "border-red-500/45 bg-red-500/12 text-red-700 dark:text-red-400"
                      : "border-primary/45 bg-popover text-foreground"
              return (
                <div
                  key={t.id}
                  className="overflow-hidden rounded-lg bg-card shadow-2xl animate-in slide-in-from-right-4 fade-in duration-200"
                >
                  <div className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[12px] ${toneCls}`}>
                    {t.kind === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : t.kind === "warning" ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : t.kind === "error" ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{t.title}</div>
                      <div className={t.kind === "info" ? "text-muted-foreground" : "opacity-85"}>
                        {t.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss toast"
                      onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                      className="opacity-70 transition-opacity hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Sample Modal Dialog */}
        {modalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-border bg-card p-5 text-card-foreground shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-foreground">Sample Dialog</h3>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Adapts across Shadcn, Marine, and Gradient in Light &amp; Dark modes.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false)
                    pushToast("success", "Confirmed", "Dialog action completed.")
                  }}
                  className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:opacity-90"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Minimal Picture / Avatar Zoom Dialog (zero clutter) */}
        {zoomAvatar && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={zoomAvatar.alt}
            onClick={() => setZoomAvatar(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[3px] animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-2xl animate-in zoom-in-95 duration-150"
            >
              <button
                type="button"
                aria-label="Close image preview"
                onClick={() => setZoomAvatar(null)}
                className="absolute top-2.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={zoomAvatar.src}
                alt={zoomAvatar.alt}
                className="h-[280px] w-[280px] rounded-xl object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}
