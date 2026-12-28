# Assets Page

## Dependencies
```bash
npm install lucide-react @base-ui/react clsx tailwind-merge
```

## Files to Copy
- `src/components/AssetsPanel.tsx`
- `src/components/AssetFullDetail.tsx`
- `src/components/DataTable.tsx`
- `src/components/TechIcon.tsx`
- `src/components/UnifiedCascadeFilter.tsx`
- `src/components/ui/select-dropdown.tsx`
- `src/components/ui/dropdown-menu.tsx`
- `src/components/ui/pagination.tsx`
- `src/components/ui/tooltip.tsx`
- `public/aws-s3.svg` *(custom S3 icon)*
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- `ASM_SERVICES` in `src/data/asmData.ts`
- `getTechMeta()` catalog in `AssetsPanel.tsx`

## Key Sections
- Sub-tabs: `Services`, `Technologies`, `IPs`, `Ports`, `Hosts`, `Domains`, `Status codes`, `Titles`, `Web servers`, `TLS`, `DNS`, `Screenshots`
- `AssetDistributionView` with `Table | Grid | Cards | Bars` switcher (default `Table`) on 2-column tabs
- Screenshot zoom lightbox dialog & `AssetFullDetail` page
- `TruncatedText` / `TruncatedChip` hover tooltips

## Code Paste Area

### `src/components/AssetsPanel.tsx`
```tsx
import { useEffect, useMemo, useState } from "react"
import { ArrowUpRight, BarChart3, Download, LayoutGrid, Rows3, Search, Table2, X, ZoomIn, ZoomOut } from "lucide-react"
import { ASM_SERVICES, type AsmServiceRecord, type AsmServiceScreenshot } from "@/data/asmData"
import { AssetFullDetail } from "@/components/AssetFullDetail"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { TechIcon } from "@/components/TechIcon"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  DEFAULT_ACTIVE_FILTERS,
  UnifiedCascadeFilter,
  type ActiveFilterMap,
  type FilterNode,
} from "@/components/UnifiedCascadeFilter"

const ASSET_SUB_TABS = [
  "Services",
  "Technologies",
  "IPs",
  "Ports",
  "Hosts",
  "Domains",
  "Status codes",
  "Titles",
  "Web servers",
  "TLS",
  "DNS",
  "Screenshots",
] as const

type AssetSubTab = (typeof ASSET_SUB_TABS)[number]

function RiskBadge({ risk }: { risk: AsmServiceRecord["riskLevel"] }) {
  const cls =
    risk === "Critical"
      ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
      : risk === "High"
        ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
        : risk === "Medium"
          ? "border-[#2D3D6B] bg-[#182342] text-[#7D9BFF]"
          : "border-[#1C3554] bg-[#132238] text-[#4C92D4]"
  return (
    <span className={`inline-flex items-center rounded-[4px] border px-2 py-[1.5px] text-[11px] font-medium ${cls}`}>
      Risk: {risk}
    </span>
  )
}

function StatusCodePill({ code }: { code: number }) {
  const cls =
    code >= 500
      ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
      : code >= 400
        ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
        : code >= 300
          ? "border-[#2D3D6B] bg-[#182342] text-[#7D9BFF]"
          : "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-[1px] text-[10.5px] font-semibold tabular-nums ${cls}`}>
      {code}
    </span>
  )
}

function ScreenshotThumbnail({
  shot,
  onClick,
}: {
  shot?: AsmServiceScreenshot
  onClick?: () => void
}) {
  if (!shot) {
    return (
      <div className="flex h-[60px] w-[108px] items-center justify-center rounded-[5px] border border-white/[0.06] bg-[#161C2A] text-[12px] text-[#6E788E]">
        —
      </div>
    )
  }

  const isLight = shot.theme === "light"
  const isConsole = shot.theme === "console"

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
      title="Click to zoom in screenshot"
      className={`group relative flex h-[60px] w-[108px] cursor-zoom-in flex-col overflow-hidden rounded-[5px] border border-white/[0.1] text-left transition-all duration-150 hover:scale-[1.06] hover:border-[#5B7CFA] hover:shadow-lg ${
        isLight ? "bg-[#E7EBF2]" : isConsole ? "bg-[#101521]" : "bg-[#1B2232]"
      }`}
    >
      <span className="pointer-events-none absolute right-1 bottom-1 z-10 flex h-[16px] w-[16px] items-center justify-center rounded-[3px] bg-[#0D1323]/80 text-[#F4F6FA] opacity-0 transition-opacity group-hover:opacity-100">
        <ZoomIn className="h-[10px] w-[10px]" />
      </span>
      {/* Mini Browser Chrome */}
      <div
        className={`flex h-[13px] items-center gap-1 px-1.5 ${
          isLight ? "bg-[#D5DCE8]" : "bg-[#131826]"
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#D16B74]/80" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#E0975C]/80" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#4CD4A9]/80" />
        <span
          className={`ml-1 truncate text-[7px] ${
            isLight ? "text-[#4D576B]" : "text-[#7B8498]"
          }`}
        >
          {shot.urlBar}
        </span>
      </div>

      {/* Mini Page Preview */}
      <div className="flex flex-1 flex-col items-center justify-center px-2 text-center">
        <div
          className={`text-[11px] font-semibold tracking-tight ${
            isLight ? "text-[#1E2534]" : isConsole ? "text-[#7D9BFF]" : "text-[#F2F5FA]"
          }`}
        >
          {shot.title}
        </div>
        <div
          className={`mt-0.5 truncate max-w-[108px] text-[7.5px] ${
            isLight ? "text-[#58637A]" : "text-[#8E98AB]"
          }`}
        >
          {shot.brand}
        </div>
        <div className="mt-1.5 flex gap-1">
          <span
            className={`h-[3px] w-7 rounded-full ${
              isLight ? "bg-[#364EE4]/60" : "bg-[#5B7CFA]/70"
            }`}
          />
          <span
            className={`h-[3px] w-4 rounded-full ${
              isLight ? "bg-[#9AA5BA]" : "bg-[#353D52]"
            }`}
          />
        </div>
      </div>
    </button>
  )
}

interface DistributionItem {
  key: string
  label: string
  meta?: string
  count: number
  criticalCount: number
  samples: string[]
  mono?: boolean
  badge?: React.ReactNode
  onSelect: () => void
}

type DistributionLayout = "grid" | "cards" | "list" | "table"

const DISTRIBUTION_LAYOUTS: Array<{
  id: DistributionLayout
  label: string
  icon: typeof LayoutGrid
}> = [
  { id: "table", label: "Table", icon: Table2 },
  { id: "grid", label: "Grid", icon: LayoutGrid },
  { id: "cards", label: "Cards", icon: Rows3 },
  { id: "list", label: "Bars", icon: BarChart3 },
]

function AssetDistributionView({
  title,
  search,
  onSearchChange,
  searchPlaceholder,
  items,
}: {
  title: string
  search: string
  onSearchChange: (val: string) => void
  searchPlaceholder: string
  items: DistributionItem[]
}) {
  const [layout, setLayout] = useState<DistributionLayout>("table")
  const totalServices = items.reduce((sum, it) => sum + it.count, 0)
  const sorted = [...items].sort((a, b) => b.count - a.count)
  const maxCount = Math.max(1, ...sorted.map((it) => it.count))

  // Choose balanced column count so small sets fill the row without sparse gaps
  const gridCols =
    sorted.length <= 2
      ? "sm:grid-cols-2"
      : sorted.length <= 4
        ? "sm:grid-cols-2 lg:grid-cols-4"
        : "sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Search + Count + Layout Switcher */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
        <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-[5px] border border-border bg-card py-[6px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {sorted.length} entries · {totalServices} services
          </span>
          <div
            role="group"
            aria-label={`Switch ${title} view layout`}
            className="inline-flex items-center gap-0.5 rounded-md border border-border bg-muted/40 p-0.5"
          >
            {DISTRIBUTION_LAYOUTS.map(({ id, label, icon: Icon }) => {
              const active = layout === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayout(id)}
                  aria-pressed={active}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2 text-[11.5px] font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-border bg-card px-4 py-10 text-[13px] text-muted-foreground">
          No matching {title.toLowerCase()} found.
        </div>
      ) : layout === "table" ? (
        <DataTable
          key={`${title}-table-${search}`}
          data={sorted}
          getRowKey={(item) => item.key}
          onRowClick={(item) => item.onSelect()}
          columns={[
            {
              key: "label",
              header: title,
              render: (item) =>
                item.badge ? (
                  item.badge
                ) : (
                  <TruncatedText
                    value={item.label}
                    maxWidthClass="max-w-[340px]"
                    mono={item.mono}
                    bold
                  />
                ),
            },
            {
              key: "services",
              header: "Services",
              cellClassName: "text-[12.5px] font-semibold tabular-nums text-foreground",
              render: (item) => item.count,
            },
            {
              key: "share",
              header: "Share",
              cellClassName: "text-[12px] tabular-nums text-muted-foreground",
              render: (item) =>
                `${totalServices > 0 ? Math.round((item.count / totalServices) * 100) : 0}%`,
            },
          ]}
        />
      ) : layout === "list" ? (
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          <div className="rounded-lg border border-border bg-card p-3">
            <div className="space-y-2">
              {sorted.map((item) => {
                const share = totalServices > 0 ? Math.round((item.count / totalServices) * 100) : 0
                const barWidth = Math.max(4, Math.round((item.count / maxCount) * 100))
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.onSelect}
                    className="group w-full rounded-md border border-transparent px-2.5 py-1.5 text-left transition-colors hover:border-border hover:bg-muted/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        {item.badge ? (
                          <div className="shrink-0">{item.badge}</div>
                        ) : (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <span
                                  className={`truncate text-[12.5px] font-medium text-foreground ${
                                    item.mono ? "font-mono text-[12px]" : ""
                                  }`}
                                >
                                  {item.label}
                                </span>
                              }
                            />
                            <TooltipContent side="top" align="start" className="max-w-[360px] break-all text-[11px]">
                              {item.label}
                            </TooltipContent>
                          </Tooltip>
                        )}
                        {item.meta ? (
                          <span className="hidden truncate text-[11px] text-muted-foreground sm:inline">
                            {item.meta}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-[11.5px] tabular-nums">
                        <span className="text-muted-foreground">{share}%</span>
                        <span className="min-w-[24px] text-right font-semibold text-foreground">
                          {item.count}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ) : layout === "cards" ? (
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((item) => {
              const share = totalServices > 0 ? Math.round((item.count / totalServices) * 100) : 0
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onSelect}
                  className="group flex flex-col justify-between rounded-lg border border-border bg-card p-3.5 text-left transition-colors hover:border-primary/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {item.badge ? (
                        <div>{item.badge}</div>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <div
                                className={`truncate text-[13px] font-semibold text-foreground ${
                                  item.mono ? "font-mono text-[12.5px]" : ""
                                }`}
                              >
                                {item.label}
                              </div>
                            }
                          />
                          <TooltipContent side="top" align="start" className="max-w-[360px] break-all text-[11px]">
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.meta ? (
                        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {item.meta}
                        </div>
                      ) : null}
                    </div>
                    <span className="inline-flex h-[20px] shrink-0 items-center rounded-full border border-border bg-muted/60 px-2 text-[10.5px] font-medium text-muted-foreground tabular-nums">
                      {share}%
                    </span>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <div className="text-[22px] leading-none font-semibold tracking-tight text-foreground tabular-nums">
                        {item.count}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-muted-foreground">
                        {item.count === 1 ? "service" : "services"}
                      </div>
                    </div>
                    {item.criticalCount > 0 ? (
                      <span className="inline-flex h-[20px] items-center rounded-full border border-destructive/40 bg-destructive/15 px-2 text-[10px] font-medium text-destructive tabular-nums">
                        {item.criticalCount} High/Crit
                      </span>
                    ) : (
                      <span className="inline-flex h-[20px] items-center rounded-full border border-border bg-muted/40 px-2 text-[10px] font-medium text-muted-foreground">
                        View
                      </span>
                    )}
                  </div>

                  {item.samples.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1 border-t border-border/70 pt-2">
                      {item.samples.slice(0, 2).map((sample) => (
                        <span
                          key={sample}
                          className="max-w-full truncate rounded-[4px] border border-border bg-muted/40 px-1.5 py-[1px] font-mono text-[10px] text-muted-foreground"
                        >
                          {sample}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          <div className={`grid grid-cols-1 gap-2.5 ${gridCols}`}>
            {sorted.map((item) => {
              const share = totalServices > 0 ? Math.round((item.count / totalServices) * 100) : 0
              const barWidth = Math.max(4, Math.round((item.count / maxCount) * 100))
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onSelect}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-lg border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-primary/60 hover:bg-muted/30"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {item.badge ? (
                        <div>{item.badge}</div>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <div
                                className={`truncate text-[13px] font-semibold text-foreground ${
                                  item.mono ? "font-mono text-[12.5px]" : ""
                                }`}
                              >
                                {item.label}
                              </div>
                            }
                          />
                          <TooltipContent side="top" align="start" className="max-w-[360px] break-all text-[11px]">
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.meta ? (
                        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {item.meta}
                        </div>
                      ) : null}
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <div className="text-[18px] leading-none font-semibold text-foreground">
                        {item.count}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-muted-foreground">
                        {share}%
                      </div>
                    </div>
                  </div>

                  {/* Subtle bottom share bar */}
                  <div className="absolute right-0 bottom-0 left-0 h-[2px] bg-muted">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function TruncatedText({
  value,
  maxWidthClass = "max-w-[160px]",
  mono = false,
  muted = false,
  bold = false,
}: {
  value: string
  maxWidthClass?: string
  mono?: boolean
  muted?: boolean
  bold?: boolean
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={`inline-block ${maxWidthClass} cursor-default truncate align-middle text-[12px] ${
              muted ? "text-muted-foreground" : "text-foreground"
            } ${bold ? "font-medium" : ""} ${mono ? "font-mono text-[11.5px]" : ""}`}
          >
            {value}
          </span>
        }
      />
      <TooltipContent
        side="top"
        align="center"
        className={`max-w-[420px] break-all text-[11px] ${mono ? "font-mono" : ""}`}
      >
        {value}
      </TooltipContent>
    </Tooltip>
  )
}

function TruncatedChip({
  value,
  maxWidthClass = "max-w-[180px]",
  mono = false,
  muted = false,
}: {
  value: string
  maxWidthClass?: string
  mono?: boolean
  muted?: boolean
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={`inline-flex h-[22px] ${maxWidthClass} cursor-default items-center rounded-[4px] border border-border px-2 text-[11px] transition-colors hover:border-primary/50 ${
              muted
                ? "bg-card text-muted-foreground hover:text-foreground"
                : "bg-muted/60 font-medium text-foreground"
            } ${mono ? "font-mono text-[10.5px]" : ""}`}
          >
            <span className="truncate">{value}</span>
          </span>
        }
      />
      <TooltipContent
        side="top"
        align="center"
        className={`max-w-[420px] break-all text-[11px] ${mono ? "font-mono" : ""}`}
      >
        {value}
      </TooltipContent>
    </Tooltip>
  )
}

function formatCertEndDate(daysLeft: number): string {
  return new Date(Date.UTC(2026, 11, 24 + daysLeft)).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

function getTechMeta(name: string): { description: string; categories: string[] } {
  const key = name.toLowerCase()
  if (key.includes("nginx"))
    return { description: "Web server also used as a reverse proxy and load balancer.", categories: ["Web server", "Reverse proxy"] }
  if (key.includes("openresty"))
    return { description: "Nginx bundled with Lua scripting.", categories: ["Web server"] }
  if (key.includes("hsts"))
    return { description: "Header telling browsers to use HTTPS only.", categories: ["Security"] }
  if (key.includes("express"))
    return { description: "Small web framework for Node.js.", categories: ["Web framework"] }
  if (key.includes("node.js"))
    return { description: "Runs JavaScript on the server.", categories: ["Runtime"] }
  if (key.includes("next.js"))
    return { description: "Full-stack React framework for production web apps.", categories: ["Web framework"] }
  if (key.includes("react"))
    return { description: "Library for building user interfaces.", categories: ["JavaScript framework"] }
  if (key.includes("jquery"))
    return { description: "Lightweight JavaScript library for DOM manipulation.", categories: ["JavaScript library"] }
  if (key.includes("tailwind"))
    return { description: "Utility-first CSS framework for rapid UI development.", categories: ["UI framework"] }
  if (key.includes("kong"))
    return { description: "Cloud-native API gateway and service mesh layer.", categories: ["API gateway", "Reverse proxy"] }
  if (key.includes("graphql"))
    return { description: "Query language and runtime for flexible APIs.", categories: ["API"] }
  if (key.includes("swagger"))
    return { description: "Interactive OpenAPI documentation and testing UI.", categories: ["API docs"] }
  if (key.includes("grpc"))
    return { description: "High-performance RPC framework using HTTP/2.", categories: ["API", "Protocol"] }
  if (key.includes("cloudflare"))
    return { description: "Edge CDN, DNS, WAF, and DDoS protection platform.", categories: ["CDN", "Security"] }
  if (key.includes("fastly"))
    return { description: "Programmable edge cloud and content delivery network.", categories: ["CDN"] }
  if (key.includes("http/3"))
    return { description: "QUIC-based next-generation HTTP transport protocol.", categories: ["Protocol"] }
  if (key.includes("aws s3"))
    return { description: "Amazon Simple Storage Service object storage bucket.", categories: ["Cloud storage"] }
  if (key.includes("postgresql"))
    return { description: "Open-source relational database management system.", categories: ["Database"] }
  if (key.includes("redis"))
    return { description: "In-memory key-value data store and cache.", categories: ["Database", "Cache"] }
  if (key.includes("kubernetes"))
    return { description: "Container orchestration platform for automated deployment.", categories: ["Orchestration"] }
  if (key.includes("argocd"))
    return { description: "Declarative GitOps continuous delivery tool for Kubernetes.", categories: ["CI/CD", "DevOps"] }
  if (key.includes("jenkins"))
    return { description: "Automation server for building and deploying software.", categories: ["CI/CD"] }
  if (key.includes("envoy"))
    return { description: "Cloud-native edge and service proxy.", categories: ["Reverse proxy"] }
  if (key.includes("apache"))
    return { description: "Open-source HTTP web server software.", categories: ["Web server"] }
  if (key.includes("iis"))
    return { description: "Microsoft Internet Information Services web server.", categories: ["Web server"] }
  if (key.includes("jetty"))
    return { description: "Java HTTP server and Servlet container.", categories: ["Web server", "Java"] }
  if (key.includes("php"))
    return { description: "Server-side scripting language for web development.", categories: ["Runtime"] }
  if (key.includes("laravel"))
    return { description: "Modern PHP web application framework.", categories: ["Web framework"] }
  if (key.includes("asp.net"))
    return { description: "Microsoft web framework for .NET applications.", categories: ["Web framework"] }
  if (key.includes("java"))
    return { description: "Enterprise object-oriented runtime platform.", categories: ["Runtime"] }
  if (key === "go")
    return { description: "Compiled systems language for networked services.", categories: ["Runtime"] }
  if (key.includes("grafana"))
    return { description: "Observability and metrics visualization dashboard.", categories: ["Monitoring"] }
  if (key.includes("prometheus"))
    return { description: "Time-series monitoring and alerting toolkit.", categories: ["Monitoring"] }
  if (key.includes("okta") || key.includes("keycloak"))
    return { description: "Identity and single sign-on access management.", categories: ["IAM", "Security"] }
  if (key.includes("pan-os") || key.includes("globalprotect") || key.includes("openvpn"))
    return { description: "Network security appliance or VPN remote access gateway.", categories: ["Network", "Security"] }
  if (key.includes("openssh") || key.includes("openssl"))
    return { description: "Cryptographic transport and secure remote access library.", categories: ["Security"] }
  if (key.includes("postfix") || key.includes("spf"))
    return { description: "Mail transfer agent and email authentication policy.", categories: ["Email", "Security"] }
  if (key.includes("stripe"))
    return { description: "Client-side payment checkout JavaScript library.", categories: ["Payments"] }
  if (key.includes("docusaurus"))
    return { description: "Static site generator for product documentation.", categories: ["Documentation"] }
  if (key.includes("ubuntu") || key.includes("windows"))
    return { description: "Operating system powering the exposed service.", categories: ["Operating system"] }
  if (key.includes("rdp"))
    return { description: "Remote Desktop Protocol administrative interface.", categories: ["Remote access"] }
  return { description: "Detected service technology component.", categories: ["Technology"] }
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function AssetsPanel() {
  const [activeTab, setActiveTab] = useState<AssetSubTab>("Services")
  const [search, setSearch] = useState("")
  const [subSearch, setSubSearch] = useState("")
  const [hostTypeFilter, setHostTypeFilter] = useState<"all" | "Public host" | "Web application">("all")
  const [tlsStateFilter, setTlsStateFilter] = useState<"all" | "expiring" | "valid">("all")
  const [tlsSort, setTlsSort] = useState<"soonest" | "latest">("soonest")
  const [dnsTypeFilter, setDnsTypeFilter] = useState<string>("all")
  const [filters, setFilters] = useState<ActiveFilterMap>(DEFAULT_ACTIVE_FILTERS)
  const [selectedAsset, setSelectedAsset] = useState<AsmServiceRecord | null>(null)
  const [fullPageAsset, setFullPageAsset] = useState<AsmServiceRecord | null>(null)
  const [lightboxShot, setLightboxShot] = useState<AsmServiceRecord | null>(null)
  const [shotZoom, setShotZoom] = useState<number>(1)

  useEffect(() => {
    if (!lightboxShot && !selectedAsset) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (lightboxShot) {
        setLightboxShot(null)
      } else {
        setSelectedAsset(null)
      }
    }
    window.addEventListener("keydown", handleEsc)
    return () => window.removeEventListener("keydown", handleEsc)
  }, [lightboxShot, selectedAsset])

  const openScreenshotDialog = (record: AsmServiceRecord) => {
    if (!record.screenshot) return
    setShotZoom(1)
    setLightboxShot(record)
  }

  const handleSelectFilterLeaf = (filterKey: string, value: string) => {
    setFilters((prev) => {
      if (filterKey === "shadowOnly") {
        return { ...prev, shadowOnly: !prev.shadowOnly }
      }
      if (filterKey === "sortBy") {
        return { ...prev, sortBy: value as ActiveFilterMap["sortBy"] }
      }
      const key = filterKey as Exclude<keyof ActiveFilterMap, "shadowOnly" | "sortBy">
      return {
        ...prev,
        [key]: prev[key] === value ? null : value,
      }
    })
  }

  const filterTree = useMemo<FilterNode[]>(() => {
    const count = (fn: (s: AsmServiceRecord) => boolean) => ASM_SERVICES.filter(fn).length
    const allTechs = Array.from(new Set(ASM_SERVICES.flatMap((s) => s.technologies))).sort()
    const webGateways = allTechs.filter((t) =>
      /(Nginx|OpenResty|Apache|Cloudflare|Kong|Envoy|IIS|Jetty|Fastly)/i.test(t)
    )
    const dbStores = allTechs.filter((t) => /(PostgreSQL|Redis|S3)/i.test(t))
    const appsFrameworks = allTechs.filter(
      (t) => !webGateways.includes(t) && !dbStores.includes(t)
    )

    return [
      {
        id: "cat-risk",
        label: "Risk & Posture",
        children: [
          {
            id: "sub-risk-sev",
            label: "Risk Severity",
            children: (["Critical", "High", "Medium", "Low"] as const).map((lvl) => ({
              id: `risk-${lvl}`,
              label: `Risk: ${lvl}`,
              count: count((s) => s.riskLevel === lvl),
              filterKey: "risk",
              value: lvl,
            })),
          },
          {
            id: "sub-ownership",
            label: "Asset Ownership",
            children: [
              {
                id: "own-shadow",
                label: "Shadow IT Only",
                count: count((s) => Boolean(s.shadowIt)),
                filterKey: "shadowOnly",
                value: "true",
              },
            ],
          },
          {
            id: "sub-source",
            label: "Discovery Source",
            children: [
              {
                id: "src-probed",
                label: "Probed Only",
                count: count((s) => s.dataSource === "Probed"),
                filterKey: "dataSource",
                value: "Probed",
              },
              {
                id: "src-search",
                label: "Search Data Only",
                count: count((s) => s.dataSource === "Search data"),
                filterKey: "dataSource",
                value: "Search data",
              },
            ],
          },
        ],
      },
      {
        id: "cat-network",
        label: "Network & Ports",
        children: [
          {
            id: "sub-port-group",
            label: "Port Group",
            children: [
              {
                id: "pg-web",
                label: "Web & App Ports",
                children: [80, 443, 3000, 8080, 9090].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
              {
                id: "pg-db",
                label: "Database & Cache",
                children: [5432, 6379].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
              {
                id: "pg-remote",
                label: "Remote & VPN",
                children: [22, 1194, 3389].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
              {
                id: "pg-infra",
                label: "Infra & Mail",
                children: [587, 6443, 7547].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
            ],
          },
          {
            id: "sub-dns",
            label: "DNS Record Type",
            children: (["A", "AAAA", "CNAME", "MX"] as const).map((rec) => ({
              id: `dns-${rec}`,
              label: `${rec} Record`,
              count: count((s) => s.dnsType === rec),
              filterKey: "dnsType",
              value: rec,
            })),
          },
          {
            id: "sub-domain",
            label: "Root Domain Scope",
            children: ["acme-fin.com", "paybridge-eu.io", "acme-sandbox-dev.net"].map((dom) => ({
              id: `dom-${dom}`,
              label: dom,
              count: count((s) => s.domain === dom),
              filterKey: "domain",
              value: dom,
            })),
          },
        ],
      },
      {
        id: "cat-tech",
        label: "Web & Technologies",
        children: [
          {
            id: "sub-tech-web",
            label: "Web Servers & Gateways",
            children: webGateways.map((t) => ({
              id: `tech-${t}`,
              label: t,
              count: count((s) => s.technologies.includes(t)),
              filterKey: "tech",
              value: t,
            })),
          },
          {
            id: "sub-tech-apps",
            label: "Apps & Frameworks",
            children: appsFrameworks.map((t) => ({
              id: `tech-${t}`,
              label: t,
              count: count((s) => s.technologies.includes(t)),
              filterKey: "tech",
              value: t,
            })),
          },
          {
            id: "sub-tech-db",
            label: "Databases & Storage",
            children: dbStores.map((t) => ({
              id: `tech-${t}`,
              label: t,
              count: count((s) => s.technologies.includes(t)),
              filterKey: "tech",
              value: t,
            })),
          },
          {
            id: "sub-http",
            label: "HTTP Status Codes",
            children: [200, 302, 401, 403, 502].map((code) => ({
              id: `http-${code}`,
              label: `HTTP ${code}`,
              count: count((s) => s.statusCode === code),
              filterKey: "statusCode",
              value: String(code),
            })),
          },
        ],
      },
      {
        id: "cat-tls",
        label: "TLS & Certificates",
        children: [
          {
            id: "sub-cert-win",
            label: "Validity Window",
            children: [
              {
                id: "cert-valid",
                label: "Valid SSL (≥ 30d)",
                count: count((s) => Boolean(s.certificate && s.certificate.daysLeft >= 30)),
                filterKey: "certWindow",
                value: "Valid",
              },
              {
                id: "cert-expiring",
                label: "Expiring (< 30d)",
                count: count((s) => Boolean(s.certificate && s.certificate.daysLeft < 30)),
                filterKey: "certWindow",
                value: "Expiring",
              },
              {
                id: "cert-crit",
                label: "Critical (< 14d)",
                count: count((s) => Boolean(s.certificate && s.certificate.daysLeft < 14)),
                filterKey: "certWindow",
                value: "Critical",
              },
              {
                id: "cert-none",
                label: "No Certificate",
                count: count((s) => !s.certificate),
                filterKey: "certWindow",
                value: "None",
              },
            ],
          },
          {
            id: "sub-tls-ver",
            label: "TLS Protocol",
            children: ["TLS 1.3", "TLS 1.2", "TLS 1.1"].map((v) => ({
              id: `tls-${v}`,
              label: v === "TLS 1.1" ? "TLS 1.1 (Weak)" : v,
              count: count((s) => s.certificate?.tlsVersion === v),
              filterKey: "tlsVersion",
              value: v,
            })),
          },
          {
            id: "sub-ca",
            label: "Certificate Authority",
            children: ["Let's Encrypt", "DigiCert", "Google Trust Services", "Amazon", "Sectigo"].map(
              (ca) => ({
                id: `ca-${ca}`,
                label: ca,
                count: count((s) => Boolean(s.certificate?.issuer.includes(ca))),
                filterKey: "certIssuer",
                value: ca,
              })
            ),
          },
        ],
      },
      {
        id: "cat-shot",
        label: "Screenshots & UI",
        children: [
          {
            id: "sub-shot-avail",
            label: "Capture State",
            children: [
              {
                id: "shot-with",
                label: "With Screenshot",
                count: count((s) => Boolean(s.screenshot)),
                filterKey: "screenshot",
                value: "With",
              },
              {
                id: "shot-without",
                label: "Without Screenshot",
                count: count((s) => !s.screenshot),
                filterKey: "screenshot",
                value: "Without",
              },
            ],
          },
          {
            id: "sub-shot-theme",
            label: "Captured UI Theme",
            children: (
              [
                { val: "light", label: "Light Portal" },
                { val: "dark", label: "Dark Interface" },
                { val: "console", label: "Console / API" },
              ] as const
            ).map((t) => ({
              id: `theme-${t.val}`,
              label: t.label,
              count: count((s) => s.screenshot?.theme === t.val),
              filterKey: "shotTheme",
              value: t.val,
            })),
          },
        ],
      },
      {
        id: "cat-sort",
        label: "Sort Order",
        children: [
          {
            id: "sub-sort-host",
            label: "By Hostname",
            children: [
              { id: "sort-az", label: "Host A to Z", filterKey: "sortBy", value: "HostAZ" },
              { id: "sort-za", label: "Host Z to A", filterKey: "sortBy", value: "HostZA" },
            ],
          },
          {
            id: "sub-sort-prio",
            label: "By Risk & Time",
            children: [
              { id: "sort-risk", label: "Highest Risk First", filterKey: "sortBy", value: "Risk" },
              { id: "sort-time", label: "Newest First", filterKey: "sortBy", value: "Time" },
            ],
          },
        ],
      },
    ]
  }, [])

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase()
    const riskRank = { Critical: 0, High: 1, Medium: 2, Low: 3 }

    const list = ASM_SERVICES.filter((s) => {
      if (filters.risk && s.riskLevel !== filters.risk) return false
      if (filters.shadowOnly && !s.shadowIt) return false
      if (filters.dataSource && s.dataSource !== filters.dataSource) return false
      if (filters.port && String(s.port) !== filters.port) return false
      if (filters.dnsType && s.dnsType !== filters.dnsType) return false
      if (filters.domain && s.domain !== filters.domain) return false
      if (filters.tech && !s.technologies.includes(filters.tech)) return false
      if (filters.statusCode && String(s.statusCode ?? "") !== filters.statusCode) return false
      if (filters.certWindow === "Valid" && (!s.certificate || s.certificate.daysLeft < 30)) return false
      if (filters.certWindow === "Expiring" && (!s.certificate || s.certificate.daysLeft >= 30)) return false
      if (filters.certWindow === "Critical" && (!s.certificate || s.certificate.daysLeft >= 14)) return false
      if (filters.certWindow === "None" && s.certificate) return false
      if (filters.tlsVersion && s.certificate?.tlsVersion !== filters.tlsVersion) return false
      if (filters.certIssuer && !s.certificate?.issuer.includes(filters.certIssuer)) return false
      if (filters.screenshot === "With" && !s.screenshot) return false
      if (filters.screenshot === "Without" && s.screenshot) return false
      if (filters.shotTheme && s.screenshot?.theme !== filters.shotTheme) return false
      if (!q) return true
      return (
        `${s.host}:${s.port}`.toLowerCase().includes(q) ||
        s.ip.toLowerCase().includes(q) ||
        (s.title ?? "").toLowerCase().includes(q) ||
        s.technologies.some((t) => t.toLowerCase().includes(q)) ||
        (s.certificate?.subject ?? "").toLowerCase().includes(q) ||
        s.dnsValue.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (filters.sortBy === "HostAZ") return `${a.host}:${a.port}`.localeCompare(`${b.host}:${b.port}`)
      if (filters.sortBy === "HostZA") return `${b.host}:${b.port}`.localeCompare(`${a.host}:${a.port}`)
      if (filters.sortBy === "Risk") return riskRank[a.riskLevel] - riskRank[b.riskLevel]
      return b.time.localeCompare(a.time)
    })
  }, [search, filters])

  const handleExport = (format: "csv" | "xlsx") => {
    const header = ["Service", "IP", "Risk", "Status", "DNS Type", "DNS Value", "Technologies", "Certificate", "Time"]
    const rows = filteredServices.map((s) => [
      `${s.host}:${s.port}`,
      s.ip,
      s.riskLevel,
      s.statusCode ?? "",
      s.dnsType,
      s.dnsValue,
      s.technologies.join("; "),
      s.certificate ? `SSL ${s.certificate.daysLeft}d (${s.certificate.issuer})` : "",
      s.time,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n")
    downloadFile(
      csv,
      `asm-assets-services.${format === "csv" ? "csv" : "xls"}`,
      format === "csv" ? "text/csv;charset=utf-8;" : "application/vnd.ms-excel"
    )
  }

  const drillIntoServices = (term: string) => {
    setSearch(term)
    setActiveTab("Services")
  }

  const serviceColumns: DataTableColumn<AsmServiceRecord>[] = [
    {
      key: "service",
      header: "Service",
      headerClassName: "text-left",
      render: (row) => (
        <div className="min-w-[230px] max-w-[300px] space-y-1.5">
          {/* Top identity row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13px] font-semibold text-foreground">
              {row.host}:{row.port}
            </span>
            {row.statusCode && <StatusCodePill code={row.statusCode} />}
            {row.shadowIt && (
              <span className="rounded-full border border-red-500/40 bg-red-500/12 px-1.5 py-[1px] text-[10px] font-medium text-red-600 dark:text-red-400">
                Shadow IT
              </span>
            )}
          </div>

          {row.title && (
            <div className="truncate text-[11px] text-muted-foreground" title={row.title}>
              {row.title}
            </div>
          )}

          {/* Neat wrap of metadata chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] font-mono text-[10.5px] font-medium text-foreground">
              {row.ip}
            </span>
            <RiskBadge risk={row.riskLevel} />
            <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] font-mono text-[10px] font-medium text-foreground">
              {row.protocol}
            </span>
            {row.bannerChip &&
              row.bannerChip.toLowerCase() !== row.dataSource.toLowerCase() && (
                <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] text-[10px] font-medium text-muted-foreground">
                  {row.bannerChip}
                </span>
              )}
            <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] text-[10px] font-medium text-muted-foreground">
              {row.dataSource}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "dns",
      header: "DNS",
      headerClassName: "text-left w-[152px] max-w-[152px]",
      cellClassName: "w-[152px] max-w-[152px]",
      render: (row) => {
        // Vary DNS record chips realistically per service instead of repeating all 4 on every row
        const records: Array<{ type: string; value: string }> = [
          { type: row.dnsType, value: row.dnsValue },
        ]
        const hash = row.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
        const isMailHost = row.host.startsWith("mx") || row.host.includes("mail") || row.dnsType === "MX"
        const isRootOrPrimary = row.port === 443 && hash % 3 === 0

        if (row.dnsType !== "A" && hash % 2 === 0) {
          records.push({ type: "A", value: row.ip })
        }
        if (isMailHost || (isRootOrPrimary && hash % 2 === 0)) {
          records.push({
            type: "MX",
            value: `${row.domain.replace(/\./g, "-")}.mail.protection.outlook.com`,
          })
        }
        if (isRootOrPrimary) {
          records.push({ type: "NS", value: "ns31.domaincontrol.com" })
        }
        if (hash % 4 === 1) {
          records.push({ type: "TXT", value: `google-site-verifi...${row.domain}` })
        }

        return (
          <div className="space-y-1.5">
            {records.map((rec, idx) => (
              <div
                key={`${rec.type}-${idx}`}
                className="flex items-center gap-1.5"
                title={`${rec.type} ${rec.value}`}
              >
                <span className="inline-flex h-[18px] min-w-[32px] shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 px-1.5 text-[9.5px] font-semibold tracking-wide text-foreground">
                  {rec.type}
                </span>
                <span className="max-w-[100px] truncate font-mono text-[11px] text-foreground/90">
                  {rec.value}
                </span>
              </div>
            ))}
          </div>
        )
      },
    },
    {
      key: "screenshot",
      header: "Screenshot",
      headerClassName: "w-[150px]",
      cellClassName: "w-[150px]",
      render: (row) => (
        <ScreenshotThumbnail
          shot={row.screenshot}
          onClick={() => openScreenshotDialog(row)}
        />
      ),
    },
    {
      key: "technologies",
      header: "Technologies",
      render: (row) =>
        row.technologies.length > 0 ? (
          <div className="mx-auto flex min-w-[140px] max-w-[230px] flex-wrap items-center justify-center gap-1.5">
            {row.technologies.map((tech) => (
              <button
                key={tech}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setSearch(tech)
                }}
                className="inline-flex h-[22px] items-center gap-1.5 rounded-[4px] border border-border bg-card px-2 text-[10.5px] font-medium whitespace-nowrap text-foreground transition-colors hover:border-primary/60 hover:bg-accent"
              >
                <TechIcon name={tech} className="h-3 w-3 shrink-0" />
                <span>{tech}</span>
              </button>
            ))}
          </div>
        ) : (
          <span className="text-[12px] text-muted-foreground">—</span>
        ),
    },
    {
      key: "certificate",
      header: "Certificate",
      render: (row) =>
        row.certificate ? (
          <div className="mx-auto flex max-w-[185px] flex-col items-center gap-1">
            <div className="flex flex-wrap items-center justify-center gap-1">
              <span
                className={`inline-flex h-[20px] items-center rounded-full border px-2 text-[10px] font-medium whitespace-nowrap ${
                  row.certificate.daysLeft < 30
                    ? "border-destructive/40 bg-destructive/15 text-destructive"
                    : "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                SSL {row.certificate.daysLeft}d
              </span>
              <span className="inline-flex h-[20px] items-center rounded-full border border-border bg-muted/60 px-2 text-[10px] font-medium whitespace-nowrap text-muted-foreground">
                {row.certificate.tlsVersion}
              </span>
            </div>
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="inline-flex h-[20px] max-w-[175px] cursor-default items-center rounded-[4px] border border-border bg-card px-2 text-[10px] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
                    <span className="truncate">{row.certificate.issuer}</span>
                  </span>
                }
              />
              <TooltipContent side="top" align="center" className="max-w-[360px] break-words text-[11px]">
                {row.certificate.issuer}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="inline-flex h-[20px] max-w-[175px] cursor-default items-center rounded-[4px] border border-border bg-muted/60 px-2 text-[10px] font-medium text-foreground transition-colors hover:border-primary/50">
                    <span className="truncate">{row.certificate.subject}</span>
                  </span>
                }
              />
              <TooltipContent side="top" align="center" className="max-w-[360px] break-all font-mono text-[11px]">
                {row.certificate.subject}
              </TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <span className="text-[12px] text-muted-foreground">—</span>
        ),
    },
    {
      key: "time",
      header: "Time",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap text-[11.5px] text-[#BCC3D1]",
      render: (row) => row.time,
    },
  ]

  /* Aggregations for all 11 assessment sub-tabs */
  const techCounts = useMemo(() => {
    const map = new Map<string, { count: number; critical: number; hosts: Set<string> }>()
    ASM_SERVICES.forEach((s) => {
      s.technologies.forEach((t) => {
        const cur = map.get(t) ?? { count: 0, critical: 0, hosts: new Set<string>() }
        cur.count += 1
        if (s.riskLevel === "Critical" || s.riskLevel === "High") cur.critical += 1
        cur.hosts.add(s.host)
        map.set(t, cur)
      })
    })
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count)
  }, [])

  const ipGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.ip) ?? []
      list.push(s)
      map.set(s.ip, list)
    })
    return Array.from(map.entries())
  }, [])

  const portGroups = useMemo(() => {
    const map = new Map<number, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.port) ?? []
      list.push(s)
      map.set(s.port, list)
    })
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length)
  }, [])

  const hostGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.host) ?? []
      list.push(s)
      map.set(s.host, list)
    })
    return Array.from(map.entries())
  }, [])

  const domainGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.domain) ?? []
      list.push(s)
      map.set(s.domain, list)
    })
    return Array.from(map.entries())
  }, [])

  const statusGroups = useMemo(() => {
    const map = new Map<number, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      if (s.statusCode) {
        const list = map.get(s.statusCode) ?? []
        list.push(s)
        map.set(s.statusCode, list)
      }
    })
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [])

  const webServerGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      if (s.webServer) {
        const list = map.get(s.webServer) ?? []
        list.push(s)
        map.set(s.webServer, list)
      }
    })
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length)
  }, [])

  return (
    <TooltipProvider>
      <div className="flex h-full min-h-0 flex-col gap-3">
      {fullPageAsset ? (
        <AssetFullDetail
          asset={fullPageAsset}
          onBack={() => setFullPageAsset(null)}
          onOpenScreenshot={openScreenshotDialog}
        />
      ) : (
        <>
      {/* Pinned Header + Export Buttons */}
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">
            Assets &amp; Services Assessment
          </h1>
          <p className="mt-1 text-[12.5px] text-[#98A0B2]">
            Probed services, DNS resolution, live web screenshots, technology stacks, TLS certificates, and discovery timestamps
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] transition-colors hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport("xlsx")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] transition-colors hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            XLSX
          </button>
        </div>
      </div>

      {/* Pinned Assessment Element Sub-Tabs */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-[22px] gap-y-2 border-b border-white/[0.06] pb-1">
        {ASSET_SUB_TABS.map((tab) => {
          const active = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab)
                setSubSearch("")
              }}
              className={`relative pb-[9px] text-[13.5px] transition-colors ${
                active
                  ? "font-medium text-foreground"
                  : "font-normal text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
              {active && (
                <span className="absolute right-0 bottom-[-1px] left-0 h-[2px] rounded-full bg-primary" />
              )}
            </button>
          )
        })}
      </div>

      {/* SERVICES TAB (Main 6-column Assessment Table) */}
      {activeTab === "Services" && (
        <>
          {/* Unified Search + Deep Cascading Filter Dropdown */}
          <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search services, hosts, IPs, tech..."
                className="w-full rounded-[5px] border border-white/[0.08] bg-[#212735] py-[6px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
              />
            </div>

            <UnifiedCascadeFilter
              tree={filterTree}
              filters={filters}
              onSelectLeaf={handleSelectFilterLeaf}
              onReset={() => setFilters(DEFAULT_ACTIVE_FILTERS)}
            />
          </div>

          <DataTable
            key={`${search}-${JSON.stringify(filters)}`}
            data={filteredServices}
            columns={serviceColumns}
            getRowKey={(row) => row.id}
            onRowClick={(row) => setSelectedAsset(row)}
          />
        </>
      )}

      {/* TECHNOLOGIES TAB */}
      {activeTab === "Technologies" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = techCounts
          .map(([name, info]) => ({
            name,
            count: info.count,
            ...getTechMeta(name),
          }))
          .filter(
            (r) =>
              !q ||
              r.name.toLowerCase().includes(q) ||
              r.description.toLowerCase().includes(q) ||
              r.categories.some((c) => c.toLowerCase().includes(q))
          )
        return (
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
                <input
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search technology..."
                  className="w-full rounded-[5px] border border-border bg-card py-[6px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                {rows.length} entries
              </span>
            </div>
            <DataTable
              key={`tech-${subSearch}`}
              data={rows}
              getRowKey={(r) => r.name}
              onRowClick={(r) => drillIntoServices(r.name)}
              columns={[
                {
                  key: "tech",
                  header: "Technology",
                  render: (r) => (
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card">
                        <TechIcon name={r.name} className="h-4 w-4 shrink-0" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-foreground">
                          {r.name}
                        </div>
                        <div className="max-w-[340px] truncate text-[11.5px] text-muted-foreground">
                          {r.description}
                        </div>
                      </div>
                    </div>
                  ),
                },
                {
                  key: "categories",
                  header: "Categories",
                  render: (r) => (
                    <div className="mx-auto flex flex-wrap items-center justify-center gap-1.5">
                      {r.categories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex h-[22px] items-center rounded-full border border-border bg-muted/60 px-2.5 text-[11px] font-medium whitespace-nowrap text-foreground"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  ),
                },
                {
                  key: "services",
                  header: "Services",
                  cellClassName: "text-[13px] font-semibold tabular-nums text-foreground",
                  render: (r) => r.count,
                },
              ]}
            />
          </>
        )
      })()}

      {/* IPs TAB */}
      {activeTab === "IPs" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = ipGroups.filter(([ip]) => !q || ip.toLowerCase().includes(q))
        return (
          <AssetDistributionView
            title="IPs"
            search={subSearch}
            onSearchChange={setSubSearch}
            searchPlaceholder="Search ip address..."
            items={rows.map(([ip, recs]) => ({
              key: ip,
              label: ip,
              mono: true,
              meta: `${new Set(recs.map((r) => r.port)).size} ports`,
              count: recs.length,
              criticalCount: recs.filter((r) => r.riskLevel === "Critical" || r.riskLevel === "High").length,
              samples: Array.from(new Set(recs.map((r) => r.host))),
              onSelect: () => drillIntoServices(ip),
            }))}
          />
        )
      })()}

      {/* PORTS TAB */}
      {activeTab === "Ports" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = portGroups.filter(([port]) => !q || String(port).includes(q))
        return (
          <AssetDistributionView
            title="Ports"
            search={subSearch}
            onSearchChange={setSubSearch}
            searchPlaceholder="Search port..."
            items={rows.map(([port, recs]) => ({
              key: String(port),
              label: `Port ${port}`,
              mono: true,
              meta: recs[0].protocol.toUpperCase(),
              count: recs.length,
              criticalCount: recs.filter((r) => r.riskLevel === "Critical" || r.riskLevel === "High").length,
              samples: Array.from(new Set(recs.map((r) => r.host))),
              onSelect: () => drillIntoServices(`:${port}`),
            }))}
          />
        )
      })()}

      {/* HOSTS TAB */}
      {activeTab === "Hosts" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = hostGroups
          .map(([host, recs]) => {
            const hasWeb = recs.some((r) => Boolean(r.statusCode) || r.protocol.startsWith("http"))
            const assetType = hasWeb ? "Web application" : "Public host"
            const assetName = hasWeb ? `${recs[0].protocol.split(" ")[0]}://${host}` : host
            const openFindings = recs.filter(
              (r) => r.riskLevel === "Critical" || r.riskLevel === "High"
            ).length
            return {
              host,
              assetName,
              assetType,
              openServices: recs.length,
              openFindings,
              firstSeen: recs[recs.length - 1].time,
              lastSeen: recs[0].time,
            }
          })
          .filter((r) => {
            if (hostTypeFilter !== "all" && r.assetType !== hostTypeFilter) return false
            return !q || r.assetName.toLowerCase().includes(q) || r.assetType.toLowerCase().includes(q)
          })
        return (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
                <input
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search assets..."
                  className="w-full rounded-[5px] border border-border bg-card py-[6px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <SelectDropdown
                value={hostTypeFilter}
                onValueChange={(v) => setHostTypeFilter(v as typeof hostTypeFilter)}
                ariaLabel="Filter host type"
                options={[
                  { value: "all", label: "All types" },
                  { value: "Public host", label: "Public host" },
                  { value: "Web application", label: "Web application" },
                ]}
              />
            </div>
            <DataTable
              key={`hosts-${subSearch}-${hostTypeFilter}`}
              data={rows}
              getRowKey={(r) => r.host}
              onRowClick={(r) => drillIntoServices(r.host)}
              columns={[
                {
                  key: "asset",
                  header: "Asset",
                  render: (r) => (
                    <TruncatedChip value={r.assetName} maxWidthClass="max-w-[200px]" mono />
                  ),
                },
                {
                  key: "type",
                  header: "Type",
                  cellClassName: "text-[12.5px] text-muted-foreground whitespace-nowrap",
                  render: (r) => r.assetType,
                },
                {
                  key: "openServices",
                  header: "Open Services",
                  cellClassName: "text-[12.5px] font-medium tabular-nums text-foreground",
                  render: (r) => r.openServices,
                },
                {
                  key: "openFindings",
                  header: "Open Findings",
                  cellClassName: "text-[12.5px] font-medium tabular-nums text-foreground",
                  render: (r) => r.openFindings,
                },
                {
                  key: "firstSeen",
                  header: "First Seen",
                  cellClassName: "whitespace-nowrap text-[12px] text-muted-foreground",
                  render: (r) => r.firstSeen,
                },
                {
                  key: "lastSeen",
                  header: "Last Seen",
                  cellClassName: "whitespace-nowrap text-[12px] text-muted-foreground",
                  render: (r) => r.lastSeen,
                },
              ]}
            />
          </>
        )
      })()}

      {/* DOMAINS TAB */}
      {activeTab === "Domains" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = domainGroups.filter(([domain]) => !q || domain.toLowerCase().includes(q))
        return (
          <AssetDistributionView
            title="Domains"
            search={subSearch}
            onSearchChange={setSubSearch}
            searchPlaceholder="Search domain..."
            items={rows.map(([domain, recs]) => ({
              key: domain,
              label: domain,
              meta: `${new Set(recs.map((r) => r.host)).size} unique hosts · ${recs.filter((r) => r.certificate).length} TLS certs`,
              count: recs.length,
              criticalCount: recs.filter((r) => r.riskLevel === "Critical" || r.riskLevel === "High").length,
              samples: Array.from(new Set(recs.map((r) => r.host))),
              onSelect: () => drillIntoServices(domain),
            }))}
          />
        )
      })()}

      {/* STATUS CODES TAB */}
      {activeTab === "Status codes" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = statusGroups.filter(([code]) => !q || String(code).includes(q))
        return (
          <AssetDistributionView
            title="Status codes"
            search={subSearch}
            onSearchChange={setSubSearch}
            searchPlaceholder="Search status code..."
            items={rows.map(([code, recs]) => ({
              key: String(code),
              label: `HTTP ${code}`,
              badge: <StatusCodePill code={code} />,
              meta: recs[0].title ?? "HTTP response",
              count: recs.length,
              criticalCount: recs.filter((r) => r.riskLevel === "Critical" || r.riskLevel === "High").length,
              samples: Array.from(new Set(recs.map((r) => `${r.host}:${r.port}`))),
              onSelect: () => drillIntoServices(String(code)),
            }))}
          />
        )
      })()}

      {/* TITLES TAB */}
      {activeTab === "Titles" && (() => {
        const q = subSearch.trim().toLowerCase()
        const titleMap = new Map<string, AsmServiceRecord[]>()
        ASM_SERVICES.forEach((s) => {
          if (!s.title) return
          const list = titleMap.get(s.title) ?? []
          list.push(s)
          titleMap.set(s.title, list)
        })
        const rows = Array.from(titleMap.entries()).filter(
          ([title]) => !q || title.toLowerCase().includes(q)
        )
        return (
          <AssetDistributionView
            title="Titles"
            search={subSearch}
            onSearchChange={setSubSearch}
            searchPlaceholder="Search page title..."
            items={rows.map(([title, recs]) => ({
              key: title,
              label: title,
              meta: recs[0].statusCode ? `HTTP ${recs[0].statusCode}` : undefined,
              count: recs.length,
              criticalCount: recs.filter((r) => r.riskLevel === "Critical" || r.riskLevel === "High").length,
              samples: Array.from(new Set(recs.map((r) => `${r.host}:${r.port}`))),
              onSelect: () => drillIntoServices(title),
            }))}
          />
        )
      })()}

      {/* WEB SERVERS TAB */}
      {activeTab === "Web servers" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = webServerGroups.filter(([srv]) => !q || srv.toLowerCase().includes(q))
        return (
          <AssetDistributionView
            title="Web servers"
            search={subSearch}
            onSearchChange={setSubSearch}
            searchPlaceholder="Search web server..."
            items={rows.map(([srv, recs]) => ({
              key: srv,
              label: srv,
              meta: `${new Set(recs.map((r) => r.domain)).size} domains`,
              count: recs.length,
              criticalCount: recs.filter((r) => r.riskLevel === "Critical" || r.riskLevel === "High").length,
              samples: Array.from(new Set(recs.map((r) => `${r.host}:${r.port}`))),
              onSelect: () => drillIntoServices(srv),
            }))}
          />
        )
      })()}

      {/* TLS TAB */}
      {activeTab === "TLS" && (() => {
        const q = subSearch.trim().toLowerCase()
        const rows = ASM_SERVICES.filter((s) => s.certificate)
          .filter((s) => {
            const isExpiring = s.certificate!.daysLeft < 30
            if (tlsStateFilter === "expiring" && !isExpiring) return false
            if (tlsStateFilter === "valid" && isExpiring) return false
            if (!q) return true
            return (
              s.host.toLowerCase().includes(q) ||
              s.ip.toLowerCase().includes(q) ||
              s.certificate!.subject.toLowerCase().includes(q) ||
              s.certificate!.issuer.toLowerCase().includes(q)
            )
          })
          .sort((a, b) =>
            tlsSort === "soonest"
              ? a.certificate!.daysLeft - b.certificate!.daysLeft
              : b.certificate!.daysLeft - a.certificate!.daysLeft
          )
        return (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
                <input
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search certificates..."
                  className="w-full rounded-[5px] border border-border bg-card py-[6px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <SelectDropdown
                value={tlsStateFilter}
                onValueChange={(v) => setTlsStateFilter(v as typeof tlsStateFilter)}
                ariaLabel="Filter certificate state"
                options={[
                  { value: "all", label: "All states" },
                  { value: "expiring", label: "Expiring soon" },
                  { value: "valid", label: "Valid" },
                ]}
              />
              <SelectDropdown
                value={tlsSort}
                onValueChange={(v) => setTlsSort(v as typeof tlsSort)}
                ariaLabel="Sort certificates"
                options={[
                  { value: "soonest", label: "Ending soonest" },
                  { value: "latest", label: "Ending latest" },
                ]}
              />
            </div>
            <DataTable
              key={`tls-${subSearch}-${tlsStateFilter}-${tlsSort}`}
              data={rows}
              getRowKey={(s) => s.id}
              onRowClick={(s) => drillIntoServices(s.host)}
              columns={[
                {
                  key: "host",
                  header: "Host",
                  cellClassName: "max-w-[170px]",
                  render: (s) => (
                    <TruncatedText
                      value={s.protocol.startsWith("http") ? `https://${s.host}` : s.host}
                      maxWidthClass="max-w-[155px]"
                      bold
                    />
                  ),
                },
                {
                  key: "subject",
                  header: "Subject",
                  cellClassName: "max-w-[155px]",
                  render: (s) => (
                    <TruncatedText
                      value={`CN=${s.certificate!.subject}`}
                      maxWidthClass="max-w-[140px]"
                      mono
                    />
                  ),
                },
                {
                  key: "names",
                  header: "Names",
                  cellClassName: "max-w-[145px]",
                  render: (s) => (
                    <TruncatedText
                      value={s.certificate!.subject}
                      maxWidthClass="max-w-[130px]"
                      muted
                    />
                  ),
                },
                {
                  key: "issuer",
                  header: "Issuer",
                  cellClassName: "max-w-[165px]",
                  render: (s) => (
                    <TruncatedText
                      value={s.certificate!.issuer}
                      maxWidthClass="max-w-[150px]"
                      muted
                    />
                  ),
                },
                {
                  key: "ends",
                  header: "Ends",
                  cellClassName: "whitespace-nowrap text-[11.5px] text-muted-foreground tabular-nums",
                  render: (s) => formatCertEndDate(s.certificate!.daysLeft),
                },
                {
                  key: "state",
                  header: "State",
                  cellClassName: "whitespace-nowrap",
                  render: (s) => {
                    const expiring = s.certificate!.daysLeft < 30
                    return (
                      <span
                        className={`inline-flex h-[20px] items-center rounded-full border px-2 text-[10.5px] font-medium whitespace-nowrap ${
                          expiring
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {expiring ? "Expiring soon" : "Valid"}
                      </span>
                    )
                  },
                },
              ]}
            />
          </>
        )
      })()}

      {/* DNS TAB */}
      {activeTab === "DNS" && (() => {
        const q = subSearch.trim().toLowerCase()
        const allTypes = Array.from(new Set(ASM_SERVICES.map((s) => s.dnsType))).sort()
        const rows = ASM_SERVICES.filter((s) => {
          if (dnsTypeFilter !== "all" && s.dnsType !== dnsTypeFilter) return false
          if (!q) return true
          return (
            s.host.toLowerCase().includes(q) ||
            s.dnsValue.toLowerCase().includes(q) ||
            s.dnsType.toLowerCase().includes(q)
          )
        })
        return (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
                <input
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search DNS records..."
                  className="w-full rounded-[5px] border border-border bg-card py-[6px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <SelectDropdown
                value={dnsTypeFilter}
                onValueChange={setDnsTypeFilter}
                ariaLabel="Filter DNS record type"
                options={[
                  { value: "all", label: "All record types" },
                  ...allTypes.map((t) => ({ value: t, label: t })),
                ]}
              />
            </div>
            <DataTable
              key={`dns-${subSearch}-${dnsTypeFilter}`}
              data={rows}
              getRowKey={(s) => s.id}
              onRowClick={(s) => drillIntoServices(s.host)}
              columns={[
                {
                  key: "name",
                  header: "Name",
                  render: (s) => (
                    <TruncatedChip value={s.host} maxWidthClass="max-w-[175px]" mono />
                  ),
                },
                {
                  key: "type",
                  header: "Type",
                  render: (s) => (
                    <span className="inline-flex h-[20px] min-w-[34px] items-center justify-center rounded-full border border-border bg-muted/60 px-2 text-[10px] font-semibold tracking-wide text-foreground">
                      {s.dnsType}
                    </span>
                  ),
                },
                {
                  key: "value",
                  header: "Value",
                  render: (s) => (
                    <TruncatedChip value={s.dnsValue} maxWidthClass="max-w-[200px]" mono muted />
                  ),
                },
                {
                  key: "firstSeen",
                  header: "First Seen",
                  cellClassName: "whitespace-nowrap text-[12px] text-muted-foreground",
                  render: (s) => s.time,
                },
                {
                  key: "lastSeen",
                  header: "Last Seen",
                  cellClassName: "whitespace-nowrap text-[12px] text-muted-foreground",
                  render: (s) => s.time,
                },
              ]}
            />
          </>
        )
      })()}

      {/* SCREENSHOTS GALLERY TAB */}
      {activeTab === "Screenshots" && (() => {
        const q = subSearch.trim().toLowerCase()
        const shots = ASM_SERVICES.filter((s) => s.screenshot).filter(
          (s) =>
            !q ||
            s.host.toLowerCase().includes(q) ||
            s.screenshot!.subtitle.toLowerCase().includes(q)
        )
        return (
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
                <input
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search screenshots..."
                  className="w-full rounded-[5px] border border-border bg-card py-[6px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                {shots.length} entries
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shots.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => openScreenshotDialog(s)}
                    className="cursor-zoom-in rounded-lg border border-border bg-card p-3.5 transition-colors hover:border-primary/60"
                  >
                    <div className="flex justify-center">
                      <ScreenshotThumbnail shot={s.screenshot} onClick={() => openScreenshotDialog(s)} />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="truncate text-[13px] font-medium text-foreground">
                        {s.host}:{s.port}
                      </div>
                      {s.statusCode ? <StatusCodePill code={s.statusCode} /> : null}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                      {s.screenshot!.subtitle || "No title recorded."}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )
      })()}

        </>
      )}

      {/* Asset Right Slide-Over Detail Panel */}
      {selectedAsset && (() => {
        const asset = selectedAsset
        const isHttps = asset.port === 443 || asset.port === 8443 || asset.bannerChip?.toLowerCase().includes("https")
        const webAddress = `${isHttps ? "https" : "http"}://${asset.host}${asset.port === 80 || asset.port === 443 ? "" : `:${asset.port}`}`
        const tlsStatus = !asset.certificate
          ? "None"
          : asset.certificate.daysLeft <= 0
            ? "Expired"
            : asset.certificate.daysLeft < 30
              ? "Expiring"
              : "Valid"
        const certEndDate = asset.certificate
          ? new Date(Date.UTC(2026, 11, 23 + asset.certificate.daysLeft)).toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
              timeZone: "UTC",
            })
          : "—"
        const shot = asset.screenshot
        const isShotLight = shot?.theme === "light"
        const isShotConsole = shot?.theme === "console"

        return (
          <div className="fixed inset-0 z-40 flex justify-end">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
              onClick={() => setSelectedAsset(null)}
            />

            {/* Slide-Over Drawer */}
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={`Details for ${asset.host}:${asset.port}`}
              className="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-border bg-card text-foreground shadow-2xl animate-in slide-in-from-right-4 duration-200"
            >
              {/* Sticky Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                <h2 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-foreground">
                  {asset.host}:{asset.port}
                </h2>
                <button
                  type="button"
                  aria-label="Close asset details"
                  onClick={() => setSelectedAsset(null)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Sections */}
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                {/* General Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    General
                  </div>
                  <div className="space-y-2.5 p-4 text-[12.5px]">
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Host</span>
                      <span className="truncate font-medium text-foreground">{asset.host}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">HTTP status</span>
                      <span>
                        {asset.statusCode ? (
                          <StatusCodePill code={asset.statusCode} />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">IP addresses</span>
                      <span className="font-medium tabular-nums text-foreground">{asset.ip}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Title</span>
                      <span className="truncate font-medium text-foreground">{asset.title || "—"}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Web server</span>
                      <span className="font-medium text-foreground">
                        {asset.webServer || asset.technologies[0] || "—"}
                      </span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">TLS certificate</span>
                      <span className="font-medium text-foreground">{tlsStatus}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Last seen</span>
                      <span className="font-medium tabular-nums text-foreground">{asset.time}</span>
                    </div>

                    {/* Screenshot Preview */}
                    {shot && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => openScreenshotDialog(asset)}
                          title={`Screenshot of ${asset.host}:${asset.port} — click to zoom`}
                          className={`group relative flex h-[196px] w-full cursor-zoom-in flex-col overflow-hidden rounded-[6px] border border-border text-left transition-all hover:border-primary ${
                            isShotLight ? "bg-[#F4F6FA]" : isShotConsole ? "bg-[#0F1523]" : "bg-[#192030]"
                          }`}
                        >
                          <div
                            className={`flex h-6 shrink-0 items-center gap-1.5 border-b px-3 ${
                              isShotLight
                                ? "border-[#E2E8F0] bg-[#E8EDF4]"
                                : "border-white/[0.06] bg-[#121726]"
                            }`}
                          >
                            <span className="h-2 w-2 rounded-full bg-[#D16B74]/85" />
                            <span className="h-2 w-2 rounded-full bg-[#E0975C]/85" />
                            <span className="h-2 w-2 rounded-full bg-[#4CD4A9]/85" />
                            <span
                              className={`ml-2 truncate text-[10px] ${
                                isShotLight ? "text-[#475569]" : "text-[#8B95AA]"
                              }`}
                            >
                              {shot.urlBar}
                            </span>
                          </div>
                          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                            <span
                              className={`text-[10px] font-medium uppercase tracking-wider ${
                                isShotLight ? "text-[#3B5BFE]" : "text-[#85A5C8]"
                              }`}
                            >
                              {shot.brand}
                            </span>
                            <div
                              className={`mt-1.5 text-[24px] font-semibold tracking-tight ${
                                isShotLight
                                  ? "text-[#1E293B]/60"
                                  : isShotConsole
                                    ? "text-[#7D9BFF]"
                                    : "text-[#F4F6FA]"
                              }`}
                            >
                              {shot.title}
                            </div>
                            <div
                              className={`mt-1 max-w-xs text-[11px] ${
                                isShotLight ? "text-[#64748B]" : "text-[#94A3B8]"
                              }`}
                            >
                              {shot.subtitle}
                            </div>
                          </div>
                          <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded bg-background/85 px-2 py-0.5 text-[10px] font-medium text-foreground opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" />
                            Zoom
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                {/* Network Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    Network
                  </div>
                  <div className="space-y-2.5 p-4 text-[12.5px]">
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Port</span>
                      <span className="font-medium tabular-nums text-foreground">{asset.port}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Protocol</span>
                      <span className="font-medium text-foreground">{asset.protocol}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Service</span>
                      <span className="font-medium text-foreground">
                        {asset.bannerChip || `${isHttps ? "https" : "http"} ${asset.webServer || asset.protocol}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Web address</span>
                      <a
                        href={webAddress}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate font-medium text-primary hover:underline"
                      >
                        {webAddress}
                      </a>
                    </div>
                  </div>
                </section>

                {/* Certificate Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    Certificate
                  </div>
                  {asset.certificate ? (
                    <div className="space-y-2.5 p-4 text-[12.5px]">
                      <div className="grid grid-cols-[118px_1fr] items-start gap-2">
                        <span className="text-muted-foreground">Issuer</span>
                        <span className="font-medium text-foreground">{asset.certificate.issuer}</span>
                      </div>
                      <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Names</span>
                        <span className="truncate font-medium text-foreground">{asset.certificate.subject}</span>
                      </div>
                      <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Ends</span>
                        <span className="font-medium tabular-nums text-foreground">{certEndDate}</span>
                      </div>
                      <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Days left</span>
                        <span className="font-medium tabular-nums text-foreground">{asset.certificate.daysLeft}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 text-[12.5px] text-muted-foreground">
                      No TLS certificate detected for this service.
                    </div>
                  )}
                </section>

                {/* Technologies Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    Technologies
                  </div>
                  <div className="p-4">
                    {asset.technologies.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {asset.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-muted/60 px-2.5 py-1 text-[11.5px] font-medium text-foreground"
                          >
                            <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                            <span>{tech}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[12.5px] text-muted-foreground">—</span>
                    )}
                  </div>
                </section>

                {/* DNS Records Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    DNS records
                  </div>
                  <div className="flex items-center gap-3 p-4 text-[12.5px]">
                    <span className="inline-flex min-w-[26px] items-center justify-center rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                      {asset.dnsType}
                    </span>
                    <span className="truncate font-medium tabular-nums text-foreground">
                      {asset.dnsValue}
                    </span>
                  </div>
                </section>
              </div>

              {/* Sticky Footer */}
              <div className="flex shrink-0 items-center justify-end border-t border-border bg-card px-5 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAsset(null)
                    setFullPageAsset(asset)
                  }}
                  className="inline-flex items-center justify-center rounded-[6px] bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  View full page
                </button>
              </div>
            </aside>
          </div>
        )
      })()}

      {/* Screenshot Zoom-In Dialog Box */}
      {lightboxShot && lightboxShot.screenshot && (() => {
        const shot = lightboxShot.screenshot
        const isLight = shot.theme === "light"
        const isConsole = shot.theme === "console"

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Screenshot preview for ${lightboxShot.host}:${lightboxShot.port}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px] animate-in fade-in duration-150"
            onClick={() => setLightboxShot(null)}
          >
            <div
              className="w-full max-w-3xl overflow-hidden rounded-[8px] border border-border bg-card text-foreground shadow-2xl animate-in zoom-in-95 fade-in duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Dialog Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/50 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15.5px] font-medium text-foreground">
                      {lightboxShot.host}:{lightboxShot.port}
                    </span>
                    <RiskBadge risk={lightboxShot.riskLevel} />
                    {lightboxShot.statusCode && <StatusCodePill code={lightboxShot.statusCode} />}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
                    <span className="font-mono">{lightboxShot.ip}</span>
                    <span>·</span>
                    <span>{shot.subtitle}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Interactive Zoom Controls */}
                  <div className="flex items-center gap-1 rounded-[5px] border border-border bg-background p-1">
                    <button
                      type="button"
                      aria-label="Zoom out screenshot"
                      onClick={() => setShotZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <ZoomOut className="h-[14px] w-[14px]" />
                    </button>
                    <span className="min-w-[42px] text-center text-[11px] font-medium tabular-nums text-foreground">
                      {Math.round(shotZoom * 100)}%
                    </span>
                    <button
                      type="button"
                      aria-label="Zoom in screenshot"
                      onClick={() => setShotZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <ZoomIn className="h-[14px] w-[14px]" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Close screenshot dialog"
                    onClick={() => setLightboxShot(null)}
                    className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-background px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Zoomable Browser Screenshot Stage */}
              <div className="max-h-[70vh] overflow-auto bg-muted/30 p-5">
                <div
                  onClick={() => setShotZoom((z) => (z >= 1.5 ? 1 : Number((z + 0.25).toFixed(2))))}
                  title="Click screenshot to toggle zoom"
                  style={{
                    transform: `scale(${shotZoom})`,
                    transformOrigin: "top center",
                  }}
                  className={`mx-auto max-w-[640px] cursor-zoom-in overflow-hidden rounded-[7px] border border-border shadow-2xl transition-transform duration-200 ${
                    isLight ? "bg-[#EFF3F8]" : isConsole ? "bg-[#0E1320]" : "bg-[#192030]"
                  }`}
                >
                  {/* Realistic Browser Address Bar */}
                  <div
                    className={`flex items-center gap-2 border-b px-3.5 py-2.5 text-[11.5px] ${
                      isLight
                        ? "border-[#CFD7E3] bg-[#DEE5EF] text-[#4A5568]"
                        : "border-white/[0.06] bg-[#111725] text-[#98A0B2]"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D16B74]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E0975C]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#4CD4A9]" />
                    <div
                      className={`ml-2 flex-1 truncate rounded-[4px] px-2.5 py-1 font-mono text-[11px] ${
                        isLight ? "bg-white/80 text-[#1E2534]" : "bg-[#1A2132] text-[#CBD2DF]"
                      }`}
                    >
                      https://{shot.urlBar}
                    </div>
                  </div>

                  {/* Expanded Captured Page Viewport */}
                  <div className="flex min-h-[290px] flex-col items-center justify-center p-8 text-center">
                    <div
                      className={`rounded-[5px] border px-3 py-1 text-[10.5px] font-medium uppercase tracking-wider ${
                        isLight
                          ? "border-[#CBD5E1] bg-white text-[#364EE4]"
                          : "border-[#2D3D6B] bg-[#16203A] text-[#85A5C8]"
                      }`}
                    >
                      {shot.brand}
                    </div>

                    <div
                      className={`mt-4 text-[26px] font-semibold tracking-tight ${
                        isLight ? "text-[#1A202C]" : isConsole ? "text-[#7D9BFF]" : "text-[#F4F6FA]"
                      }`}
                    >
                      {shot.title}
                    </div>

                    <div
                      className={`mt-2 max-w-md text-[13px] leading-relaxed ${
                        isLight ? "text-[#4A5568]" : "text-[#98A0B2]"
                      }`}
                    >
                      {shot.subtitle}
                    </div>

                    {/* Mock Interface Wireframe Elements matching captured page */}
                    <div
                      className={`mt-6 w-full max-w-[300px] space-y-2.5 rounded-[6px] border p-4 ${
                        isLight
                          ? "border-[#D5DDE8] bg-white/90"
                          : "border-white/[0.06] bg-[#121826]/85"
                      }`}
                    >
                      <div
                        className={`h-2.5 w-2/3 rounded ${
                          isLight ? "bg-[#CBD5E1]" : "bg-[#2A334A]"
                        }`}
                      />
                      <div
                        className={`h-8 w-full rounded border ${
                          isLight
                            ? "border-[#CBD5E1] bg-[#F8FAFC]"
                            : "border-white/[0.06] bg-[#192134]"
                        }`}
                      />
                      <div className="flex gap-2">
                        <div className="h-7 flex-1 rounded bg-primary" />
                        <div
                          className={`h-7 w-20 rounded ${
                            isLight ? "bg-[#E2E8F0]" : "bg-[#242D42]"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dialog Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/50 px-5 py-2.5 text-[11.5px] text-muted-foreground">
                <span>Captured: {lightboxShot.time} · Stack: {lightboxShot.technologies.join(", ") || lightboxShot.protocol}</span>
                <span>Click preview to zoom or press Esc to close</span>
              </div>
            </div>
          </div>
        )
      })()}
      </div>
    </TooltipProvider>
  )
}
```

### `src/components/AssetFullDetail.tsx`
```tsx
import { ArrowLeft, ZoomIn } from "lucide-react"
import { TechIcon } from "@/components/TechIcon"
import {
  ASM_CHANGES,
  ASM_FINDINGS,
  ASM_SERVICES,
  type AsmServiceRecord,
} from "@/data/asmData"

function pseudoHash(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length
  let h2 = 0x41c6ce57 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  const part = (n: number) =>
    ((n >>> 0).toString(16).padStart(8, "0") +
      ((Math.imul(n, 2246822507) >>> 0).toString(16).padStart(8, "0")))
  return (part(h1) + part(h2) + part(h1 ^ h2) + part(h2 + h1)).slice(0, 64)
}

function formatDate(daysOffsetFromBase: number, withTime = false): string {
  const dt = new Date(Date.UTC(2026, 11, 23 + daysOffsetFromBase, 5, 19))
  if (withTime) {
    return (
      dt.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
        timeZone: "UTC",
      }) +
      " " +
      dt.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "UTC",
      })
    )
  }
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  })
}

function StatusCodePill({ code }: { code: number }) {
  const cls =
    code >= 500
      ? "border-red-500/35 bg-red-500/12 text-red-600 dark:text-red-400"
      : code >= 400
        ? "border-orange-500/35 bg-orange-500/12 text-orange-600 dark:text-orange-400"
        : code >= 300
          ? "border-blue-500/35 bg-blue-500/12 text-blue-600 dark:text-blue-400"
          : "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-[1px] text-[10.5px] font-semibold tabular-nums ${cls}`}>
      {code}
    </span>
  )
}

function CertStatusPill({ daysLeft }: { daysLeft: number }) {
  if (daysLeft <= 0) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-red-500/35 bg-red-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-red-600 dark:text-red-400">
        Expired
      </span>
    )
  }
  if (daysLeft < 30) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-400">
        Expiring
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-[4px] border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
      Valid
    </span>
  )
}

export function AssetFullDetail({
  asset,
  onBack,
  onOpenScreenshot,
}: {
  asset: AsmServiceRecord
  onBack: () => void
  onOpenScreenshot: (record: AsmServiceRecord) => void
}) {
  const hostServices = ASM_SERVICES.filter((s) => s.host === asset.host).sort(
    (a, b) => a.port - b.port
  )
  const services = hostServices.length > 0 ? hostServices : [asset]

  const uniqueIps = Array.from(new Set(services.map((s) => s.ip)))
  const uniquePorts = Array.from(new Set(services.map((s) => s.port))).sort(
    (a, b) => a - b
  )
  const uniqueTechs = Array.from(
    new Set(services.flatMap((s) => s.technologies))
  )

  const dnsMap = new Map<string, { type: string; value: string }>()
  for (const s of services) {
    dnsMap.set(`${s.dnsType}:${s.dnsValue}`, { type: s.dnsType, value: s.dnsValue })
  }
  for (const ip of uniqueIps) {
    const ptr = `${ip}.acme-infra.net`
    dnsMap.set(`PTR:${ptr}`, { type: "PTR", value: ptr })
  }
  const dnsRecords = Array.from(dnsMap.values())

  const domainCerts = ASM_SERVICES.filter(
    (s) => s.domain === asset.domain && s.certificate
  )
  const seenCertKeys = new Set<string>()
  const certificates = [...services, ...domainCerts]
    .filter((s) => s.certificate)
    .filter((s) => {
      const key = `${s.certificate!.subject}|${s.certificate!.issuer}|${s.port}`
      if (seenCertKeys.has(key)) return false
      seenCertKeys.add(key)
      return true
    })
    .slice(0, 8)
    .map((s) => ({
      service: s,
      cert: s.certificate!,
      starts: formatDate(s.certificate!.daysLeft - 90, true),
      ends: formatDate(s.certificate!.daysLeft, true),
      fingerprint: pseudoHash(`${s.host}:${s.port}:${s.certificate!.issuer}:${s.certificate!.subject}`),
    }))

  const openFindings = ASM_FINDINGS.filter(
    (f) => f.asset.includes(asset.host) || f.asset.includes(asset.ip)
  )

  const matchedChanges = ASM_CHANGES.filter(
    (c) => c.asset.includes(asset.host) || c.asset.includes(asset.ip)
  )
  const changeRows =
    matchedChanges.length > 0
      ? matchedChanges.map((c) => ({
          id: c.id,
          kind: c.changeType === "Added" ? ("New" as const) : ("Changed" as const),
          target: c.asset,
          timestamp: c.timestamp,
        }))
      : [
          { id: "ch-1", kind: "Changed" as const, target: asset.ip, timestamp: asset.time },
          { id: "ch-2", kind: "New" as const, target: `https://${asset.host}`, timestamp: asset.time },
          { id: "ch-3", kind: "Changed" as const, target: asset.host, timestamp: formatDate(-12, true) },
          { id: "ch-4", kind: "New" as const, target: asset.host, timestamp: formatDate(-12, true) },
        ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Top Breadcrumb + Host Header */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary transition-opacity hover:opacity-80"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Assets</span>
        </button>
        <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
          <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-foreground">
            {asset.host}
          </h1>
          <span className="inline-flex items-center rounded-[4px] border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            Subdomain
          </span>
        </div>
      </div>

      {/* Scrollable Full-Page Sections */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 pb-4">
        {/* Summary */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Summary
          </div>
          <div className="space-y-2.5 p-4 text-[12.5px]">
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">IP addresses</span>
              <span className="font-medium tabular-nums text-foreground">
                {uniqueIps.join(", ")}
              </span>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">Open ports</span>
              <span className="font-medium tabular-nums text-foreground">
                {uniquePorts.join(", ")}
              </span>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">First seen</span>
              <span className="font-medium tabular-nums text-foreground">
                {formatDate(-12, true)}
              </span>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">Last seen</span>
              <span className="font-medium tabular-nums text-foreground">
                {asset.time}
              </span>
            </div>
          </div>
        </section>

        {/* Ports and services */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Ports and services
          </div>
          <div className="divide-y divide-border">
            {services.map((svc) => {
              const isHttps =
                svc.port === 443 ||
                svc.port === 8443 ||
                svc.bannerChip?.toLowerCase().includes("https")
              const webAddress = `${isHttps ? "https" : "http"}://${svc.host}${
                svc.port === 80 || svc.port === 443 ? "" : `:${svc.port}`
              }`
              const shot = svc.screenshot
              const isLight = shot?.theme === "light"
              const isConsole = shot?.theme === "console"
              const jarm = pseudoHash(`jarm:${svc.host}:${svc.port}`).slice(0, 62)

              return (
                <div
                  key={svc.id}
                  className="grid grid-cols-1 gap-5 p-4 lg:grid-cols-[1fr_290px]"
                >
                  <div className="min-w-0 space-y-2 text-[12.5px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {svc.host}:{svc.port}
                      </span>
                      {svc.statusCode && <StatusCodePill code={svc.statusCode} />}
                      <span className="text-[11.5px] text-muted-foreground">
                        {svc.bannerChip || svc.protocol}
                      </span>
                      {svc.dataSource === "Search data" && (
                        <span className="rounded-[4px] border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Search data
                        </span>
                      )}
                    </div>

                    {svc.statusCode && (
                      <div className="grid grid-cols-[150px_1fr] gap-2">
                        <span className="text-muted-foreground">Web address</span>
                        <a
                          href={webAddress}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate font-medium text-primary hover:underline"
                        >
                          {webAddress}
                        </a>
                      </div>
                    )}
                    <div className="grid grid-cols-[150px_1fr] gap-2">
                      <span className="text-muted-foreground">IP addresses</span>
                      <span className="font-medium tabular-nums text-foreground">
                        {svc.ip}
                      </span>
                    </div>
                    {svc.title && (
                      <div className="grid grid-cols-[150px_1fr] gap-2">
                        <span className="text-muted-foreground">Title</span>
                        <span className="font-medium text-foreground">{svc.title}</span>
                      </div>
                    )}
                    {svc.webServer && (
                      <div className="grid grid-cols-[150px_1fr] gap-2">
                        <span className="text-muted-foreground">Web server</span>
                        <span className="font-medium text-foreground">{svc.webServer}</span>
                      </div>
                    )}
                    {svc.statusCode && (
                      <>
                        <div className="grid grid-cols-[150px_1fr] gap-2">
                          <span className="text-muted-foreground">Content length</span>
                          <span className="font-medium tabular-nums text-foreground">
                            {980 + ((svc.port * 7) % 1400)}
                          </span>
                        </div>
                        <div className="grid grid-cols-[150px_1fr] gap-2">
                          <span className="text-muted-foreground">Response time</span>
                          <span className="font-medium tabular-nums text-foreground">
                            {110 + ((svc.port * 13) % 420)} ms
                          </span>
                        </div>
                        <div className="grid grid-cols-[150px_1fr] gap-2">
                          <span className="text-muted-foreground">TLS fingerprint (JARM)</span>
                          <span className="break-all font-mono text-[11px] text-foreground">
                            {jarm}
                          </span>
                        </div>
                      </>
                    )}
                    {svc.technologies.length > 0 && (
                      <div className="grid grid-cols-[150px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Technologies</span>
                        <div className="flex flex-wrap gap-1">
                          {svc.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground"
                            >
                              <TechIcon name={tech} className="h-3 w-3 shrink-0" />
                              <span>{tech}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {svc.certificate && (
                      <div className="grid grid-cols-[150px_1fr] items-start gap-2">
                        <span className="text-muted-foreground">Certificate</span>
                        <div className="space-y-0.5">
                          <CertStatusPill daysLeft={svc.certificate.daysLeft} />
                          <div className="text-[11.5px] text-foreground">
                            {svc.certificate.issuer}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Ends {formatDate(svc.certificate.daysLeft)}
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-[150px_1fr] gap-2">
                      <span className="text-muted-foreground">Last seen</span>
                      <span className="font-medium tabular-nums text-foreground">
                        {svc.time}
                      </span>
                    </div>
                  </div>

                  {shot && (
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenScreenshot(svc)}
                        className={`group relative flex h-[176px] w-full cursor-zoom-in flex-col overflow-hidden rounded-[6px] border border-border text-left transition-all hover:border-primary ${
                          isLight ? "bg-[#F4F6FA]" : isConsole ? "bg-[#0F1523]" : "bg-[#192030]"
                        }`}
                      >
                        <div
                          className={`flex h-5 shrink-0 items-center gap-1 border-b px-2.5 ${
                            isLight
                              ? "border-[#E2E8F0] bg-[#E8EDF4]"
                              : "border-white/[0.06] bg-[#121726]"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#D16B74]/85" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#E0975C]/85" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#4CD4A9]/85" />
                          <span
                            className={`ml-1.5 truncate text-[9px] ${
                              isLight ? "text-[#475569]" : "text-[#8B95AA]"
                            }`}
                          >
                            {shot.urlBar}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                          <span
                            className={`text-[9.5px] font-medium uppercase tracking-wider ${
                              isLight ? "text-[#3B5BFE]" : "text-[#85A5C8]"
                            }`}
                          >
                            {shot.brand}
                          </span>
                          <div
                            className={`mt-1 text-[20px] font-semibold tracking-tight ${
                              isLight
                                ? "text-[#1E293B]/65"
                                : isConsole
                                  ? "text-[#7D9BFF]"
                                  : "text-[#F4F6FA]"
                            }`}
                          >
                            {shot.title}
                          </div>
                          <div
                            className={`mt-0.5 text-[10.5px] ${
                              isLight ? "text-[#64748B]" : "text-[#94A3B8]"
                            }`}
                          >
                            {shot.subtitle}
                          </div>
                        </div>
                        <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-background/85 px-1.5 py-0.5 text-[10px] font-medium text-foreground opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                          <ZoomIn className="h-3 w-3" />
                          Zoom
                        </span>
                      </button>
                      <span className="text-[11px] text-muted-foreground">
                        Captured {svc.time}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* DNS records */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            DNS records
          </div>
          <div className="space-y-2 p-4 text-[12.5px]">
            {dnsRecords.map((r) => (
              <div key={`${r.type}-${r.value}`} className="grid grid-cols-[56px_1fr] items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                  {r.type}
                </span>
                <span className="font-medium tabular-nums text-foreground">
                  {r.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* TLS certificates */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            TLS certificates
          </div>
          {certificates.length > 0 ? (
            <div className="divide-y divide-border">
              {certificates.map(({ service, cert, starts, ends, fingerprint }) => (
                <div key={`${service.id}-${fingerprint.slice(0, 8)}`} className="p-4 text-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      CN={cert.subject}
                    </span>
                    <CertStatusPill daysLeft={cert.daysLeft} />
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Issued by</span>
                      <span className="font-medium text-foreground">{cert.issuer}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Port</span>
                      <span className="font-medium tabular-nums text-foreground">{service.port}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Starts</span>
                      <span className="font-medium tabular-nums text-foreground">{starts}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Ends</span>
                      <span className="font-medium tabular-nums text-foreground">{ends}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Names</span>
                      <span className="font-medium text-foreground">{cert.subject}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Fingerprint</span>
                      <span className="break-all font-mono text-[11px] text-foreground">
                        {fingerprint}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-[12.5px] text-muted-foreground">
              No TLS certificates recorded for this host.
            </div>
          )}
        </section>

        {/* Technologies */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Technologies
          </div>
          <div className="p-4">
            {uniqueTechs.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {uniqueTechs.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-muted/60 px-2.5 py-1 text-[11.5px] font-medium text-foreground"
                  >
                    <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                    <span>{tech}</span>
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[12.5px] text-muted-foreground">No technologies detected.</span>
            )}
          </div>
        </section>

        {/* Open findings */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Open findings
          </div>
          {openFindings.length > 0 ? (
            <div className="divide-y divide-border">
              {openFindings.map((f) => (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12.5px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-foreground">{f.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {f.id} · {f.category}
                    </div>
                  </div>
                  <span
                    data-severity={f.severity}
                    className="inline-flex items-center rounded-[4px] px-2 py-0.5 text-[10.5px] font-semibold"
                  >
                    {f.severity}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-[12.5px] text-muted-foreground">
              No findings recorded.
            </div>
          )}
        </section>

        {/* Change history */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Change history
          </div>
          <div className="divide-y divide-border">
            {changeRows.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12px]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex w-[58px] shrink-0 items-center justify-center rounded-full border px-2 py-[1px] text-[10.5px] font-medium ${
                      ch.kind === "New"
                        ? "border-blue-500/35 bg-blue-500/12 text-blue-600 dark:text-blue-400"
                        : "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {ch.kind}
                  </span>
                  <span className="truncate font-medium text-foreground">
                    {ch.target}
                  </span>
                </div>
                <span className="tabular-nums text-[11px] text-muted-foreground">
                  {ch.timestamp}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Related assets */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Related assets
          </div>
          <div className="divide-y divide-border text-[12.5px]">
            <div className="flex items-center justify-between gap-2 px-4 py-2.5">
              <span className="font-medium text-primary">{asset.domain}</span>
              <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Subdomain of
              </span>
            </div>
            {uniqueIps.map((ip) => (
              <div key={ip} className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="font-medium tabular-nums text-primary">{ip}</span>
                <span className="text-[11px] text-muted-foreground">
                  Resolves to
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
```

### `src/components/DataTable.tsx`
```tsx
import { useState, type ReactNode } from "react"
import { Pagination } from "@/components/ui/pagination"

export interface DataTableColumn<T> {
  key: string
  header: string
  headerClassName?: string
  cellClassName?: string
  render: (row: T) => ReactNode
}

export interface DataTableProps<T> {
  data: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string
  onRowClick?: (row: T) => void
  defaultPerPage?: number
  perPageOptions?: number[]
  /** When true (default), stretches to fill parent flex column so pagination sits cleanly at bottom with zero wasted space. */
  fillContainer?: boolean
  scrollHeightClass?: string
  emptyMessage?: string
  showPagination?: boolean
}

function stripTextAlign(cls?: string): string {
  if (!cls) return ""
  return cls
    .replace(/\btext-(left|right|center|justify)\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

export function DataTable<T>({
  data,
  columns,
  getRowKey,
  onRowClick,
  defaultPerPage = 10,
  perPageOptions = [10, 25, 50],
  fillContainer = true,
  scrollHeightClass,
  emptyMessage = "No matching records found.",
  showPagination = true,
}: DataTableProps<T>) {
  const [perPage, setPerPage] = useState(defaultPerPage)
  const [page, setPage] = useState(1)

  const totalPages = Math.max(1, Math.ceil(data.length / perPage))
  const safePage = Math.min(page, totalPages)
  const visibleRows = showPagination
    ? data.slice((safePage - 1) * perPage, safePage * perPage)
    : data

  return (
    <div
      className={`flex min-w-0 flex-col overflow-hidden rounded-[6px] border border-white/[0.05] bg-[#212735] ${
        fillContainer && !scrollHeightClass ? "min-h-0 flex-1" : "shrink-0"
      }`}
    >
      {/* Independently Scrollable Table Body Container */}
      <div
        className={`overflow-auto ${
          scrollHeightClass ? scrollHeightClass : "min-h-0 flex-1"
        }`}
      >
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#1C2230] text-[11px] font-semibold tracking-[0.04em] text-[#838C9E] uppercase">
            <tr>
              {columns.map((col, colIdx) => (
                <th
                  key={col.key}
                  className={`bg-[#1C2230] px-2.5 py-2 whitespace-nowrap ${
                    colIdx === 0 ? "pl-4 text-left" : "text-center"
                  } ${stripTextAlign(col.headerClassName)}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.05]">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-[12.5px] text-[#838C9E]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr
                  key={getRowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`align-middle transition-colors hover:bg-white/[0.025] ${
                    onRowClick ? "cursor-pointer" : ""
                  }`}
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={col.key}
                      className={`px-2.5 py-1.5 ${
                        colIdx === 0 ? "pl-4 text-left" : "text-center"
                      } ${stripTextAlign(col.cellClassName)}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Global Reusable Pagination Footer */}
      {showPagination && (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          perPage={perPage}
          perPageOptions={perPageOptions}
          onPageChange={setPage}
          onPerPageChange={(next) => {
            setPerPage(next)
            setPage(1)
          }}
        />
      )}
    </div>
  )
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

### `src/components/UnifiedCascadeFilter.tsx`
```tsx
import { useEffect, useRef, useState } from "react"
import { ChevronDown, ChevronRight, SlidersHorizontal, X } from "lucide-react"

export interface FilterNode {
  id: string
  label: string
  count?: number
  filterKey?: string
  value?: string
  children?: FilterNode[]
}

export interface ActiveFilterMap {
  risk: string | null
  shadowOnly: boolean
  dataSource: string | null
  port: string | null
  dnsType: string | null
  domain: string | null
  tech: string | null
  statusCode: string | null
  certWindow: string | null
  tlsVersion: string | null
  certIssuer: string | null
  screenshot: string | null
  shotTheme: string | null
  sortBy: "HostAZ" | "HostZA" | "Risk" | "Time"
}

export const DEFAULT_ACTIVE_FILTERS: ActiveFilterMap = {
  risk: null,
  shadowOnly: false,
  dataSource: null,
  port: null,
  dnsType: null,
  domain: null,
  tech: null,
  statusCode: null,
  certWindow: null,
  tlsVersion: null,
  certIssuer: null,
  screenshot: null,
  shotTheme: null,
  sortBy: "HostAZ",
}

export function UnifiedCascadeFilter({
  tree,
  filters,
  onSelectLeaf,
  onReset,
  chipLabels,
}: {
  tree: FilterNode[]
  filters: ActiveFilterMap
  onSelectLeaf: (filterKey: string, value: string) => void
  onReset: () => void
  chipLabels?: Partial<Record<keyof ActiveFilterMap, string>>
}) {
  const [open, setOpen] = useState(false)
  const [path, setPath] = useState<string[]>([tree[0]?.id ?? ""])
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onOutside)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onOutside)
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  // Build visible cascading columns dynamically to arbitrary depth (Deep -> Deeper -> Deepest)
  const columns: Array<{ level: number; title: string; nodes: FilterNode[]; activeId?: string }> = [
    { level: 0, title: "Category", nodes: tree, activeId: path[0] },
  ]

  let currentNodes = tree
  let depth = 0
  while (depth < 8) {
    const selectedId = path[depth]
    const found = currentNodes.find((n) => n.id === selectedId)
    if (found?.children && found.children.length > 0) {
      columns.push({
        level: depth + 1,
        title: found.label,
        nodes: found.children,
        activeId: path[depth + 1],
      })
      currentNodes = found.children
      depth += 1
    } else {
      break
    }
  }

  const isLeafSelected = (node: FilterNode): boolean => {
    if (!node.filterKey || node.value === undefined) return false
    if (node.filterKey === "shadowOnly") {
      return (node.value === "true") === filters.shadowOnly && node.value === "true"
    }
    if (node.filterKey === "sortBy") {
      return filters.sortBy === node.value
    }
    return filters[node.filterKey as keyof ActiveFilterMap] === node.value
  }

  const hasSelectedDescendant = (node: FilterNode): boolean => {
    if (isLeafSelected(node)) return true
    return node.children?.some(hasSelectedDescendant) ?? false
  }

  // Collect active filter pills (excluding default sort)
  const labelOf = (k: keyof ActiveFilterMap, fallback: string) => chipLabels?.[k] ?? fallback
  const activeChips: Array<{ key: string; label: string; value: string }> = []
  if (filters.risk) activeChips.push({ key: "risk", label: `${labelOf("risk", "Risk")}: ${filters.risk}`, value: filters.risk })
  if (filters.shadowOnly) activeChips.push({ key: "shadowOnly", label: "Shadow IT Only", value: "true" })
  if (filters.dataSource) activeChips.push({ key: "dataSource", label: `${labelOf("dataSource", "Source")}: ${filters.dataSource}`, value: filters.dataSource })
  if (filters.port) activeChips.push({ key: "port", label: `${labelOf("port", "Port")}: ${filters.port}`, value: filters.port })
  if (filters.dnsType) activeChips.push({ key: "dnsType", label: `${labelOf("dnsType", "DNS")}: ${filters.dnsType}`, value: filters.dnsType })
  if (filters.domain) activeChips.push({ key: "domain", label: `${labelOf("domain", "Domain")}: ${filters.domain}`, value: filters.domain })
  if (filters.tech) activeChips.push({ key: "tech", label: `${labelOf("tech", "Tech")}: ${filters.tech}`, value: filters.tech })
  if (filters.statusCode) activeChips.push({ key: "statusCode", label: `${labelOf("statusCode", "HTTP")}: ${filters.statusCode}`, value: filters.statusCode })
  if (filters.certWindow) activeChips.push({ key: "certWindow", label: `${labelOf("certWindow", "SSL")}: ${filters.certWindow}`, value: filters.certWindow })
  if (filters.tlsVersion) activeChips.push({ key: "tlsVersion", label: `${labelOf("tlsVersion", "TLS")}: ${filters.tlsVersion}`, value: filters.tlsVersion })
  if (filters.certIssuer) activeChips.push({ key: "certIssuer", label: `${labelOf("certIssuer", "CA")}: ${filters.certIssuer}`, value: filters.certIssuer })
  if (filters.screenshot) activeChips.push({ key: "screenshot", label: `${labelOf("screenshot", "Screenshot")}: ${filters.screenshot}`, value: filters.screenshot })
  if (filters.shotTheme) activeChips.push({ key: "shotTheme", label: `${labelOf("shotTheme", "UI")}: ${filters.shotTheme}`, value: filters.shotTheme })

  return (
    <div ref={containerRef} className="flex flex-wrap items-center gap-2">
      {/* Unified Single Filter Dropdown Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex h-8 items-center gap-2 rounded-md border px-3 text-[12px] font-medium shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
          open || activeChips.length > 0
            ? "border-primary bg-accent text-accent-foreground"
            : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground"
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
        <span>Filters</span>
        {activeChips.length > 0 && (
          <span className="rounded-full bg-primary px-1.5 py-[0.5px] text-[10.5px] font-semibold text-primary-foreground">
            {activeChips.length}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Active Filter Chips */}
      {activeChips.map((chip) => (
        <span
          key={`${chip.key}-${chip.value}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-transparent px-2 py-[3px] text-[11.5px] font-medium text-foreground"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            aria-label={`Clear ${chip.label}`}
            onClick={() => onSelectLeaf(chip.key, chip.value)}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-[11px] w-[11px]" />
          </button>
        </span>
      ))}

      {activeChips.length > 0 && (
        <button
          type="button"
          onClick={onReset}
          className="text-[11.5px] text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          Reset all
        </button>
      )}

      {/* Multi-Level Deep -> Deeper -> Deepest Scrollable Cascading Dropdown */}
      {open && (
        <div className="absolute top-[calc(100%+8px)] left-0 z-40 max-w-[calc(100vw-48px)] overflow-x-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-2xl">
          <div className="flex w-max divide-x divide-border">
            {columns.map((col) => (
              <div key={`${col.level}-${col.title}`} className="flex w-[192px] shrink-0 flex-col">
                <div className="border-b border-border bg-muted/60 px-3 py-2 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  {col.title}
                </div>

                {/* Independently scrollable pane */}
                <div className="max-h-[268px] space-y-0.5 overflow-y-auto p-1.5">
                  {col.nodes.map((node) => {
                    const hasKids = Boolean(node.children && node.children.length > 0)
                    const isBranchActive = col.activeId === node.id
                    const isSelected = isLeafSelected(node)
                    const hasChildMatch = hasKids && hasSelectedDescendant(node)

                    return (
                      <button
                        key={node.id}
                        type="button"
                        onMouseEnter={() => {
                          if (hasKids) {
                            setPath((prev) => [...prev.slice(0, col.level), node.id])
                          }
                        }}
                        onClick={() => {
                          if (hasKids) {
                            setPath((prev) => [...prev.slice(0, col.level), node.id])
                          } else if (node.filterKey && node.value !== undefined) {
                            onSelectLeaf(node.filterKey, node.value)
                          }
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-[6.5px] text-left text-[12px] transition-colors ${
                          isSelected
                            ? "bg-primary font-medium text-primary-foreground"
                            : isBranchActive
                              ? "bg-accent font-medium text-accent-foreground"
                              : hasChildMatch
                                ? "bg-primary/10 font-medium text-foreground hover:bg-accent"
                                : "text-foreground/85 hover:bg-accent hover:text-accent-foreground"
                        }`}
                      >
                        <span className="truncate">{node.label}</span>

                        <span className="flex shrink-0 items-center gap-1.5">
                          {node.count !== undefined && (
                            <span
                              className={`text-[10.5px] tabular-nums ${
                                isSelected ? "text-primary-foreground/85" : "text-muted-foreground"
                              }`}
                            >
                              {node.count}
                            </span>
                          )}
                          {hasKids && (
                            <ChevronRight
                              className={`h-[13px] w-[13px] ${
                                isSelected ? "text-primary-foreground/85" : "text-muted-foreground"
                              }`}
                            />
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
            <span>Sort: {filters.sortBy} · Hover or click categories to drill deeper</span>
            <button
              type="button"
              onClick={onReset}
              className="font-medium text-primary transition-opacity hover:opacity-80"
            >
              Clear Filters
            </button>
          </div>
        </div>
      )}
    </div>
  )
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

### `src/components/ui/pagination.tsx`
```tsx
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import { cn } from "@/lib/utils"

export interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  perPage?: number
  perPageOptions?: number[]
  onPerPageChange?: (perPage: number) => void
  compact?: boolean
  className?: string
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  perPage,
  perPageOptions,
  onPerPageChange,
  compact = false,
  className,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages)
  const safePage = Math.max(1, Math.min(page, safeTotalPages))
  const hasPerPage =
    perPage !== undefined && Boolean(perPageOptions) && Boolean(onPerPageChange)

  const iconBtnCls =
    "inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"

  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-2 text-[12px] text-muted-foreground",
        !compact && !hasPerPage ? "justify-end" : "justify-between",
        compact
          ? ""
          : "border-t border-border bg-muted/40 px-3.5 py-2",
        className
      )}
    >
      {!compact && hasPerPage && perPageOptions && onPerPageChange && (
        <div className="flex items-center gap-2.5">
          <span>Per page</span>
          <SelectDropdown
            value={String(perPage)}
            onValueChange={(val) => onPerPageChange(Number(val))}
            size="sm"
            side="top"
            ariaLabel="Rows per page"
            contentClassName="min-w-[84px]"
            options={perPageOptions.map((opt) => ({
              value: String(opt),
              label: String(opt),
            }))}
          />
        </div>
      )}

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage === 1}
          aria-label="First page"
          onClick={() => onPageChange(1)}
          className={iconBtnCls}
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage === 1}
          aria-label="Previous page"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className={iconBtnCls}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        {Array.from({ length: safeTotalPages }, (_, i) => i + 1).map((p) => {
          const isActive = p === safePage
          return (
            <button
              key={p}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onPageChange(p)}
              className={cn(
                "inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-2 text-center text-[11.5px] leading-none font-medium tabular-nums transition-colors",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {p}
            </button>
          )
        })}

        <button
          type="button"
          disabled={safePage === safeTotalPages}
          aria-label="Next page"
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          className={iconBtnCls}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage === safeTotalPages}
          aria-label="Last page"
          onClick={() => onPageChange(safeTotalPages)}
          className={iconBtnCls}
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
```

### `src/components/ui/tooltip.tsx`
```tsx
"use client"

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { cn } from "cn"

function TooltipProvider({
  delay = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      {...props}
    />
  )
}

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 6,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-md data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="flex items-center justify-center data-[side=bottom]:-top-[5px] data-[side=bottom]:rotate-180 data-[side=left]:-right-[7px] data-[side=left]:-rotate-90 data-[side=right]:-left-[7px] data-[side=right]:rotate-90 data-[side=top]:-bottom-[5px]">
            <svg
              width="10"
              height="5"
              viewBox="0 0 10 5"
              className="fill-foreground"
              aria-hidden="true"
            >
              <path d="M0 0L5 5L10 0H0Z" />
            </svg>
          </TooltipPrimitive.Arrow>
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
```

### `public/aws-s3.svg`
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="428" height="512" viewBox="0 0 428 512">
  <defs>
    <style>
      .cls-1 {
        fill: #e25444;
      }

      .cls-1, .cls-2, .cls-3 {
        fill-rule: evenodd;
      }

      .cls-2 {
        fill: #7b1d13;
      }

      .cls-3 {
        fill: #58150d;
      }
    </style>
  </defs>
  <path class="cls-1" d="M378,99L295,257l83,158,34-19V118Z"/>
  <path class="cls-2" d="M378,99L212,118,127.5,257,212,396l166,19V99Z"/>
  <path class="cls-3" d="M43,99L16,111V403l27,12L212,257Z"/>
  <path class="cls-1" d="M42.637,98.667l169.587,47.111V372.444L42.637,415.111V98.667Z"/>
  <path class="cls-3" d="M212.313,170.667l-72.008-11.556,72.008-81.778,71.83,81.778Z"/>
  <path class="cls-3" d="M284.143,159.111l-71.919,11.733-71.919-11.733V77.333"/>
  <path class="cls-3" d="M212.313,342.222l-72.008,13.334,72.008,70.222,71.83-70.222Z"/>
  <path class="cls-2" d="M212,16L140,54V159l72.224-20.333Z"/>
  <path class="cls-2" d="M212.224,196.444l-71.919,7.823V309.105l71.919,8.228V196.444Z"/>
  <path class="cls-2" d="M212.224,373.333L140.305,355.3V458.363L212.224,496V373.333Z"/>
  <path class="cls-1" d="M284.143,355.3l-71.919,18.038V496l71.919-37.637V355.3Z"/>
  <path class="cls-1" d="M212.224,196.444l71.919,7.823V309.105l-71.919,8.228V196.444Z"/>
  <path class="cls-1" d="M212,16l72,38V159l-72-20V16Z"/>
</svg>
```

### `src/lib/utils.ts`
```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```
