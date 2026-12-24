import { useEffect, useMemo, useState } from "react"
import { Search, X } from "lucide-react"
import {
  ASM_CHANGES,
  ASM_SERVICES,
  type AsmChangeEvent,
} from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { TechIcon } from "@/components/TechIcon"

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

function ChangeTypeBadge({ type }: { type: AsmChangeEvent["changeType"] }) {
  const cls =
    type === "Added"
      ? "border-blue-500/35 bg-blue-500/12 text-blue-600 dark:text-blue-400"
      : type === "Exposure Opened"
        ? "border-red-500/35 bg-red-500/12 text-red-600 dark:text-red-400"
        : type === "Cert Alert"
          ? "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-400"
          : type === "Decommissioned"
            ? "border-border bg-muted text-muted-foreground"
            : "border-border bg-muted/60 text-foreground"
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-[1px] text-[10.5px] font-medium whitespace-nowrap ${cls}`}>
      {type}
    </span>
  )
}

export function ChangesPanel() {
  const [search, setSearch] = useState("")
  const [selectedChange, setSelectedChange] = useState<AsmChangeEvent | null>(null)

  useEffect(() => {
    if (!selectedChange) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedChange(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [selectedChange])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return ASM_CHANGES
    return ASM_CHANGES.filter(
      (c) =>
        c.asset.toLowerCase().includes(q) ||
        c.detail.toLowerCase().includes(q) ||
        c.changeType.toLowerCase().includes(q) ||
        c.target.toLowerCase().includes(q)
    )
  }, [search])

  const columns: DataTableColumn<AsmChangeEvent>[] = [
    {
      key: "asset",
      header: "Asset",
      render: (row) => (
        <div className="min-w-0">
          <div className="truncate text-[12.5px] font-medium text-foreground">
            {row.asset}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {row.target}
          </div>
        </div>
      ),
    },
    {
      key: "changeType",
      header: "Change",
      render: (row) => <ChangeTypeBadge type={row.changeType} />,
    },
    {
      key: "severity",
      header: "Risk",
      render: (row) => (
        <span
          data-severity={row.severity}
          className="inline-flex items-center rounded-[4px] border px-2 py-[1.5px] text-[10.5px] font-semibold"
        >
          {row.severity}
        </span>
      ),
    },
    {
      key: "detail",
      header: "Details",
      render: (row) => (
        <span className="line-clamp-1 max-w-[360px] text-[12px] text-muted-foreground">
          {row.detail}
        </span>
      ),
    },
    {
      key: "timestamp",
      header: "When",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap",
      render: (row) => (
        <span className="text-[11.5px] tabular-nums text-muted-foreground">
          {row.timestamp}
        </span>
      ),
    },
  ]

  const matchedService = useMemo(() => {
    if (!selectedChange) return null
    return (
      ASM_SERVICES.find(
        (s) =>
          selectedChange.asset.includes(s.host) ||
          selectedChange.asset.includes(s.ip) ||
          selectedChange.detail.includes(s.ip)
      ) ??
      ASM_SERVICES.find((s) => s.domain === selectedChange.target) ??
      ASM_SERVICES[0] ??
      null
    )
  }, [selectedChange])

  const cloudProvider = useMemo(() => {
    const txt = `${selectedChange?.detail ?? ""} ${matchedService?.webServer ?? ""}`.toLowerCase()
    if (txt.includes("azure")) return "azure"
    if (txt.includes("gcp") || txt.includes("google")) return "gcp"
    return "aws"
  }, [selectedChange, matchedService])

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

      {/* Search Bar */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="relative w-full max-w-[280px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search changes..."
            className="w-full rounded-[6px] border border-border bg-card py-[6.5px] pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Changes Data Table */}
      <DataTable
        key={search}
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        onRowClick={(row) => setSelectedChange(row)}
        defaultPerPage={10}
      />

      {/* Centered Host / Change Detail Modal (matching reference screenshot) */}
      {selectedChange && (() => {
        const ip = matchedService?.ip ?? "16.4.138.59"
        const port = matchedService?.port ?? 443
        const protocol = matchedService?.protocol ?? "tcp"
        const ptrValue =
          matchedService?.dnsType === "A"
            ? `ec2-${ip.replace(/\./g, "-")}.ap-south-1.compute.amazonaws.com`
            : matchedService?.dnsValue ?? `ec2-${ip.replace(/\./g, "-")}.ap-south-1.compute.amazonaws.com`
        const cert = matchedService?.certificate
        const techs = matchedService?.technologies ?? []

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
              className="flex max-h-[88vh] w-full max-w-[600px] flex-col overflow-hidden rounded-[12px] border border-border bg-card text-foreground shadow-2xl animate-in zoom-in-95 duration-150"
            >
              {/* Modal Header */}
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border/70 px-6 py-4">
                <div className="min-w-0">
                  <h2 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-foreground">
                    {selectedChange.asset}
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                    Public host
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
                {/* Cloud Badge */}
                <div>
                  <span className="inline-flex items-center rounded-full border border-border bg-muted/70 px-2.5 py-0.5 text-[11.5px] font-medium text-foreground">
                    Cloud: {cloudProvider}
                  </span>
                </div>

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

                {/* OPEN SERVICES */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Open Services
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-border bg-muted/25 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 font-semibold tabular-nums text-foreground">
                      <span>
                        {port}/{protocol}
                      </span>
                      <span className="text-muted-foreground">—</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                        {matchedService?.dataSource ?? "Search data"}
                      </span>
                      <span
                        data-severity={selectedChange.severity}
                        className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                      >
                        {selectedChange.severity}
                      </span>
                    </div>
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

                {/* CERTIFICATES */}
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Certificates
                  </div>
                  {cert ? (
                    <div className="mt-2 rounded-[8px] border border-border bg-muted/25 p-3.5 text-[12.5px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          CN={cert.subject}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            cert.daysLeft <= 0
                              ? "border-red-500/35 bg-red-500/12 text-red-600 dark:text-red-400"
                              : cert.daysLeft < 30
                                ? "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-400"
                                : "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                          }`}
                        >
                          {cert.daysLeft <= 0
                            ? "Expired"
                            : cert.daysLeft < 30
                              ? "Expiring"
                              : "Valid"}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[12px] text-muted-foreground">
                        Issued by {cert.issuer}, ends {formatCertExpiry(cert.daysLeft)}
                      </div>
                      <div className="mt-1 text-[12px] text-foreground">
                        {cert.subject}
                      </div>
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
