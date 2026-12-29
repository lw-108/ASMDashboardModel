# URLs Page

## Dependencies
```bash
npm install lucide-react @base-ui/react clsx tailwind-merge
```

## Files to Copy
- `src/components/UrlsPanel.tsx`
- `src/components/DataTable.tsx`
- `src/components/UnifiedCascadeFilter.tsx`
- `src/components/ui/tooltip.tsx`
- `src/components/ui/pagination.tsx`
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- `DISCOVERED_URLS` in `src/data/asmData.ts`

## Key Sections
- Source tabs (`All`, `Wayback Machine`, `Indexed`, `Crawled`, `In scripts`)
- Cascading filter tree + search
- Truncated `Web Address` & `Parameters` columns with speech-bubble tooltips
- CSV / XLS export

## Code Paste Area

### `src/components/UrlsPanel.tsx`
```tsx
import { useMemo, useState } from "react"
import { Download, Search } from "lucide-react"
import { DISCOVERED_URLS, type DiscoveredUrlRow, type UrlSourceType } from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { UnifiedCascadeFilter, type ActiveFilterMap, type FilterNode } from "@/components/UnifiedCascadeFilter"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

const URL_TABS: Array<{ id: "All" | UrlSourceType; label: string }> = [
  { id: "All", label: "All" },
  { id: "Wayback Machine", label: "Wayback Machine" },
  { id: "Indexed", label: "Indexed" },
  { id: "Crawled", label: "Crawled" },
  { id: "In scripts", label: "In scripts" },
]

function downloadUrlCsv(rows: DiscoveredUrlRow[], ext: "csv" | "xls") {
  const header = ["Web Address", "Found In", "Status Code", "Parameters", "First Seen", "Last Seen", "Exposure"]
  const body = rows.map((u) => [
    u.webAddress,
    u.foundIn,
    u.statusCode,
    u.parameters,
    u.firstSeen,
    u.lastSeen,
    u.riskFlag ?? "",
  ])
  const csv = [header, ...body]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n")
  const blob = new Blob([csv], {
    type: ext === "csv" ? "text/csv;charset=utf-8;" : "application/vnd.ms-excel",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `asm-urls.${ext}`
  a.click()
  URL.revokeObjectURL(url)
}

export function UrlsPanel() {
  const [activeTab, setActiveTab] = useState<"All" | UrlSourceType>("All")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const [paramFilter, setParamFilter] = useState<"With" | "Without" | null>(null)
  const [riskOnly, setRiskOnly] = useState(false)
  const [sortBy, setSortBy] = useState<"Newest" | "Oldest" | "AZ">("Newest")

  const tabCounts = useMemo(
    () => ({
      All: DISCOVERED_URLS.length,
      "Wayback Machine": DISCOVERED_URLS.filter((u) => u.foundIn === "Wayback Machine").length,
      Indexed: DISCOVERED_URLS.filter((u) => u.foundIn === "Indexed").length,
      Crawled: DISCOVERED_URLS.filter((u) => u.foundIn === "Crawled").length,
      "In scripts": DISCOVERED_URLS.filter((u) => u.foundIn === "In scripts").length,
    }),
    []
  )

  const filterTree = useMemo<FilterNode[]>(() => {
    const codes = Array.from(new Set(DISCOVERED_URLS.map((u) => u.statusCode))).sort((a, b) => a - b)
    return [
      {
        id: "u-http",
        label: "HTTP Status",
        children: [
          {
            id: "u-http-sub",
            label: "Response Code",
            children: codes.map((c) => ({
              id: `code-${c}`,
              label: `HTTP ${c}`,
              count: DISCOVERED_URLS.filter((u) => u.statusCode === c).length,
              filterKey: "statusCode",
              value: String(c),
            })),
          },
        ],
      },
      {
        id: "u-params",
        label: "Parameters & Risk",
        children: [
          {
            id: "u-param-sub",
            label: "Query Parameters",
            children: [
              {
                id: "p-with",
                label: "Has Parameters",
                count: DISCOVERED_URLS.filter((u) => u.parameters !== "—").length,
                filterKey: "paramFilter",
                value: "With",
              },
              {
                id: "p-without",
                label: "No Parameters",
                count: DISCOVERED_URLS.filter((u) => u.parameters === "—").length,
                filterKey: "paramFilter",
                value: "Without",
              },
            ],
          },
          {
            id: "u-risk-sub",
            label: "Sensitive Endpoints",
            children: [
              {
                id: "r-only",
                label: "Flagged Exposure Only",
                count: DISCOVERED_URLS.filter((u) => Boolean(u.riskFlag)).length,
                filterKey: "riskOnly",
                value: "true",
              },
            ],
          },
        ],
      },
      {
        id: "u-sort",
        label: "Sort Order",
        children: [
          {
            id: "u-sort-sub",
            label: "Order Endpoints By",
            children: [
              { id: "us-new", label: "Newest first", filterKey: "sortBy", value: "Newest" },
              { id: "us-old", label: "Oldest first", filterKey: "sortBy", value: "Oldest" },
              { id: "us-az", label: "Web Address A to Z", filterKey: "sortBy", value: "AZ" },
            ],
          },
        ],
      },
    ]
  }, [])

  const mappedCascadeFilters: ActiveFilterMap = {
    risk: riskOnly ? "Flagged" : null,
    shadowOnly: false,
    dataSource: paramFilter ? `Params: ${paramFilter}` : null,
    port: null,
    dnsType: null,
    domain: null,
    tech: null,
    statusCode: statusFilter,
    certWindow: null,
    tlsVersion: null,
    certIssuer: null,
    screenshot: null,
    shotTheme: null,
    sortBy: "HostAZ",
  }

  const handleCascadeSelect = (key: string, val: string) => {
    if (key === "statusCode") setStatusFilter((p) => (p === val ? null : val))
    else if (key === "paramFilter" || key === "dataSource")
      setParamFilter((p) => (p === val ? null : (val as "With" | "Without")))
    else if (key === "riskOnly" || key === "risk") setRiskOnly((v) => !v)
    else if (key === "sortBy") setSortBy(val as "Newest" | "Oldest" | "AZ")
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = DISCOVERED_URLS.filter((u) => {
      if (activeTab !== "All" && u.foundIn !== activeTab) return false
      if (statusFilter && String(u.statusCode) !== statusFilter) return false
      if (paramFilter === "With" && u.parameters === "—") return false
      if (paramFilter === "Without" && u.parameters !== "—") return false
      if (riskOnly && !u.riskFlag) return false
      if (!q) return true
      return (
        u.webAddress.toLowerCase().includes(q) ||
        u.parameters.toLowerCase().includes(q) ||
        (u.riskFlag ?? "").toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === "AZ") return a.webAddress.localeCompare(b.webAddress)
      if (sortBy === "Oldest") return a.firstSeen.localeCompare(b.firstSeen)
      return b.lastSeen.localeCompare(a.lastSeen)
    })
  }, [activeTab, search, statusFilter, paramFilter, riskOnly, sortBy])

  const columns: DataTableColumn<DiscoveredUrlRow>[] = [
    {
      key: "webAddress",
      header: "Web Address",
      render: (u) => (
        <div className="flex items-center">
          <Tooltip>
            <TooltipTrigger
              render={
                <span className="max-w-[340px] cursor-default truncate font-mono text-[12px] text-[#DCE2EE] underline-offset-2 hover:underline">
                  {u.webAddress}
                </span>
              }
            />
            <TooltipContent
              side="top"
              align="center"
              className="max-w-[520px] break-all font-mono text-[11.5px]"
            >
              {u.webAddress}
            </TooltipContent>
          </Tooltip>
        </div>
      ),
    },
    {
      key: "foundIn",
      header: "Found In",
      render: (u) => (
        <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#161C2A] px-2.5 py-[1.5px] text-[11px] font-medium text-[#CBD2DF]">
          {u.foundIn}
        </span>
      ),
    },
    {
      key: "statusCode",
      header: "Status Code",
      render: (u) => (
        <span
          className={`inline-flex items-center rounded-full border px-2 py-[1px] text-[11px] font-semibold tabular-nums ${u.statusCode >= 500
              ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
              : u.statusCode >= 400
                ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
                : u.statusCode >= 300
                  ? "border-[#2D3D6B] bg-[#182342] text-[#7D9BFF]"
                  : "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
            }`}
        >
          {u.statusCode}
        </span>
      ),
    },
    {
      key: "parameters",
      header: "Parameters",
      headerClassName: "w-[120px] max-w-[120px]",
      cellClassName: "w-[120px] max-w-[120px] font-mono text-[11.5px] text-[#98A0B2]",
      render: (u) =>
        u.parameters === "—" ? (
          <span>—</span>
        ) : (
          <div className="flex items-center justify-center">
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="max-w-[105px] cursor-default truncate font-mono text-[11.5px] text-[#98A0B2] underline-offset-2 hover:underline">
                    {u.parameters}
                  </span>
                }
              />
              <TooltipContent
                side="top"
                align="center"
                className="max-w-[420px] break-all font-mono text-[11.5px]"
              >
                {u.parameters}
              </TooltipContent>
            </Tooltip>
          </div>
        ),
    },
    {
      key: "firstSeen",
      header: "First Seen",
      cellClassName: "whitespace-nowrap text-[11.5px] text-[#BCC3D1]",
      render: (u) => u.firstSeen,
    },
    {
      key: "lastSeen",
      header: "Last Seen",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap text-[11.5px] text-[#BCC3D1]",
      render: (u) => u.lastSeen,
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Header + Sub-tabs + Export */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-1">
        <div className="flex flex-wrap items-center gap-x-[24px] gap-y-2">
          {URL_TABS.map((t) => {
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative flex items-center gap-2 pb-[9px] text-[13.5px] transition-colors ${active
                    ? "font-medium text-[#F4F6FA]"
                    : "font-normal text-[#9099AC] hover:text-[#D1D7E4]"
                  }`}
              >
                <span>{t.label}</span>
                <span className="rounded-full bg-[#1C2230] px-2 py-[0.5px] text-[11px] tabular-nums text-[#85A5C8]">
                  {tabCounts[t.id]}
                </span>
                {active && (
                  <span className="absolute right-0 bottom-[-1px] left-0 h-[2px] rounded-full bg-[#85A5C8]" />
                )}
              </button>
            )
          })}
        </div>

        <div className="mb-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadUrlCsv(filtered, "csv")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => downloadUrlCsv(filtered, "xls")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            XLSX
          </button>
        </div>
      </div>

      {/* Search + Unified Cascading Filters */}
      <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] sm:w-[270px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search web addresses..."
            className="w-full rounded-[5px] border border-white/[0.08] bg-[#212735] py-[6px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
          />
        </div>

        <UnifiedCascadeFilter
          tree={filterTree}
          filters={mappedCascadeFilters}
          onSelectLeaf={handleCascadeSelect}
          onReset={() => {
            setStatusFilter(null)
            setParamFilter(null)
            setRiskOnly(false)
            setSortBy("Newest")
          }}
        />
      </div>

      {/* Global Flex-Fill DataTable */}
      <TooltipProvider delay={150}>
        <DataTable
          key={`${activeTab}-${search}-${statusFilter}-${paramFilter}-${riskOnly}-${sortBy}`}
          data={filtered}
          columns={columns}
          getRowKey={(u) => u.id}
          defaultPerPage={25}
          perPageOptions={[10, 25, 50]}
        />
      </TooltipProvider>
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

### `src/lib/utils.ts`
```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```
