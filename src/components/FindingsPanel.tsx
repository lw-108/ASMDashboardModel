import { useMemo, useState } from "react"
import { Download, Search } from "lucide-react"
import {
  ASM_FINDINGS,
  type AsmFinding,
  type FindingStatus,
  type FindingVerification,
  type Severity,
} from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { UnifiedCascadeFilter, type ActiveFilterMap, type FilterNode } from "@/components/UnifiedCascadeFilter"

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

function SeverityPill({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    Critical: "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]",
    High: "border-[#543A28] bg-[#2E2219] text-[#E0975C]",
    Medium: "border-[#544A28] bg-[#2A2619] text-[#E3BA59]",
    Low: "border-[#1C3554] bg-[#132238] text-[#4C92D4]",
    Info: "border-[#2D3548] bg-[#1C2230] text-[#98A0B2]",
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-[1.5px] text-[11px] font-medium ${styles[severity]}`}>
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

  const confirmedOpen = useMemo(
    () => findings.filter((f) => f.verification === "Confirmed" && f.status !== "Solved"),
    [findings]
  )

  const leftOutCounts = useMemo(
    () => ({
      waiting: findings.filter((f) => f.verification === "Waiting for verification" && f.status !== "Solved").length,
      review: findings.filter((f) => f.verification === "Needing review" && f.status !== "Solved").length,
      fp: findings.filter((f) => f.verification === "False positive").length,
    }),
    [findings]
  )

  const summaryCards: Array<{ label: string; count: number; sev: Severity | null }> = [
    { label: "All findings", count: confirmedOpen.length, sev: null },
    { label: "Critical", count: confirmedOpen.filter((f) => f.severity === "Critical").length, sev: "Critical" },
    { label: "High", count: confirmedOpen.filter((f) => f.severity === "High").length, sev: "High" },
    { label: "Medium", count: confirmedOpen.filter((f) => f.severity === "Medium").length, sev: "Medium" },
    { label: "Low", count: confirmedOpen.filter((f) => f.severity === "Low").length, sev: "Low" },
    { label: "Info", count: confirmedOpen.filter((f) => f.severity === "Info").length, sev: "Info" },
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
        <select
          value={f.verification}
          onChange={(e) =>
            setFindings((prev) =>
              prev.map((x) =>
                x.id === f.id ? { ...x, verification: e.target.value as FindingVerification } : x
              )
            )
          }
          className="rounded-[4px] border border-white/[0.08] bg-[#161C2A] px-2 py-1 text-[11.5px] text-[#DCE2EE] focus:outline-none"
        >
          <option value="Confirmed">Confirmed</option>
          <option value="Waiting for verification">Waiting</option>
          <option value="Needing review">Needing review</option>
          <option value="False positive">False positive</option>
        </select>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (f) => (
        <select
          value={f.status}
          onChange={(e) =>
            setFindings((prev) =>
              prev.map((x) =>
                x.id === f.id ? { ...x, status: e.target.value as FindingStatus } : x
              )
            )
          }
          className="rounded-[4px] border border-white/[0.08] bg-[#161C2A] px-2 py-1 text-[11.5px] text-[#DCE2EE] focus:outline-none"
        >
          <option value="Detected">Detected</option>
          <option value="Under review">Under review</option>
          <option value="Solved">Solved</option>
          <option value="False positive">False positive</option>
        </select>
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">Findings</h1>
            <p className="mt-0.5 text-[12px] text-[#98A0B2]">
              Vulnerabilities, misconfigurations, takeover risks, email security and certificate problems on external assets.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadCsv(filtered, "csv")}
              className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] hover:border-[#85A5C8] hover:text-white"
            >
              <Download className="h-[13px] w-[13px]" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => downloadCsv(filtered, "xls")}
              className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] hover:border-[#85A5C8] hover:text-white"
            >
              <Download className="h-[13px] w-[13px]" />
              XLSX
            </button>
          </div>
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
                    ? "border-[#85A5C8] bg-[#283247]"
                    : "border-white/[0.05] bg-[#212735] hover:border-white/[0.1]"
                }`}
              >
                {c.sev ? (
                  <SeverityPill severity={c.sev} />
                ) : (
                  <span className="text-[12px] font-medium text-[#BCC3D1]">{c.label}</span>
                )}
                <div className="mt-1.5 text-[20px] font-semibold tabular-nums text-[#F4F6FA]">
                  {c.count}
                </div>
              </button>
            )
          })}
        </div>

        {/* Search + Unified Cascading Filter */}
        <div className="relative flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] sm:w-[260px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search findings..."
              className="w-full rounded-[5px] border border-white/[0.08] bg-[#212735] py-[6px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
            />
          </div>

          <UnifiedCascadeFilter
            tree={filterTree}
            filters={mappedCascadeFilters}
            onSelectLeaf={handleCascadeSelect}
            onReset={() => setFState(DEFAULT_FINDINGS_FILTERS)}
            chipLabels={{
              dataSource: "Verification",
              statusCode: "State",
              tech: "Category",
              domain: "Target",
              risk: "Severity",
            }}
          />
        </div>

        {/* Verification Scope Banner */}
        <div className="rounded-[6px] border border-[#35394A] bg-[#282B3A] px-3.5 py-2 text-[12px] text-[#C4C9D6]">
          Only confirmed findings are shown and scored. Open and left out:{" "}
          <button
            type="button"
            onClick={() => setFState((p) => ({ ...p, verification: "Waiting for verification" }))}
            className="font-medium text-[#85A5C8] underline-offset-2 hover:underline"
          >
            {leftOutCounts.waiting} waiting for verification
          </button>
          ,{" "}
          <button
            type="button"
            onClick={() => setFState((p) => ({ ...p, verification: "Needing review" }))}
            className="font-medium text-[#85A5C8] underline-offset-2 hover:underline"
          >
            {leftOutCounts.review} needing review
          </button>
          ,{" "}
          <button
            type="button"
            onClick={() => setFState((p) => ({ ...p, verification: "False positive" }))}
            className="font-medium text-[#85A5C8] underline-offset-2 hover:underline"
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
