import { useMemo, useState } from "react"
import { FileSpreadsheet, FileText, Search } from "lucide-react"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import type { Severity } from "@/data/asmData"

type ExposureTabId =
  | "web-secrets"
  | "org-code"
  | "code-mentions"
  | "api-collections"
  | "documents"
  | "breaches"
  | "lookalikes"

type ExposureVerification =
  | "Confirmed"
  | "Waiting for verification"
  | "Needing review"
  | "False positive"

interface ExposureRecord {
  id: string
  tab: ExposureTabId
  finding: string
  asset: string
  severity: Severity
  status: "Open" | "Solved"
  verification: ExposureVerification
  firstSeen: string
}

const EXPOSURE_TABS: Array<{ id: ExposureTabId; label: string }> = [
  { id: "web-secrets", label: "Web secrets" },
  { id: "org-code", label: "Organization code" },
  { id: "code-mentions", label: "Code mentions" },
  { id: "api-collections", label: "API collections" },
  { id: "documents", label: "Documents" },
  { id: "breaches", label: "Breaches" },
  { id: "lookalikes", label: "Lookalikes" },
]

const EXPOSURE_RECORDS: ExposureRecord[] = [
  // Web secrets
  { id: "EXP-01", tab: "web-secrets", finding: "Secret found: gcpKey", asset: "https://app1.acme-fin.com/_next/static/chunks/main.js", severity: "Low", status: "Open", verification: "Confirmed", firstSeen: "15 Dec 2026 06:07 AM" },
  { id: "EXP-02", tab: "web-secrets", finding: "Secret found: awsAccessKeyId", asset: "https://dev-portal.paybridge-eu.io/.env", severity: "Critical", status: "Open", verification: "Confirmed", firstSeen: "14 Dec 2026 11:22 PM" },
  { id: "EXP-03", tab: "web-secrets", finding: "Secret found: stripePublishableKey", asset: "https://checkout.acme-fin.com/assets/bundle.js", severity: "Medium", status: "Open", verification: "Waiting for verification", firstSeen: "14 Dec 2026 09:15 AM" },
  { id: "EXP-04", tab: "web-secrets", finding: "Secret found: slackWebhookUrl", asset: "https://jenkins-legacy.acme-fin.com/config.js", severity: "High", status: "Open", verification: "Needing review", firstSeen: "13 Dec 2026 04:41 PM" },
  { id: "EXP-05", tab: "web-secrets", finding: "Secret found: sentryDsn", asset: "https://www.acme-fin.com/_next/static/app.js", severity: "Info", status: "Solved", verification: "False positive", firstSeen: "12 Dec 2026 02:10 PM" },

  // Organization code
  { id: "EXP-06", tab: "org-code", finding: "Hardcoded database URI", asset: "github.com/acme-fin/payments-core/config/db.yml", severity: "Critical", status: "Open", verification: "Confirmed", firstSeen: "15 Dec 2026 03:18 AM" },
  { id: "EXP-07", tab: "org-code", finding: "Private SSH key committed", asset: "github.com/acme-fin/infra-deploy/keys/id_rsa", severity: "High", status: "Open", verification: "Confirmed", firstSeen: "13 Dec 2026 08:44 PM" },
  { id: "EXP-08", tab: "org-code", finding: "Test JWT signing secret", asset: "github.com/paybridge-eu/auth-svc/.env.example", severity: "Low", status: "Open", verification: "Needing review", firstSeen: "11 Dec 2026 10:05 AM" },

  // Code mentions
  { id: "EXP-09", tab: "code-mentions", finding: "Internal API host referenced", asset: "gist.github.com/dev-ops-99/8412f9b1c2", severity: "Medium", status: "Open", verification: "Confirmed", firstSeen: "14 Dec 2026 07:32 PM" },
  { id: "EXP-10", tab: "code-mentions", finding: "Staging credentials snippet", asset: "pastebin.com/raw/Xk92LmPq", severity: "High", status: "Open", verification: "Waiting for verification", firstSeen: "12 Dec 2026 05:19 AM" },
  { id: "EXP-11", tab: "code-mentions", finding: "Domain mention in public script", asset: "github.com/community-sec/recon-list/targets.txt", severity: "Info", status: "Open", verification: "Needing review", firstSeen: "10 Dec 2026 01:40 PM" },

  // API collections
  { id: "EXP-12", tab: "api-collections", finding: "Public Postman workspace", asset: "postman.com/acme-fin/collections/payments-v2", severity: "High", status: "Open", verification: "Confirmed", firstSeen: "15 Dec 2026 01:55 AM" },
  { id: "EXP-13", tab: "api-collections", finding: "Unauthenticated OpenAPI spec", asset: "https://api-v1.acme-fin.com/swagger.json", severity: "Medium", status: "Open", verification: "Confirmed", firstSeen: "13 Dec 2026 11:12 AM" },
  { id: "EXP-14", tab: "api-collections", finding: "GraphQL introspection enabled", asset: "https://api-v1.acme-fin.com/graphql", severity: "Medium", status: "Open", verification: "Waiting for verification", firstSeen: "12 Dec 2026 06:28 PM" },

  // Documents
  { id: "EXP-15", tab: "documents", finding: "Internal architecture PDF", asset: "https://docs.acme-fin.com/public/network-topology.pdf", severity: "Medium", status: "Open", verification: "Confirmed", firstSeen: "14 Dec 2026 12:04 PM" },
  { id: "EXP-16", tab: "documents", finding: "Indexed spreadsheet export", asset: "s3://acme-fin-backups/q4-vendor-matrix.xlsx", severity: "High", status: "Open", verification: "Needing review", firstSeen: "11 Dec 2026 09:30 AM" },

  // Breaches
  { id: "EXP-17", tab: "breaches", finding: "Corporate credentials in combo leak", asset: "a.mercer@acme-fin.com", severity: "Critical", status: "Open", verification: "Confirmed", firstSeen: "15 Dec 2026 04:12 AM" },
  { id: "EXP-18", tab: "breaches", finding: "Stealer log session cookie", asset: "vpn.eu.acme-fin.com (eu-contractor-04)", severity: "High", status: "Open", verification: "Confirmed", firstSeen: "13 Dec 2026 02:51 PM" },
  { id: "EXP-19", tab: "breaches", finding: "Legacy hashed password dump", asset: "ops@paybridge-eu.io", severity: "Medium", status: "Solved", verification: "Confirmed", firstSeen: "09 Dec 2026 07:15 AM" },

  // Lookalikes
  { id: "EXP-20", tab: "lookalikes", finding: "Typosquat domain with MX", asset: "acme-f1n.com", severity: "High", status: "Open", verification: "Confirmed", firstSeen: "14 Dec 2026 08:20 PM" },
  { id: "EXP-21", tab: "lookalikes", finding: "Phishing login clone", asset: "login-acmefin.support", severity: "Critical", status: "Open", verification: "Confirmed", firstSeen: "12 Dec 2026 11:09 AM" },
  { id: "EXP-22", tab: "lookalikes", finding: "Similar registered domain", asset: "paybridge-eu.net", severity: "Low", status: "Open", verification: "Needing review", firstSeen: "10 Dec 2026 03:45 PM" },
]

function SeverityPill({ severity }: { severity: Severity }) {
  return (
    <span
      data-severity={severity}
      className="inline-flex items-center rounded-full border px-2.5 py-[1.5px] text-[11px] font-medium whitespace-nowrap"
    >
      {severity}
    </span>
  )
}

export function ExposurePanel() {
  const [activeTab, setActiveTab] = useState<ExposureTabId>("web-secrets")
  const [search, setSearch] = useState("")
  const [verificationFilter, setVerificationFilter] = useState<string>("all")
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all")
  const [stateFilter, setStateFilter] = useState<"Open" | "Solved" | "All">("Open")
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "severity">("newest")

  const tabRecords = useMemo(
    () => EXPOSURE_RECORDS.filter((r) => r.tab === activeTab),
    [activeTab]
  )

  const leftOutCounts = useMemo(
    () => ({
      waiting: tabRecords.filter((r) => r.verification === "Waiting for verification").length,
      review: tabRecords.filter((r) => r.verification === "Needing review").length,
      fp: tabRecords.filter((r) => r.verification === "False positive").length,
    }),
    [tabRecords]
  )

  const summaryCards: Array<{ label: string; count: number; sev: Severity | null }> = useMemo(
    () => [
      { label: "All findings", count: tabRecords.length, sev: null },
      { label: "Critical", count: tabRecords.filter((r) => r.severity === "Critical").length, sev: "Critical" },
      { label: "High", count: tabRecords.filter((r) => r.severity === "High").length, sev: "High" },
      { label: "Medium", count: tabRecords.filter((r) => r.severity === "Medium").length, sev: "Medium" },
      { label: "Low", count: tabRecords.filter((r) => r.severity === "Low").length, sev: "Low" },
      { label: "Info", count: tabRecords.filter((r) => r.severity === "Info").length, sev: "Info" },
    ],
    [tabRecords]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sevRank: Record<Severity, number> = { Critical: 0, High: 1, Medium: 2, Low: 3, Info: 4 }
    const list = tabRecords.filter((r) => {
      if (verificationFilter !== "all" && r.verification !== verificationFilter) return false
      if (severityFilter !== "all" && r.severity !== severityFilter) return false
      if (stateFilter === "Open" && r.status !== "Open") return false
      if (stateFilter === "Solved" && r.status !== "Solved") return false
      if (!q) return true
      return (
        r.finding.toLowerCase().includes(q) ||
        r.asset.toLowerCase().includes(q) ||
        r.severity.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortOrder === "severity") return sevRank[a.severity] - sevRank[b.severity]
      if (sortOrder === "oldest") return a.firstSeen.localeCompare(b.firstSeen)
      return b.firstSeen.localeCompare(a.firstSeen)
    })
  }, [tabRecords, search, verificationFilter, severityFilter, stateFilter, sortOrder])

  const handleExport = (format: "csv" | "xlsx") => {
    const headers = ["Finding", "Asset", "Severity", "Status", "Verification", "First Seen"]
    const rows = filtered.map((r) =>
      [r.finding, r.asset, r.severity, r.status, r.verification, r.firstSeen]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    )
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type:
        format === "xlsx"
          ? "application/vnd.ms-excel;charset=utf-8;"
          : "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `exposure-${activeTab}.${format}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const columns: DataTableColumn<ExposureRecord>[] = [
    {
      key: "finding",
      header: "Finding",
      headerClassName: "text-left",
      cellClassName: "text-[12.5px] font-semibold text-foreground whitespace-nowrap",
      render: (r) => r.finding,
    },
    {
      key: "asset",
      header: "Asset",
      headerClassName: "text-left",
      cellClassName: "max-w-[380px]",
      render: (r) => (
        <span
          className="block truncate font-mono text-[12px] text-foreground/85"
          title={r.asset}
        >
          {r.asset}
        </span>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      cellClassName: "text-center",
      render: (r) => <SeverityPill severity={r.severity} />,
    },
    {
      key: "status",
      header: "Status",
      cellClassName: "text-center text-[12.5px] font-medium text-foreground whitespace-nowrap",
      render: (r) => r.status,
    },
    {
      key: "firstSeen",
      header: "First Seen",
      cellClassName: "text-center text-[12px] tabular-nums text-muted-foreground whitespace-nowrap",
      render: (r) => r.firstSeen,
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Tabs Row + Right-Aligned Primary CSV / XLSX Exports */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border pb-0.5">
        <div
          className="flex flex-wrap items-center gap-5 overflow-x-auto"
          role="tablist"
          aria-label="Exposure categories"
        >
          {EXPOSURE_TABS.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.id)
                  setSeverityFilter("all")
                  setVerificationFilter("all")
                }}
                className={`relative pb-2.5 text-[13px] whitespace-nowrap transition-colors ${
                  isActive
                    ? "font-semibold text-foreground"
                    : "font-normal text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-primary" />
                )}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2 pb-1.5">
          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            <FileText className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport("xlsx")}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            XLSX
          </button>
        </div>
      </div>

      {/* Filter Bar using global SelectDropdown */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="relative min-w-[210px] sm:w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exposures..."
            className="h-8 w-full rounded-md border border-border bg-card pr-3 pl-8 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <SelectDropdown
          value={verificationFilter}
          onValueChange={setVerificationFilter}
          ariaLabel="Filter by verification"
          options={[
            { value: "all", label: "All findings" },
            { value: "Confirmed", label: "Confirmed" },
            { value: "Waiting for verification", label: "Waiting for verification" },
            { value: "Needing review", label: "Needing review" },
            { value: "False positive", label: "False positive" },
          ]}
        />

        <SelectDropdown
          value={severityFilter}
          onValueChange={(val) => setSeverityFilter(val as Severity | "all")}
          ariaLabel="Filter by severity"
          options={[
            { value: "all", label: "All severities" },
            { value: "Critical", label: "Critical" },
            { value: "High", label: "High" },
            { value: "Medium", label: "Medium" },
            { value: "Low", label: "Low" },
            { value: "Info", label: "Info" },
          ]}
        />

        <SelectDropdown
          value={stateFilter}
          onValueChange={(val) => setStateFilter(val as "Open" | "Solved" | "All")}
          ariaLabel="Filter by status"
          options={[
            { value: "Open", label: "Open" },
            { value: "Solved", label: "Solved" },
            { value: "All", label: "All statuses" },
          ]}
        />

        <SelectDropdown
          value={sortOrder}
          onValueChange={(val) => setSortOrder(val as "newest" | "oldest" | "severity")}
          ariaLabel="Sort exposures"
          options={[
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
            { value: "severity", label: "Highest severity" },
          ]}
        />
      </div>

      {/* Minimal Thin Outlined Primary Scope Banner */}
      <div className="shrink-0 rounded-md border border-primary/40 bg-transparent px-3.5 py-2 text-[12px] text-foreground">
        Only confirmed findings are scored. Not yet confirmed:{" "}
        <button
          type="button"
          onClick={() => setVerificationFilter("Waiting for verification")}
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          {leftOutCounts.waiting} waiting for verification
        </button>
        ,{" "}
        <button
          type="button"
          onClick={() => setVerificationFilter("Needing review")}
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          {leftOutCounts.review} needing review
        </button>
        ,{" "}
        <button
          type="button"
          onClick={() => setVerificationFilter("False positive")}
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          {leftOutCounts.fp} false positive
        </button>
        .
      </div>

      {/* Live-Computed 6 KPI Summary Cards */}
      <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {summaryCards.map((c) => {
          const isSelected = c.sev === null ? severityFilter === "all" : severityFilter === c.sev
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => setSeverityFilter(c.sev ?? "all")}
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

      {/* Exposure DataTable */}
      <DataTable
        key={`${activeTab}-${search}-${verificationFilter}-${severityFilter}-${stateFilter}-${sortOrder}`}
        data={filtered}
        columns={columns}
        getRowKey={(r) => r.id}
        defaultPerPage={25}
        perPageOptions={[10, 25, 50]}
        emptyMessage="No exposures match the selected filters."
      />
    </div>
  )
}
