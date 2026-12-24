import { useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { SelectDropdown } from "@/components/ui/select-dropdown"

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
                  className={`bg-[#1C2230] px-3 py-2.5 whitespace-nowrap ${
                    colIdx === 0 ? "pl-5 text-left" : "text-center"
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
                      className={`px-3 py-2.5 ${
                        colIdx === 0 ? "text-left" : "text-center"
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

      {/* Pinned Pagination Footer (zero wasted bottom margin) */}
      {showPagination && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-[#1C2230] px-3.5 py-2 text-[12px] text-[#98A0B2]">
          <div className="flex items-center gap-2.5">
            <span>Per page</span>
            <SelectDropdown
              value={String(perPage)}
              onValueChange={(val) => {
                setPerPage(Number(val))
                setPage(1)
              }}
              size="sm"
              side="top"
              ariaLabel="Rows per page"
              contentClassName="min-w-[84px]"
              options={perPageOptions.map((opt) => ({
                value: String(opt),
                label: String(opt),
              }))}
            />
            <span>
              Page {safePage} of {totalPages} · {data.length} total
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage === 1}
              aria-label="First page"
              onClick={() => setPage(1)}
              className="rounded-[4px] border border-white/[0.06] bg-[#212735] p-1 text-[#98A0B2] hover:text-white disabled:opacity-40"
            >
              <ChevronsLeft className="h-[13px] w-[13px]" />
            </button>
            <button
              type="button"
              disabled={safePage === 1}
              aria-label="Previous page"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-[4px] border border-white/[0.06] bg-[#212735] p-1 text-[#98A0B2] hover:text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-[13px] w-[13px]" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`h-[25px] min-w-[25px] rounded-[4px] border px-1.5 text-[11.5px] font-medium ${
                  p === safePage
                    ? "border-[#364EE4] bg-[#364EE4] text-white"
                    : "border-white/[0.06] bg-[#212735] text-[#BCC3D1] hover:text-white"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage === totalPages}
              aria-label="Next page"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-[4px] border border-white/[0.06] bg-[#212735] p-1 text-[#98A0B2] hover:text-white disabled:opacity-40"
            >
              <ChevronRight className="h-[13px] w-[13px]" />
            </button>
            <button
              type="button"
              disabled={safePage === totalPages}
              aria-label="Last page"
              onClick={() => setPage(totalPages)}
              className="rounded-[4px] border border-white/[0.06] bg-[#212735] p-1 text-[#98A0B2] hover:text-white disabled:opacity-40"
            >
              <ChevronsRight className="h-[13px] w-[13px]" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
