# Changes Page

## Dependencies
```bash
npm install lucide-react @base-ui/react clsx tailwind-merge
```

## Files to Copy
- `src/components/ChangesPanel.tsx`
- `src/components/DataTable.tsx`
- `src/components/ui/select-dropdown.tsx`
- `src/components/ui/dropdown-menu.tsx`
- `src/components/ui/pagination.tsx`
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- `ASM_CHANGES` in `src/data/asmData.ts`

## Key Sections
- Search + filter dropdowns (`All changes`, `Anything changed`, `Newest first`)
- Columns: `Asset`, `Type`, `Change`, `What Changed`, `When`
- Click row → detail modal with grouped `Open Services`, `Certificates`, `PTR` DNS record

## Code Paste Area

### `src/components/ChangesPanel.tsx`
```tsx
import { useEffect, useMemo, useState } from "react"
import { Search, X } from "lucide-react"
import {
  ASM_CHANGES,
  ASM_SERVICES,
  type AsmChangeEvent,
} from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { TechIcon } from "@/components/TechIcon"
import { SelectDropdown } from "@/components/ui/select-dropdown"

function formatCertExpiry(daysLeft: number): string {
  const dt = new Date(Date.UTC(2026, 11, 23 + daysLeft, 22, 10))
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

type ChangeKind = "New" | "Changed"
type AssetKind = "Public host" | "Web application"

function deriveChangeRow(row: AsmChangeEvent): {
  assetType: AssetKind
  changeKind: ChangeKind
  whatChanged: string
} {
  const isWeb = /^https?:\/\//i.test(row.asset)
  const assetType: AssetKind = isWeb ? "Web application" : "Public host"

  if (row.changeType === "Added") {
    return { assetType, changeKind: "New", whatChanged: "—" }
  }
  if (row.changeType === "Cert Alert") {
    return { assetType, changeKind: "Changed", whatChanged: "New certificate" }
  }
  if (row.changeType === "Exposure Opened") {
    return { assetType, changeKind: "Changed", whatChanged: "Exposure opened" }
  }
  if (row.changeType === "Decommissioned") {
    return { assetType, changeKind: "Changed", whatChanged: "Decommissioned" }
  }
  const lower = row.detail.toLowerCase()
  if (lower.includes("cert")) return { assetType, changeKind: "Changed", whatChanged: "New certificate" }
  if (lower.includes("port")) return { assetType, changeKind: "Changed", whatChanged: "Port changed" }
  if (lower.includes("dns") || lower.includes("record")) return { assetType, changeKind: "Changed", whatChanged: "DNS record" }
  return { assetType, changeKind: "Changed", whatChanged: "Configuration" }
}

function ChangeKindBadge({ kind }: { kind: ChangeKind }) {
  const cls =
    kind === "New"
      ? "border-blue-500/45 bg-blue-500/12 text-blue-600 dark:text-blue-400"
      : "border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-400"
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}
    >
      {kind}
    </span>
  )
}

export function ChangesPanel() {
  const [search, setSearch] = useState("")
  const [changeFilter, setChangeFilter] = useState<"all" | ChangeKind>("all")
  const [whatChangedFilter, setWhatChangedFilter] = useState<string>("all")
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest")
  const [selectedChange, setSelectedChange] = useState<AsmChangeEvent | null>(null)

  useEffect(() => {
    if (!selectedChange) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedChange(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [selectedChange])

  const enriched = useMemo(
    () => ASM_CHANGES.map((row) => ({ row, ...deriveChangeRow(row) })),
    []
  )

  const whatChangedOptions = useMemo(() => {
    const vals = new Set<string>()
    for (const item of enriched) {
      if (item.whatChanged !== "—") vals.add(item.whatChanged)
    }
    return Array.from(vals)
  }, [enriched])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = enriched.filter((item) => {
      if (changeFilter !== "all" && item.changeKind !== changeFilter) return false
      if (whatChangedFilter !== "all" && item.whatChanged !== whatChangedFilter) return false
      if (!q) return true
      return (
        item.row.asset.toLowerCase().includes(q) ||
        item.assetType.toLowerCase().includes(q) ||
        item.changeKind.toLowerCase().includes(q) ||
        item.whatChanged.toLowerCase().includes(q) ||
        item.row.detail.toLowerCase().includes(q) ||
        item.row.target.toLowerCase().includes(q)
      )
    })
    return sortOrder === "oldest" ? [...list].reverse() : list
  }, [enriched, search, changeFilter, whatChangedFilter, sortOrder])

  type EnrichedChange = (typeof enriched)[number]

  const columns: DataTableColumn<EnrichedChange>[] = [
    {
      key: "asset",
      header: "Asset",
      cellClassName: "font-semibold text-[12.5px] text-foreground whitespace-nowrap",
      render: (item) => item.row.asset,
    },
    {
      key: "type",
      header: "Type",
      cellClassName: "text-[12.5px] text-foreground/85 whitespace-nowrap",
      render: (item) => item.assetType,
    },
    {
      key: "change",
      header: "Change",
      render: (item) => <ChangeKindBadge kind={item.changeKind} />,
    },
    {
      key: "whatChanged",
      header: "What Changed",
      cellClassName: "text-[12.5px] text-foreground/85 whitespace-nowrap",
      render: (item) => (
        <span className={item.whatChanged === "—" ? "text-muted-foreground" : "font-medium"}>
          {item.whatChanged}
        </span>
      ),
    },
    {
      key: "when",
      header: "When",
      cellClassName: "text-[12.5px] tabular-nums text-foreground/90 whitespace-nowrap",
      render: (item) => item.row.timestamp,
    },
  ]

  const matchedServices = useMemo(() => {
    if (!selectedChange) return []
    const exact = ASM_SERVICES.filter(
      (s) =>
        selectedChange.asset.includes(s.host) ||
        selectedChange.asset.includes(s.ip) ||
        selectedChange.detail.includes(s.ip)
    )
    if (exact.length > 0) return exact
    const byDomain = ASM_SERVICES.filter((s) => s.domain === selectedChange.target)
    if (byDomain.length > 0) return byDomain.slice(0, 7)
    return ASM_SERVICES.slice(0, 5)
  }, [selectedChange])

  const matchedService = matchedServices[0] ?? null

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Top Header */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-foreground">
            Changes
          </h1>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Real-time changelog of newly discovered hosts, exposed ports, certificate alerts, and surface drift
          </p>
        </div>
        <span className="rounded-[4px] border border-border bg-card px-3 py-1 text-[11.5px] font-medium text-foreground">
          {filtered.length} changes recorded
        </span>
      </div>

      {/* Filter Bar matching reference screenshot */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="relative w-full max-w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search changes..."
            className="w-full rounded-[6px] border border-border bg-card py-[6.5px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <SelectDropdown
          value={changeFilter}
          onValueChange={(val) => setChangeFilter(val as "all" | ChangeKind)}
          ariaLabel="Filter by change type"
          options={[
            { value: "all", label: "All changes" },
            { value: "New", label: "New" },
            { value: "Changed", label: "Changed" },
          ]}
        />

        <SelectDropdown
          value={whatChangedFilter}
          onValueChange={setWhatChangedFilter}
          ariaLabel="Filter by what changed"
          options={[
            { value: "all", label: "Anything changed" },
            ...whatChangedOptions.map((opt) => ({ value: opt, label: opt })),
          ]}
        />

        <SelectDropdown
          value={sortOrder}
          onValueChange={(val) => setSortOrder(val as "newest" | "oldest")}
          ariaLabel="Sort changes"
          options={[
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
          ]}
        />
      </div>

      {/* Changes Data Table */}
      <DataTable
        key={`${search}-${changeFilter}-${whatChangedFilter}-${sortOrder}`}
        data={filtered}
        columns={columns}
        getRowKey={(item) => item.row.id}
        onRowClick={(item) => setSelectedChange(item.row)}
        defaultPerPage={25}
        perPageOptions={[10, 25, 50]}
      />

      {/* Centered Host / Change Detail Modal (matching reference screenshot) */}
      {selectedChange && (() => {
        const ip = matchedService?.ip ?? "106.51.154.132"
        const assetSubtitle = /^https?:\/\//i.test(selectedChange.asset)
          ? "Web application"
          : "Public host"
        const ptrValue =
          matchedService?.dnsType === "A"
            ? `${ip}.actcorp.in`
            : matchedService?.dnsValue ?? `${ip}.actcorp.in`
        const openServices =
          matchedServices.length > 0
            ? matchedServices.map((s) => ({
                id: s.id,
                port: s.port,
                protocol: s.protocol || "tcp",
                source: s.dataSource ?? "Search data",
                severity: s.riskLevel,
              }))
            : [
                {
                  id: "default-22",
                  port: 22,
                  protocol: "tcp",
                  source: "Search data",
                  severity: "Medium" as const,
                },
                {
                  id: "default-443",
                  port: 443,
                  protocol: "tcp",
                  source: "Search data",
                  severity: "Low" as const,
                },
              ]

        const certList = matchedServices
          .map((s) => s.certificate)
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
          .filter((cert, idx, arr) => arr.findIndex((x) => x.subject === cert.subject) === idx)
          .slice(0, 3)

        const techs = Array.from(
          new Set(matchedServices.flatMap((s) => s.technologies))
        )

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Details for ${selectedChange.asset}`}
            onClick={() => setSelectedChange(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px] animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] w-full max-w-[620px] flex-col overflow-hidden rounded-[12px] border border-border bg-card text-foreground shadow-2xl animate-in zoom-in-95 duration-150"
            >
              {/* Modal Header */}
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border/70 px-6 py-4">
                <div className="min-w-0">
                  <h2 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-foreground">
                    {selectedChange.asset}
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                    {assetSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close change details"
                  onClick={() => setSelectedChange(null)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5 text-[13px]">
                {/* ADDRESSES */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Addresses
                  </div>
                  <div className="mt-1.5 font-semibold tabular-nums text-foreground">
                    {ip}
                  </div>
                </div>

                {/* DETAILS */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Details
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                    {selectedChange.detail || "No details recorded."}
                  </p>
                </div>

                {/* OPEN SERVICES (grouped multi-row container) */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Open Services
                  </div>
                  <div className="mt-2 divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-muted/20">
                    {openServices.map((svc) => (
                      <div
                        key={svc.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2 font-semibold tabular-nums text-foreground">
                          <span>
                            {svc.port}/{svc.protocol}
                          </span>
                          <span className="text-muted-foreground">—</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                            {svc.source}
                          </span>
                          <span
                            data-severity={svc.severity}
                            className="min-w-[58px] rounded-full border px-2.5 py-0.5 text-center text-[11px] font-semibold"
                          >
                            {svc.severity}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* DNS RECORDS */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    DNS Records
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-[12.5px]">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                      PTR
                    </span>
                    <span className="truncate font-semibold text-foreground">
                      {ptrValue}
                    </span>
                  </div>
                </div>

                {/* CERTIFICATES (grouped multi-row container) */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Certificates
                  </div>
                  {certList.length > 0 ? (
                    <div className="mt-2 divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-muted/20">
                      {certList.map((cert) => (
                        <div key={cert.subject} className="p-3.5 text-[12.5px]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">
                              CN={cert.subject}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                cert.daysLeft <= 0
                                  ? "border-red-500/40 bg-red-500/12 text-red-600 dark:text-red-400"
                                  : cert.daysLeft < 30
                                    ? "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-400"
                                    : "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                              }`}
                            >
                              {cert.daysLeft <= 0
                                ? "Expired"
                                : cert.daysLeft < 30
                                  ? "Expiring soon"
                                  : "Valid"}
                            </span>
                          </div>
                          <div className="mt-1.5 text-[12px] text-muted-foreground">
                            Issued by {cert.issuer}, ends {formatCertExpiry(cert.daysLeft)}
                          </div>
                          <div className="mt-1 text-[12px] text-muted-foreground">
                            {cert.subject}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                      No certificates recorded.
                    </p>
                  )}
                </div>

                {/* TECHNOLOGIES */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Technologies
                  </div>
                  {techs.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {techs.map((tech) => (
                        <span
                          key={tech}
                          className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-muted/50 px-2.5 py-1 text-[11.5px] font-medium text-foreground"
                        >
                          <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                          <span>{tech}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                      No technologies recorded.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}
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
