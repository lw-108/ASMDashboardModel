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
