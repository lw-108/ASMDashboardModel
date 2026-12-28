# Targets Page

## Dependencies
```bash
npm install lucide-react @base-ui/react clsx tailwind-merge
```

## Files to Copy
- `src/components/TargetsPanel.tsx`
- `src/components/DataTable.tsx`
- `src/components/ui/select-dropdown.tsx`
- `src/components/ui/dropdown-menu.tsx`
- `src/components/ui/pagination.tsx`
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- Target seed / proposals data inside `TargetsPanel.tsx` / `src/data/asmData.ts`

## Key Sections
- Scope target table (global `DataTable`: col 0 left-aligned, others centered)
- Type / Status / Ownership filters (`SelectDropdown`)
- Add target dialog + approve/reject proposal actions

## Code Paste Area

### `src/components/TargetsPanel.tsx`
```tsx
import { useMemo, useState } from "react"
import { Ban, Check, Pencil, Play, Plus, Search, Trash2, X } from "lucide-react"
import {
  TARGET_INVENTORY_ROWS,
  TARGET_PROPOSALS,
  type TargetInventoryRow,
  type TargetProposal,
} from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { UnifiedCascadeFilter, type ActiveFilterMap, type FilterNode } from "@/components/UnifiedCascadeFilter"
import { SelectDropdown } from "@/components/ui/select-dropdown"

interface TargetsFilterState {
  type: string | null
  status: string | null
  aiAdvice: string | null
}

export function TargetsPanel() {
  const [proposals, setProposals] = useState<TargetProposal[]>(TARGET_PROPOSALS)
  const [selectedProposals, setSelectedProposals] = useState<string[]>([])
  const [inventory, setInventory] = useState<TargetInventoryRow[]>(TARGET_INVENTORY_ROWS)
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [search, setSearch] = useState("")
  const [tFilters, setTFilters] = useState<TargetsFilterState>({
    type: null,
    status: null,
    aiAdvice: null,
  })
  const [showAddModal, setShowAddModal] = useState(false)
  const [newSeedValue, setNewSeedValue] = useState("")
  const [newSeedType, setNewSeedType] = useState<TargetInventoryRow["type"]>("Root domain")

  const toggleProposal = (id: string) =>
    setSelectedProposals((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const handleApproveProposals = () => {
    const approved = proposals.filter((p) => selectedProposals.includes(p.id))
    if (approved.length === 0) return
    const newEntries: TargetInventoryRow[] = approved.map((p) => ({
      id: `TI-${Date.now()}-${p.id}`,
      value: p.value,
      type: p.type,
      status: "In scope",
      ownership: "Attested by Admin User",
      ownershipTime: "Dec 15, 2026 05:45 PM",
      addedBy: "Admin User",
      addedDetail: "Approved from proposal · Dec 15, 2026",
      aiAdvice: p.aiAdvice === "Not reviewed" ? "Verified Match" : p.aiAdvice,
    }))
    setInventory((prev) => [...newEntries, ...prev])
    setProposals((prev) => prev.filter((p) => !selectedProposals.includes(p.id)))
    setSelectedProposals([])
  }

  const handleRejectProposals = () => {
    if (selectedProposals.length === 0) return
    setProposals((prev) => prev.filter((p) => !selectedProposals.includes(p.id)))
    setSelectedProposals([])
  }

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSeedValue.trim()) return
    const created: TargetInventoryRow = {
      id: `TI-${Date.now()}`,
      value: newSeedValue.trim(),
      type: newSeedType,
      status: "In scope",
      ownership: "Attested by Admin User",
      ownershipTime: "Dec 15, 2026 05:50 PM",
      addedBy: "Admin User",
      addedDetail: "Added by hand · Dec 15, 2026",
      aiAdvice: "Verified Match",
    }
    setInventory((prev) => [created, ...prev])
    setNewSeedValue("")
    setShowAddModal(false)
  }

  const filterTree = useMemo<FilterNode[]>(() => {
    const types = Array.from(new Set(inventory.map((i) => i.type)))
    const statuses = ["In scope", "Proposed", "Out of scope"]
    const advices = Array.from(new Set(inventory.map((i) => i.aiAdvice)))
    return [
      {
        id: "t-type",
        label: "Target Type",
        children: [
          {
            id: "t-type-sub",
            label: "Asset Seed Class",
            children: types.map((t) => ({
              id: `tp-${t}`,
              label: t,
              count: inventory.filter((i) => i.type === t).length,
              filterKey: "type",
              value: t,
            })),
          },
        ],
      },
      {
        id: "t-status",
        label: "Scope Status",
        children: [
          {
            id: "t-status-sub",
            label: "Attestation State",
            children: statuses.map((s) => ({
              id: `st-${s}`,
              label: s,
              count: inventory.filter((i) => i.status === s).length,
              filterKey: "status",
              value: s,
            })),
          },
        ],
      },
      {
        id: "t-ai",
        label: "AI Advice",
        children: [
          {
            id: "t-ai-sub",
            label: "Model Verdict",
            children: advices.map((a) => ({
              id: `ai-${a}`,
              label: a,
              count: inventory.filter((i) => i.aiAdvice === a).length,
              filterKey: "aiAdvice",
              value: a,
            })),
          },
        ],
      },
    ]
  }, [inventory])

  const mappedCascadeFilters: ActiveFilterMap = {
    risk: tFilters.status,
    shadowOnly: false,
    dataSource: tFilters.aiAdvice,
    port: null,
    dnsType: null,
    domain: null,
    tech: tFilters.type,
    statusCode: null,
    certWindow: null,
    tlsVersion: null,
    certIssuer: null,
    screenshot: null,
    shotTheme: null,
    sortBy: "HostAZ",
  }

  const handleCascadeSelect = (key: string, val: string) => {
    setTFilters((prev) => {
      if (key === "type" || key === "tech") return { ...prev, type: prev.type === val ? null : val }
      if (key === "status" || key === "risk") return { ...prev, status: prev.status === val ? null : val }
      if (key === "aiAdvice" || key === "dataSource") return { ...prev, aiAdvice: prev.aiAdvice === val ? null : val }
      return prev
    })
  }

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase()
    return inventory.filter((row) => {
      if (tFilters.type && row.type !== tFilters.type) return false
      if (tFilters.status && row.status !== tFilters.status) return false
      if (tFilters.aiAdvice && row.aiAdvice !== tFilters.aiAdvice) return false
      if (!q) return true
      return (
        row.value.toLowerCase().includes(q) ||
        row.type.toLowerCase().includes(q) ||
        row.ownership.toLowerCase().includes(q)
      )
    })
  }, [inventory, search, tFilters])

  const proposalColumns: DataTableColumn<TargetProposal>[] = [
    {
      key: "select",
      header: "",
      headerClassName: "w-[36px]",
      render: (p) => (
        <input
          type="checkbox"
          checked={selectedProposals.includes(p.id)}
          onChange={() => toggleProposal(p.id)}
          className="h-[14px] w-[14px] rounded border-white/20 bg-[#161C2A] accent-[#364EE4]"
        />
      ),
    },
    {
      key: "value",
      header: "Value",
      render: (p) => (
        <div>
          <div className="text-[13px] font-medium text-[#F4F6FA]">{p.value}</div>
          <div className="text-[11px] text-[#838C9E]">{p.foundFrom}</div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      cellClassName: "text-[12.5px] text-[#BCC3D1]",
      render: (p) => p.type,
    },
    {
      key: "confidence",
      header: "Confidence",
      render: (p) => (
        <span className="rounded-full border border-[#543A28] bg-[#2E2219] px-2.5 py-[1.5px] text-[11px] font-medium text-[#E0975C]">
          {p.confidence}%
        </span>
      ),
    },
    {
      key: "why",
      header: "Why",
      cellClassName: "text-[12px] text-[#98A0B2]",
      render: (p) => p.why,
    },
    {
      key: "ai",
      header: "AI Advice",
      cellClassName: "text-[12px] text-[#85A5C8]",
      render: (p) => p.aiAdvice,
    },
  ]

  const inventoryColumns: DataTableColumn<TargetInventoryRow>[] = [
    {
      key: "select",
      header: "",
      headerClassName: "w-[36px]",
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedRows.includes(row.id)}
          onChange={() =>
            setSelectedRows((prev) =>
              prev.includes(row.id) ? prev.filter((x) => x !== row.id) : [...prev, row.id]
            )
          }
          className="h-[14px] w-[14px] rounded border-white/20 bg-[#161C2A] accent-[#364EE4]"
        />
      ),
    },
    {
      key: "value",
      header: "Value",
      cellClassName: "text-[13px] font-medium text-[#F4F6FA]",
      render: (row) => row.value,
    },
    {
      key: "type",
      header: "Type",
      cellClassName: "text-[12.5px] text-[#BCC3D1]",
      render: (row) => row.type,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-[1.5px] text-[11px] font-medium ${
            row.status === "In scope"
              ? "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
              : row.status === "Proposed"
                ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
                : "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: "ownership",
      header: "Ownership",
      render: (row) => (
        <div>
          <div className="text-[12px] text-[#DCE2EE]">{row.ownership}</div>
          {row.ownershipTime && <div className="text-[10.5px] text-[#838C9E]">{row.ownershipTime}</div>}
        </div>
      ),
    },
    {
      key: "added",
      header: "Added",
      render: (row) => (
        <div>
          <div className="text-[12px] text-[#DCE2EE]">{row.addedBy}</div>
          <div className="text-[10.5px] text-[#838C9E]">{row.addedDetail}</div>
        </div>
      ),
    },
    {
      key: "ai",
      header: "AI Advice",
      cellClassName: "text-[12px] text-[#85A5C8]",
      render: (row) => row.aiAdvice,
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      render: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            title={row.status === "In scope" ? "Run discovery scan" : "Approve into scope"}
            onClick={() =>
              setInventory((prev) =>
                prev.map((x) =>
                  x.id === row.id
                    ? { ...x, status: "In scope", ownership: "Attested by Admin User" }
                    : x
                )
              )
            }
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:border-[#85A5C8] hover:text-white"
          >
            {row.status === "In scope" ? <Play className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            title="Exclude from scope"
            onClick={() =>
              setInventory((prev) =>
                prev.map((x) => (x.id === row.id ? { ...x, status: "Out of scope" } : x))
              )
            }
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:border-[#D16B74] hover:text-[#D16B74]"
          >
            <Ban className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Edit ownership"
            onClick={() =>
              setInventory((prev) =>
                prev.map((x) =>
                  x.id === row.id ? { ...x, ownership: "Attested by SecOps Team" } : x
                )
              )
            }
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Remove target"
            onClick={() => setInventory((prev) => prev.filter((x) => x.id !== row.id))}
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:border-[#D16B74] hover:text-[#D16B74]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Header Row */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">Targets</h1>
          <p className="mt-0.5 text-[12.5px] text-[#98A0B2]">
            What the attack surface is mapped from, and what must never be touched.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#364EE4] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#465DF2]"
        >
          <Plus className="h-4 w-4" />
          Add value
        </button>
      </div>

      {showAddModal && (
        <form
          onSubmit={handleAddTarget}
          className="flex flex-wrap items-center gap-2.5 rounded-[6px] border border-[#353D52] bg-[#212735] p-3.5"
        >
          <input
            autoFocus
            value={newSeedValue}
            onChange={(e) => setNewSeedValue(e.target.value)}
            placeholder="Enter domain, IPv4, CIDR, or ASN (e.g. corp-edge.io or 203.0.113.0/24)..."
            className="min-w-[260px] flex-1 rounded-[5px] border border-white/[0.08] bg-[#161C2A] px-3 py-1.5 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
          />
          <SelectDropdown
            value={newSeedType}
            onValueChange={(val) => setNewSeedType(val as TargetInventoryRow["type"])}
            ariaLabel="Seed asset type"
            options={[
              { value: "Root domain", label: "Root domain" },
              { value: "IP address", label: "IP address" },
              { value: "CIDR block", label: "CIDR block" },
              { value: "ASN", label: "ASN" },
              { value: "M&A Subsidiary", label: "M&A Subsidiary" },
            ]}
          />
          <button
            type="submit"
            className="rounded-[5px] bg-[#364EE4] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#465DF2]"
          >
            Save &amp; Attest
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(false)}
            className="rounded p-1.5 text-[#98A0B2] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* Proposals to Review Section */}
      <div className="shrink-0 rounded-[6px] border border-white/[0.05] bg-[#212735] p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-[#F4F6FA]">
              Proposals to review ({proposals.length})
            </h2>
            <p className="text-[12px] text-[#98A0B2]">
              Found during discovery and likely to belong to the organization. Only passive steps look at them until they are approved and attested.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedProposals.length === 0}
              onClick={handleRejectProposals}
              className="rounded-[5px] border border-white/[0.08] bg-[#161C2A] px-3 py-1.5 text-[12px] font-medium text-[#BCC3D1] hover:border-[#D16B74] hover:text-[#D16B74] disabled:opacity-45"
            >
              Reject ({selectedProposals.length})
            </button>
            <button
              type="button"
              disabled={selectedProposals.length === 0}
              onClick={handleApproveProposals}
              className="rounded-[5px] bg-[#364EE4] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#465DF2] disabled:opacity-45"
            >
              Approve and attest ({selectedProposals.length})
            </button>
          </div>
        </div>

        <DataTable
          data={proposals}
          columns={proposalColumns}
          getRowKey={(p) => p.id}
          defaultPerPage={5}
          perPageOptions={[5, 10]}
          scrollHeightClass="max-h-[145px]"
          emptyMessage="All discovered proposals have been reviewed."
        />
      </div>

      {/* Main Targets Search + Unified Cascading Filter */}
      <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] sm:w-[260px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search values..."
            className="w-full rounded-[5px] border border-white/[0.08] bg-[#212735] py-[6px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
          />
        </div>

        <UnifiedCascadeFilter
          tree={filterTree}
          filters={mappedCascadeFilters}
          onSelectLeaf={handleCascadeSelect}
          onReset={() => setTFilters({ type: null, status: null, aiAdvice: null })}
        />
      </div>

      {/* Targets Inventory Global Flex-Fill DataTable */}
      <DataTable
        key={`${search}-${JSON.stringify(tFilters)}`}
        data={filteredInventory}
        columns={inventoryColumns}
        getRowKey={(row) => row.id}
        defaultPerPage={25}
        perPageOptions={[10, 25, 50]}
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
