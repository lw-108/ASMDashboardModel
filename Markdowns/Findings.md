# Findings Page

## Dependencies
```bash
npm install lucide-react @base-ui/react clsx tailwind-merge
```

## Files to Copy
- `src/components/FindingsPanel.tsx`
- `src/components/DataTable.tsx`
- `src/components/UnifiedCascadeFilter.tsx`
- `src/components/ui/select-dropdown.tsx`
- `src/components/ui/dropdown-menu.tsx`
- `src/components/ui/pagination.tsx`
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- `ASM_FINDINGS` in `src/data/asmData.ts`

## Key Sections
- Multi-depth cascading filter (`UnifiedCascadeFilter`) + true Clear Filters
- Right-aligned primary CSV & XLSX export buttons
- Minimal outlined scope banner
- Dynamic KPI cards computed from live dataset
- Scrollable findings `DataTable`

## Code Paste Area

### `src/components/FindingsPanel.tsx`
```tsx
import { useMemo, useState } from "react"
import { FileSpreadsheet, FileText, Search } from "lucide-react"
import {
  ASM_FINDINGS,
  type AsmFinding,
  type FindingStatus,
  type FindingVerification,
  type Severity,
} from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { UnifiedCascadeFilter, type ActiveFilterMap, type FilterNode } from "@/components/UnifiedCascadeFilter"
import { SelectDropdown } from "@/components/ui/select-dropdown"

interface FindingsFilterState {
  verification: FindingVerification | "All" | null
  target: string | null
  category: string | null
  severity: Severity | null
  openState: "Open" | "Solved" | "All" | null
  sortBy: "Newest" | "CVSS" | "Severity"
}

const DEFAULT_FINDINGS_FILTERS: FindingsFilterState = {
  verification: "Confirmed",
  target: null,
  category: null,
  severity: null,
  openState: "Open",
  sortBy: "Newest",
}

const CLEARED_FINDINGS_FILTERS: FindingsFilterState = {
  verification: null,
  target: null,
  category: null,
  severity: null,
  openState: null,
  sortBy: "Newest",
}

function SeverityPill({ severity }: { severity: Severity }) {
  return (
    <span
      data-severity={severity}
      className="inline-flex items-center rounded-full border px-2.5 py-[1.5px] text-[11px] font-medium"
    >
      {severity}
    </span>
  )
}

function downloadCsv(rows: AsmFinding[], ext: "csv" | "xls") {
  const header = ["ID", "Rule/CVE", "Title", "Severity", "CVSS", "Category", "Verification", "Target", "Asset", "Status", "Discovered"]
  const body = rows.map((f) => [
    f.id,
    f.cveOrRule,
    f.title,
    f.severity,
    f.cvss,
    f.category,
    f.verification,
    f.target,
    f.asset,
    f.status,
    f.discovered,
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
  a.download = `asm-findings.${ext}`
  a.click()
  URL.revokeObjectURL(url)
}

export function FindingsPanel() {
  const [findings, setFindings] = useState<AsmFinding[]>(ASM_FINDINGS)
  const [search, setSearch] = useState("")
  const [fState, setFState] = useState<FindingsFilterState>(DEFAULT_FINDINGS_FILTERS)

  // const confirmedOpen = useMemo(
  //   () => findings.filter((f) => f.verification === "Confirmed" && f.status !== "Solved"),
  //   [findings]
  // )

  const leftOutCounts = useMemo(
    () => ({
      waiting: findings.filter((f) => f.verification === "Waiting for verification" && f.status !== "Solved").length,
      review: findings.filter((f) => f.verification === "Needing review" && f.status !== "Solved").length,
      fp: findings.filter((f) => f.verification === "False positive").length,
    }),
    [findings]
  )

  const summaryCards: Array<{ label: string; count: number; sev: Severity | null }> = [
    { label: "All findings", count: findings.length, sev: null },
    { label: "Critical", count: findings.filter((f) => f.severity === "Critical").length, sev: "Critical" },
    { label: "High", count: findings.filter((f) => f.severity === "High").length, sev: "High" },
    { label: "Medium", count: findings.filter((f) => f.severity === "Medium").length, sev: "Medium" },
    { label: "Low", count: findings.filter((f) => f.severity === "Low").length, sev: "Low" },
    { label: "Info", count: findings.filter((f) => f.severity === "Info").length, sev: "Info" },
  ]

  const filterTree = useMemo<FilterNode[]>(() => {
    const targets = Array.from(new Set(findings.map((f) => f.target)))
    const cats = ["Vulnerability", "Misconfiguration", "Takeover Risk", "Email Security", "Certificate"] as const
    const sevs: Severity[] = ["Critical", "High", "Medium", "Low", "Info"]
    const verifs: Array<FindingVerification | "All"> = [
      "Confirmed",
      "Waiting for verification",
      "Needing review",
      "False positive",
      "All",
    ]
    return [
      {
        id: "f-verif",
        label: "Verification",
        children: [
          {
            id: "f-verif-sub",
            label: "Triage State",
            children: verifs.map((v) => ({
              id: `ver-${v}`,
              label: v,
              count: v === "All" ? findings.length : findings.filter((f) => f.verification === v).length,
              filterKey: "verification",
              value: v,
            })),
          },
        ],
      },
      {
        id: "f-sev",
        label: "Severity & State",
        children: [
          {
            id: "f-sev-sub",
            label: "Severity Level",
            children: sevs.map((s) => ({
              id: `sev-${s}`,
              label: s,
              count: findings.filter((f) => f.severity === s).length,
              filterKey: "severity",
              value: s,
            })),
          },
          {
            id: "f-open-sub",
            label: "Remediation State",
            children: (["Open", "Solved", "All"] as const).map((st) => ({
              id: `st-${st}`,
              label: st,
              count:
                st === "All"
                  ? findings.length
                  : st === "Solved"
                    ? findings.filter((f) => f.status === "Solved").length
                    : findings.filter((f) => f.status !== "Solved").length,
              filterKey: "openState",
              value: st,
            })),
          },
        ],
      },
      {
        id: "f-cat",
        label: "Category & Target",
        children: [
          {
            id: "f-cat-sub",
            label: "Finding Category",
            children: cats.map((c) => ({
              id: `cat-${c}`,
              label: c,
              count: findings.filter((f) => f.category === c).length,
              filterKey: "category",
              value: c,
            })),
          },
          {
            id: "f-tgt-sub",
            label: "Seed Target",
            children: targets.map((t) => ({
              id: `tgt-${t}`,
              label: t,
              count: findings.filter((f) => f.target === t).length,
              filterKey: "target",
              value: t,
            })),
          },
        ],
      },
      {
        id: "f-sort",
        label: "Sort Order",
        children: [
          {
            id: "f-sort-sub",
            label: "Order Findings By",
            children: [
              { id: "s-new", label: "Newest first", filterKey: "sortBy", value: "Newest" },
              { id: "s-cvss", label: "Highest CVSS", filterKey: "sortBy", value: "CVSS" },
              { id: "s-sev", label: "Highest Severity", filterKey: "sortBy", value: "Severity" },
            ],
          },
        ],
      },
    ]
  }, [findings])

  // Bridge local filter state into UnifiedCascadeFilter's ActiveFilterMap display
  const mappedCascadeFilters: ActiveFilterMap = {
    risk: fState.severity,
    shadowOnly: false,
    dataSource: fState.verification && fState.verification !== "All" ? fState.verification : null,
    port: null,
    dnsType: null,
    domain: fState.target,
    tech: fState.category,
    statusCode: fState.openState && fState.openState !== "All" ? fState.openState : null,
    certWindow: null,
    tlsVersion: null,
    certIssuer: null,
    screenshot: null,
    shotTheme: null,
    sortBy: "HostAZ",
  }

  const handleCascadeSelect = (key: string, val: string) => {
    setFState((prev) => {
      if (key === "verification" || key === "dataSource") {
        return { ...prev, verification: prev.verification === val ? "All" : (val as FindingVerification | "All") }
      }
      if (key === "severity" || key === "risk") {
        return { ...prev, severity: prev.severity === val ? null : (val as Severity) }
      }
      if (key === "category" || key === "tech") {
        return { ...prev, category: prev.category === val ? null : val }
      }
      if (key === "target" || key === "domain") {
        return { ...prev, target: prev.target === val ? null : val }
      }
      if (key === "openState" || key === "statusCode") {
        return { ...prev, openState: prev.openState === val ? "All" : (val as "Open" | "Solved" | "All") }
      }
      if (key === "sortBy") {
        return { ...prev, sortBy: val as FindingsFilterState["sortBy"] }
      }
      return prev
    })
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sevRank: Record<Severity, number> = { Critical: 0, High: 1, Medium: 2, Low: 3, Info: 4 }

    const list = findings.filter((f) => {
      if (fState.verification && fState.verification !== "All" && f.verification !== fState.verification) return false
      if (fState.severity && f.severity !== fState.severity) return false
      if (fState.category && f.category !== fState.category) return false
      if (fState.target && f.target !== fState.target) return false
      if (fState.openState === "Open" && f.status === "Solved") return false
      if (fState.openState === "Solved" && f.status !== "Solved") return false
      if (!q) return true
      return (
        f.cveOrRule.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.asset.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (fState.sortBy === "CVSS") return b.cvss - a.cvss
      if (fState.sortBy === "Severity") return sevRank[a.severity] - sevRank[b.severity]
      return b.discovered.localeCompare(a.discovered)
    })
  }, [findings, search, fState])

  const columns: DataTableColumn<AsmFinding>[] = [
    {
      key: "finding",
      header: "Finding",
      render: (f) => (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-[#F4F6FA]">{f.cveOrRule}</span>
            <span className="rounded-[3px] border border-white/[0.08] bg-[#161C2A] px-1.5 py-[0.5px] text-[10.5px] text-[#85A5C8]">
              {f.category}
            </span>
            <span className="text-[10.5px] text-[#7B8498]">MITRE {f.mitre}</span>
          </div>
          <div className="mt-0.5 text-[12px] text-[#BCC3D1]">{f.title}</div>
          {f.actorContext && (
            <div className="mt-0.5 text-[11px] text-[#D16B74]">TI Alert: {f.actorContext}</div>
          )}
        </div>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (f) => (
        <div className="space-y-1">
          <SeverityPill severity={f.severity} />
          <div className="text-[10.5px] tabular-nums text-[#838C9E]">
            CVSS {f.cvss.toFixed(1)} · EPSS {f.epss}%
          </div>
        </div>
      ),
    },
    {
      key: "asset",
      header: "Target / Asset",
      render: (f) => (
        <div>
          <div className="text-[12.5px] font-medium text-[#85A5C8]">{f.asset}</div>
          <div className="text-[11px] text-[#838C9E]">Target: {f.target}</div>
        </div>
      ),
    },
    {
      key: "verification",
      header: "Verification",
      render: (f) => (
        <SelectDropdown
          value={f.verification}
          size="sm"
          ariaLabel="Verification status"
          onValueChange={(val) =>
            setFindings((prev) =>
              prev.map((x) =>
                x.id === f.id ? { ...x, verification: val as FindingVerification } : x
              )
            )
          }
          options={[
            { value: "Confirmed", label: "Confirmed" },
            { value: "Waiting for verification", label: "Waiting" },
            { value: "Needing review", label: "Needing review" },
            { value: "False positive", label: "False positive" },
          ]}
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (f) => (
        <SelectDropdown
          value={f.status}
          size="sm"
          ariaLabel="Finding status"
          onValueChange={(val) =>
            setFindings((prev) =>
              prev.map((x) =>
                x.id === f.id ? { ...x, status: val as FindingStatus } : x
              )
            )
          }
          options={[
            { value: "Detected", label: "Detected" },
            { value: "Under review", label: "Under review" },
            { value: "Solved", label: "Solved" },
            { value: "False positive", label: "False positive" },
          ]}
        />
      ),
    },
    {
      key: "discovered",
      header: "Discovered",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap text-[11.5px] text-[#98A0B2]",
      render: (f) => f.discovered,
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Top Bar & Severity Cards */}
      <div className="shrink-0 space-y-2.5">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">Findings</h1>
          <p className="mt-0.5 text-[12px] text-[#98A0B2]">
            Vulnerabilities, misconfigurations, takeover risks, email security and certificate problems on external assets.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {summaryCards.map((c) => {
            const isSelected = fState.severity === c.sev
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => setFState((prev) => ({ ...prev, severity: c.sev }))}
                className={`rounded-[6px] border px-3 py-2.5 text-left transition-colors ${
                  isSelected
                    ? "border-primary bg-accent ring-1 ring-primary/25"
                    : "border-border bg-card hover:bg-muted/60"
                }`}
              >
                {c.sev ? (
                  <SeverityPill severity={c.sev} />
                ) : (
                  <span className="text-[12px] font-medium text-muted-foreground">{c.label}</span>
                )}
                <div className="mt-1.5 text-[20px] font-semibold tabular-nums text-foreground">
                  {c.count}
                </div>
              </button>
            )
          })}
        </div>

        {/* Search + Unified Cascading Filter + Right-Aligned Primary Exports */}
        <div className="relative flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] sm:w-[260px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search findings..."
              className="w-full rounded-[5px] border border-border bg-card py-[6px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <UnifiedCascadeFilter
            tree={filterTree}
            filters={mappedCascadeFilters}
            onSelectLeaf={handleCascadeSelect}
            onReset={() => setFState(CLEARED_FINDINGS_FILTERS)}
            chipLabels={{
              dataSource: "Verification",
              statusCode: "State",
              tech: "Category",
              domain: "Target",
              risk: "Severity",
            }}
          />

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadCsv(filtered, "csv")}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <FileText className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => downloadCsv(filtered, "xls")}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              XLSX
            </button>
          </div>
        </div>

        {/* Verification Scope Banner (minimal thin primary outline, theme-adaptable) */}
        <div className="rounded-md border border-primary/40 bg-white/10 px-3.5 py-2 text-[12px] text-foreground">
          Only confirmed findings are shown and scored. Open and left out:{" "}
          <button
            type="button"
            onClick={() => setFState((p) => ({ ...p, verification: "Waiting for verification" }))}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {leftOutCounts.waiting} waiting for verification
          </button>
          ,{" "}
          <button
            type="button"
            onClick={() => setFState((p) => ({ ...p, verification: "Needing review" }))}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {leftOutCounts.review} needing review
          </button>
          ,{" "}
          <button
            type="button"
            onClick={() => setFState((p) => ({ ...p, verification: "False positive" }))}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {leftOutCounts.fp} false positive
          </button>
          .
        </div>
      </div>

      {/* Global Flex-Fill DataTable (zero wasted bottom space) */}
      <DataTable
        key={`${search}-${JSON.stringify(fState)}`}
        data={filtered}
        columns={columns}
        getRowKey={(f) => f.id}
        emptyMessage="No findings match the selected verification or severity filters."
      />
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

### `src/lib/utils.ts`
```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```
