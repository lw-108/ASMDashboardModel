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
