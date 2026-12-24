import { useState } from "react"
import { Download, FileSpreadsheet, FileText } from "lucide-react"
import {
  ASM_CHANGES,
  ASM_ENGINES,
  ASM_FINDINGS,
  ASM_INTEGRATIONS,
  ASM_REPORTS,
  ASM_SCANS,
  ASM_SECURITY_SCORE,
  ASM_SERVICES,
  ASM_URLS,
  CLOUD_ASN_BREAKDOWN,
  EXPOSURE_BY_SEVERITY,
  TOPOLOGY_GRAPH_NODES,
  type Severity,
} from "@/data/asmData"
import {
  AssetDonutChart,
  DiscoveryVelocityChart,
  PostureTrendChart,
  SecurityScoreGauge,
} from "@/components/Charts"
import { AskAiChat } from "@/components/AskAiChat"
import { AssetsPanel } from "@/components/AssetsPanel"
import { ChangesPanel } from "@/components/ChangesPanel"
import { DataTable } from "@/components/DataTable"
import { ExposurePanel } from "@/components/ExposurePanel"
import { JobRegistryView } from "@/components/JobRegistryView"
import { FindingsPanel } from "@/components/FindingsPanel"
import { PlanPanel } from "@/components/PlanPanel"
import { TargetsPanel } from "@/components/TargetsPanel"
import { TopologyPanel } from "@/components/TopologyPanel"
import { UrlsPanel } from "@/components/UrlsPanel"

function SeverityPill({ severity }: { severity: Severity }) {
  return (
    <span
      data-severity={severity}
      className="inline-flex items-center rounded-[4px] border px-2 py-[2px] text-[11px] font-medium"
    >
      {severity}
    </span>
  )
}

function SectionHeading({
  title,
  subtitle,
  rightBadge,
}: {
  title: string
  subtitle: string
  rightBadge?: string
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">{title}</h1>
        <p className="mt-1 text-[12.5px] text-[#98A0B2]">{subtitle}</p>
      </div>
      {rightBadge && (
        <span className="rounded-[4px] border border-[#1C3554] bg-[#132238] px-3 py-1 text-[11.5px] font-medium text-[#4C92D4]">
          {rightBadge}
        </span>
      )}
    </div>
  )
}

/* 1. ASM Dashboard Overview — Tightly Packed Bento Grid with Parent Scroll */
export function AsmDashboardView({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Non-Scrollable Title Bar */}
      <SectionHeading
        title="Attack Surface Management"
        subtitle="Continuous external footprint discovery, security posture scoring, and threat intelligence correlation"
        rightBadge={`Last Evaluated · ${ASM_SECURITY_SCORE.lastEvaluated}`}
      />

      {/* Scrollable Tightly-Packed Bento Grid Parent */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {/* Top Bento KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            {
              label: "Total Discovered Assets",
              value: String(ASM_SERVICES.length),
              sub: `${ASM_SERVICES.filter((s) => s.shadowIt).length} Shadow IT / Unmanaged`,
              accent: "from-[#1E2D4C] via-[#4458B8] to-[#B56183]",
              nav: "assets",
            },
            {
              label: "Active Findings",
              value: String(ASM_FINDINGS.length),
              sub: `${ASM_FINDINGS.filter((f) => f.severity === "Critical").length} Critical · ${ASM_FINDINGS.filter((f) => f.severity === "High").length} High`,
              accent: "from-[#1E2845] via-[#745AA1] to-[#D16B74]",
              nav: "findings",
            },
            {
              label: "Exposed Risky Ports",
              value: String(new Set(ASM_SERVICES.map((s) => s.port)).size),
              sub: "PostgreSQL, Redis, RDP, SSH",
              accent: "from-[#1E2D4C] via-[#3C52A8] to-[#92588B]",
              nav: "exposure",
            },
            {
              label: "Certs Expiring < 30d",
              value: String(ASM_SERVICES.filter((s) => s.certificate && s.certificate.daysLeft < 30).length),
              sub: `${ASM_SERVICES.filter((s) => s.certificate && s.certificate.daysLeft <= 0).length} Expired`,
              accent: "from-[#1E2D4C] via-[#4E58B8] to-[#B65D7D]",
              nav: "urls",
            },
            {
              label: "Tracked Changes",
              value: String(ASM_CHANGES.length),
              sub: `${ASM_CHANGES.filter((c) => c.changeType === "Added").length} New · ${ASM_CHANGES.filter((c) => c.changeType !== "Added").length} Modified`,
              accent: "from-[#1E2D4C] via-[#374A96] to-[#5B7CFA]",
              nav: "changes",
            },
          ].map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.nav)}
              className="flex min-w-0 flex-col justify-between rounded-[6px] border border-white/[0.04] bg-[#212735] px-3.5 py-3 text-left transition-colors hover:border-white/[0.1] hover:bg-[#252C3B]"
            >
              <div>
                <div className="truncate text-[11.5px] text-[#838C9E]">{kpi.label}</div>
                <div className="mt-1 text-[22px] font-semibold leading-tight tabular-nums text-[#F4F6FA]">
                  {kpi.value}
                </div>
                <div className="mt-1 truncate text-[11px] text-[#98A0B2]">{kpi.sub}</div>
              </div>
              <div className={`mt-2.5 h-[3px] w-full rounded-full bg-gradient-to-r ${kpi.accent}`} />
            </button>
          ))}
        </div>

        {/* Row 2: External Security Score + 90-Day Posture Trend */}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col justify-between rounded-[6px] border border-white/[0.04] bg-[#212735] p-4 xl:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-medium text-[#F4F6FA]">External Security Score</h2>
              <span className="text-[11px] text-[#838C9E]">Peer Avg: {ASM_SECURITY_SCORE.benchmarkPeerAvg}</span>
            </div>

            <div className="mt-1">
              <SecurityScoreGauge
                score={ASM_SECURITY_SCORE.overall}
                grade={ASM_SECURITY_SCORE.grade}
                delta={ASM_SECURITY_SCORE.delta30d}
              />
            </div>

            <div className="mt-3 space-y-2 border-t border-white/[0.05] pt-3">
              {ASM_SECURITY_SCORE.breakdown.map((b) => (
                <div key={b.category}>
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="truncate text-[#BCC3D1]">{b.category}</span>
                    <span className="shrink-0 tabular-nums text-[#EEF1F7]">
                      {b.score}/100{" "}
                      <span className={b.delta < 0 ? "text-[#D16B74]" : "text-[#4C92D4]"}>
                        ({b.delta > 0 ? `+${b.delta}` : b.delta})
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-[#161C2A]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${b.score}%`,
                        background:
                          b.type === "Cybercriminal"
                            ? "linear-gradient(90deg, #1E2D4C 0%, #3C52A8 65%, #B56183 100%)"
                            : "linear-gradient(90deg, #1E2845 0%, #4E58B8 35%, #B65D7D 100%)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-col justify-between rounded-[6px] border border-white/[0.04] bg-[#212735] p-4 xl:col-span-8">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-medium text-[#F4F6FA]">
                  90-Day Security Score &amp; Exposure Trend
                </h2>
                <p className="text-[11.5px] text-[#838C9E]">
                  Weekly external posture index correlated with active findings
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("exposure")}
                className="rounded-[4px] border border-white/[0.08] bg-[#161C2A] px-2.5 py-1 text-[11.5px] text-[#BCC3D1] hover:text-white"
              >
                View Exposures
              </button>
            </div>

            <PostureTrendChart heightClass="h-[164px]" />

            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-white/[0.05] pt-3 sm:grid-cols-4">
              {EXPOSURE_BY_SEVERITY.map((s) => (
                <div key={s.severity} className="rounded-[4px] bg-[#161C2A] px-3 py-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span style={{ color: s.color }} className="font-medium">
                      {s.severity}
                    </span>
                    <span className="text-[#838C9E]">SLA {s.slaCompliance}%</span>
                  </div>
                  <div className="mt-0.5 text-[17px] font-semibold tabular-nums text-[#F4F6FA]">
                    {s.count}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 3: Asset Inventory Breakdown + 8w Velocity + Cloud/ASN */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="min-w-0 rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <h2 className="mb-2.5 text-[14.5px] font-medium text-[#F4F6FA]">Asset Inventory Breakdown</h2>
            <AssetDonutChart />
          </div>

          <div className="min-w-0 rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <h2 className="mb-2.5 text-[14.5px] font-medium text-[#F4F6FA]">8-Week Discovery &amp; Churn Velocity</h2>
            <DiscoveryVelocityChart />
          </div>

          <div className="min-w-0 rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <h2 className="mb-2.5 text-[14.5px] font-medium text-[#F4F6FA]">Cloud &amp; ASN Hosting Distribution</h2>
            <div className="space-y-2.5">
              {CLOUD_ASN_BREAKDOWN.map((c) => (
                <div key={c.provider}>
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="truncate text-[#BCC3D1]">{c.provider}</span>
                    <span className="shrink-0 tabular-nums text-[#EEF1F7]">
                      {c.assets.toLocaleString()} ({c.share}%)
                    </span>
                  </div>
                  <div className="mt-1 h-[4px] w-full rounded-full bg-[#161C2A]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#364EE4] to-[#85A5C8]"
                      style={{ width: `${c.share}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 4: Full Visible Priority Perimeter Findings Table + Surface Drift */}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="relative min-w-0">
            <div className="flex flex-col rounded-[6px] border border-white/[0.04] bg-[#212735] p-4 xl:absolute xl:inset-0">
              <div className="mb-2.5 flex shrink-0 items-center justify-between">
                <h2 className="text-[14.5px] font-medium text-[#F4F6FA]">Priority Perimeter Findings</h2>
                <button
                  type="button"
                  onClick={() => onNavigate("findings")}
                  className="text-[12px] text-[#85A5C8] hover:underline"
                >
                  All {ASM_FINDINGS.length} findings →
                </button>
              </div>

              <DataTable
                data={ASM_FINDINGS}
                getRowKey={(f) => f.id}
                defaultPerPage={6}
                perPageOptions={[6, 10, 25]}
                onRowClick={() => onNavigate("findings")}
                columns={[
                  {
                    key: "cve",
                    header: "CVE / Rule",
                    headerClassName: "px-2.5",
                    cellClassName: "px-2.5",
                    render: (f) => (
                      <>
                        <div className="text-[12px] font-medium text-[#EEF1F7]">{f.cveOrRule}</div>
                        <div className="max-w-[155px] truncate text-[10.5px] text-[#838C9E]" title={f.title}>
                          {f.title}
                        </div>
                      </>
                    ),
                  },
                  {
                    key: "asset",
                    header: "Asset",
                    headerClassName: "px-2.5",
                    cellClassName: "px-2.5",
                    render: (f) => (
                      <div className="max-w-[120px] truncate text-[11.5px] text-[#BCC3D1]" title={f.asset}>
                        {f.asset}
                      </div>
                    ),
                  },
                  {
                    key: "risk",
                    header: "Risk / CVSS",
                    headerClassName: "px-2.5",
                    cellClassName: "px-2.5",
                    render: (f) => (
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <SeverityPill severity={f.severity} />
                        <span className="text-[11px] font-medium tabular-nums text-[#EEF1F7]">
                          {f.cvss.toFixed(1)}
                        </span>
                      </div>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    headerClassName: "px-2.5",
                    cellClassName: "px-2.5 whitespace-nowrap text-[11px] text-[#98A0B2]",
                    render: (f) => f.status,
                  },
                ]}
              />
            </div>
          </div>

          <div className="min-w-0 rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[14.5px] font-medium text-[#F4F6FA]">Recent Surface Drift</h2>
              <button
                type="button"
                onClick={() => onNavigate("changes")}
                className="text-[12px] text-[#85A5C8] hover:underline"
              >
                Change timeline →
              </button>
            </div>
            <div className="space-y-2">
              {ASM_CHANGES.slice(0, 4).map((ch) => (
                <div key={ch.id} className="rounded-[4px] border border-white/[0.04] bg-[#161C2A] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-medium text-[#EEF1F7]">{ch.asset}</span>
                    <SeverityPill severity={ch.severity} />
                  </div>
                  <p className="mt-1 text-[11.5px] text-[#98A0B2]">{ch.detail}</p>
                  <div className="mt-1.5 flex justify-between text-[10.5px] text-[#7B8498]">
                    <span>{ch.changeType}</span>
                    <span>{ch.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* 2. Ask (AI Security Chat) */
export function AsmAskView() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <AskAiChat />
    </div>
  )
}

/* 3. Targets */
export function AsmTargetsView() {
  return <TargetsPanel />
}

/* 4. Assets */
export function AsmAssetsView() {
  return <AssetsPanel />
}

/* 5. URLs */
export function AsmUrlsView() {
  return <UrlsPanel />
}

/* 6. Topology */
export function AsmTopologyView() {
  return <TopologyPanel />
}

/* 7. Findings */
export function AsmFindingsView() {
  return <FindingsPanel />
}

/* 8. Exposure */
export function AsmExposureView() {
  return <ExposurePanel />
}

/* 9. Changes */
export function AsmChangesView() {
  return <ChangesPanel />
}

const DATA_EXPORT_CARDS: Array<{
  id: string
  category: string
  name: string
  description: string
  records: string
  size: string
}> = [
  {
    id: "EXP-FINDINGS",
    category: "Security",
    name: "Findings and exposures",
    description: "Confirmed findings of every status, exposures included.",
    records: `${ASM_FINDINGS.length} rows`,
    size: "1.4 MB",
  },
  {
    id: "EXP-ASSETS",
    category: "Attack Surface",
    name: "Assets",
    description: "Domains, hosts, addresses and web applications.",
    records: `${TOPOLOGY_GRAPH_NODES.length} rows`,
    size: "3.1 MB",
  },
  {
    id: "EXP-SERVICES",
    category: "Attack Surface",
    name: "Services",
    description: "One row per host and port, with its web details and certificate.",
    records: `${ASM_SERVICES.length} rows`,
    size: "820 KB",
  },
  {
    id: "EXP-URLS",
    category: "Attack Surface",
    name: "URLs",
    description: "Web addresses and where each was found.",
    records: `${ASM_URLS.length} rows`,
    size: "2.3 MB",
  },
  {
    id: "EXP-CERTS",
    category: "Cryptography",
    name: "TLS certificates",
    description: "Certificates served now and when they end.",
    records: `${ASM_SERVICES.filter((s) => Boolean(s.certificate)).length} rows`,
    size: "540 KB",
  },
  {
    id: "EXP-DNS",
    category: "Infrastructure",
    name: "DNS records",
    description: "What names and addresses answer in DNS.",
    records: `${new Set(ASM_SERVICES.map((s) => `${s.dnsType}:${s.dnsValue}`)).size} rows`,
    size: "1.1 MB",
  },
  {
    id: "EXP-TECH",
    category: "Stack",
    name: "Technologies",
    description: "Software detected, with how many services run it.",
    records: `${new Set(ASM_SERVICES.flatMap((s) => s.technologies)).size} rows`,
    size: "190 KB",
  },
  {
    id: "EXP-IPS",
    category: "Network",
    name: "IP addresses",
    description: "Addresses and how many services are on each.",
    records: `${new Set(ASM_SERVICES.map((s) => s.ip)).size} rows`,
    size: "680 KB",
  },
]

/* 10. Report & Export */
export function AsmReportsView() {
  const [downloadedKey, setDownloadedKey] = useState<string | null>(null)
  const [pdfPreparing, setPdfPreparing] = useState(false)

  const handleCardExport = (
    id: string,
    title: string,
    category: string,
    meta: string,
    format: "csv" | "xlsx"
  ) => {
    const key = `${id}-${format}`
    setDownloadedKey(key)
    const headers = ["ID", "Dataset", "Category", "Details", "Format"]
    const row = [id, title, category, meta, format.toUpperCase()]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
    const blob = new Blob([[headers.join(","), row].join("\n")], {
      type:
        format === "xlsx"
          ? "application/vnd.ms-excel;charset=utf-8;"
          : "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${format}`
    a.click()
    URL.revokeObjectURL(url)
    window.setTimeout(() => setDownloadedKey((cur) => (cur === key ? null : cur)), 2000)
  }

  const handlePdfDownload = () => {
    setPdfPreparing(true)
    window.print()
    window.setTimeout(() => setPdfPreparing(false), 2000)
  }

  const allCards = [
    ...DATA_EXPORT_CARDS,
    ...ASM_REPORTS.map((r) => ({
      id: r.id,
      category: r.framework,
      name: r.name,
      description: `Scope: ${r.scope}`,
      records: r.generatedAt,
      size: r.size,
    })),
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-foreground">
            Report &amp; Export
          </h1>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Take the attack surface out of the application. Export datasets in CSV or XLSX, or download the full PDF report.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePdfDownload}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
        >
          <FileText className="h-3.5 w-3.5" />
          {pdfPreparing ? "Preparing PDF..." : "Download report (PDF)"}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 pb-2">
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {allCards.map((card) => {
            const csvDone = downloadedKey === `${card.id}-csv`
            const xlsxDone = downloadedKey === `${card.id}-xlsx`
            return (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-[8px] border border-border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-[4px] border border-border bg-muted/60 px-2 py-0.5 text-[10.5px] font-medium text-foreground">
                      {card.category}
                    </span>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {card.records} · {card.size}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-[14px] font-semibold text-foreground">
                    {card.name}
                  </h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                    {card.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleCardExport(card.id, card.name, card.category, card.description, "csv")
                    }
                    className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[11.5px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                  >
                    <Download className="h-3 w-3" />
                    {csvDone ? "CSV ✓" : "CSV"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCardExport(card.id, card.name, card.category, card.description, "xlsx")
                    }
                    className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[11.5px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                  >
                    <FileSpreadsheet className="h-3 w-3" />
                    {xlsxDone ? "XLSX ✓" : "XLSX"}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* 11. Engines */
export function AsmEnginesView() {
  const [engines, setEngines] = useState(ASM_ENGINES)
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Discovery & Scanning Engines"
        subtitle="Distributed agentless probes continuously fingerprinting DNS, ports, web stacks, cloud buckets, and secrets"
        rightBadge={`${engines.filter((e) => e.enabled).length}/${engines.length} Operational`}
      />
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {engines.map((e) => (
          <div key={e.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[14.5px] font-medium text-[#F4F6FA]">{e.name}</h3>
                <div className="text-[11px] text-[#85A5C8]">{e.version} · Uptime {e.uptime}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEngines((prev) =>
                    prev.map((x) => (x.id === e.id ? { ...x, enabled: !x.enabled } : x))
                  )
                }
                className={`rounded-[3px] border px-2.5 py-0.5 text-[11px] font-medium ${
                  e.enabled
                    ? "border-[#1C3554] bg-[#132238] text-[#4C92D4]"
                    : "border-white/[0.08] bg-[#161C2A] text-[#838C9E]"
                }`}
              >
                {e.enabled ? "Enabled" : "Paused"}
              </button>
            </div>
            <p className="mt-2 text-[12px] text-[#98A0B2]">{e.role}</p>
            <div className="mt-3 flex justify-between text-[11.5px] text-[#838C9E]">
              <span>Throughput: <span className="text-[#EEF1F7]">{e.throughput}</span></span>
              <span>Queue Depth: <span className="text-[#EEF1F7]">{e.queueDepth} jobs</span></span>
            </div>
          </div>
        ))}
      </div>
      </div>
    </div>
  )
}

/* 12. Scans */
export function AsmScansView() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Scans"
        subtitle="Live, completed, and scheduled external attack surface discovery and CVE sweep runs"
        rightBadge="2 Active Scans"
      />
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {ASM_SCANS.map((s) => (
          <div key={s.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11.5px] text-[#838C9E]">{s.id} · {s.profile}</span>
                <h3 className="text-[15px] font-medium text-[#F4F6FA]">{s.target}</h3>
              </div>
              <div className="flex items-center gap-4 text-[12px]">
                <span className="text-[#98A0B2]">Assets: <strong className="text-[#EEF1F7]">{s.assetsFound}</strong></span>
                <span className="text-[#98A0B2]">New Findings: <strong className="text-[#D16B74]">{s.newFindings}</strong></span>
                <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[11px] font-medium text-[#4C92D4]">
                  {s.status} ({s.progress}%)
                </span>
              </div>
            </div>
            <div className="mt-3 h-[3px] w-full rounded-full bg-[#161C2A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1E2D4C] via-[#4458B8] to-[#B56183]"
                style={{ width: `${s.progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-[#838C9E]">
              <span>Started: {s.startedAt}</span>
              <span>Duration: {s.duration}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* 13. Job Registry */
export function AsmJobRegistryView() {
  return <JobRegistryView />
}

/* 14. Integrations */
export function AsmIntegrationsView() {
  const [items, setItems] = useState(ASM_INTEGRATIONS)
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Integrations"
        subtitle="Bi-directional connectors pushing ASM findings and threat intel into SIEM, SOAR, and ticketing workflows"
        rightBadge={`${items.filter((i) => i.connected).length} Connected`}
      />
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] text-[#85A5C8]">{item.category}</div>
                <h3 className="mt-0.5 text-[15px] font-medium text-[#F4F6FA]">{item.name}</h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) =>
                    prev.map((x) => (x.id === item.id ? { ...x, connected: !x.connected } : x))
                  )
                }
                className={`rounded-[3px] border px-2 py-0.5 text-[11px] font-medium ${
                  item.connected
                    ? "border-[#1C3554] bg-[#132238] text-[#4C92D4]"
                    : "border-white/[0.08] bg-[#161C2A] text-[#838C9E]"
                }`}
              >
                {item.connected ? "Connected" : "Connect"}
              </button>
            </div>
            <div className="mt-2 truncate text-[12px] text-[#98A0B2]">{item.endpoint}</div>
            <div className="mt-3 flex justify-between border-t border-white/[0.05] pt-2.5 text-[11px] text-[#838C9E]">
              <span>Last Sync: {item.lastSync}</span>
              <span className="text-[#BCC3D1]">{item.eventsSent}</span>
            </div>
          </div>
        ))}
      </div>
      </div>
    </div>
  )
}

/* 15. Plan */
export function AsmPlanView() {
  return <PlanPanel />
}
