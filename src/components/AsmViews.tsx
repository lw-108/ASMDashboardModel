import { useEffect, useState } from "react"
import {
  Calendar,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  KeyRound,
  MoreHorizontal,
  Play,
  RefreshCw,
  RotateCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react"
import {
  ASM_CHANGES,
  ASM_ENGINES,
  ASM_FINDINGS,
  ASM_INTEGRATIONS,
  ASM_REPORTS,
  ASM_SECURITY_SCORE,
  ASM_SERVICES,
  ASM_URLS,
  CLOUD_ASN_BREAKDOWN,
  EXPOSURE_BY_SEVERITY,
  TOPOLOGY_GRAPH_NODES,
  type AsmJobRecord,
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
import { SelectDropdown } from "@/components/ui/select-dropdown"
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
const ENGINE_ICON_MAP = {
  eye: Eye,
  search: Search,
  "shield-check": ShieldCheck,
  "refresh-cw": RefreshCw,
  fingerprint: Fingerprint,
  "key-round": KeyRound,
} as const

const CARD_THEME_TOKENS = {
  s: {
    card: "bg-[#212735] border-white/[0.06] hover:border-white/[0.14]",
    chip: "bg-white/[0.03] border-white/[0.08]",
    footer: "border-white/[0.06]",
    runBtn: "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07]",
    modal: "bg-[#212735] border-white/[0.08]",
  },
  g: {
    card: "bg-[#1C2230] border-white/[0.06] hover:border-white/[0.14]",
    chip: "bg-white/[0.03] border-white/[0.08]",
    footer: "border-white/[0.06]",
    runBtn: "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07]",
    modal: "bg-[#1C2230] border-white/[0.08]",
  },
  m: {
    card: "bg-[#161C2A] border-white/[0.06] hover:border-white/[0.14]",
    chip: "bg-white/[0.03] border-white/[0.08]",
    footer: "border-white/[0.06]",
    runBtn: "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07]",
    modal: "bg-[#161C2A] border-white/[0.08]",
  },
} as const

export function AsmEnginesView() {
  const [selectedEngineId, setSelectedEngineId] = useState<string | null>("ENG-STANDARD")
  const [inspectedEngineId, setInspectedEngineId] = useState<string | null>(null)
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null)
  const [themeMode, setThemeMode] = useState<"s" | "g" | "m">("s")
  const isWorkerConnected = false
  const inspectedEngine = ASM_ENGINES.find((e) => e.id === inspectedEngineId) ?? null
  const theme = CARD_THEME_TOKENS[themeMode]

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return
      const target = ev.target as HTMLElement | null
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return
      }
      const key = ev.key.toLowerCase()
      if (key === "s" || key === "g" || key === "m") {
        setThemeMode(key)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const handleRunEngine = (engineName: string) => {
    setQueuedMessage(`Queued run for ${engineName}`)
    setTimeout(() => {
      setQueuedMessage((prev) =>
        prev === `Queued run for ${engineName}` ? null : prev
      )
    }, 3000)
  }

  return (
    <div
      data-card-theme={themeMode}
      className="relative flex h-full min-h-0 flex-col gap-4"
    >
      {/* Header & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Discovery & Scanning Engines
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            The kinds of scan. Run one over the whole scope or only the targets you pick.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2">
          <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-amber-400">
            ! No Worker connected
          </span>
          <div className="text-[11px] leading-tight text-amber-200/80">
            <div className="flex items-center gap-1">
              <span>No Gateway-capable Runner is connected for this project.</span>
              <span
                title="Connect a Runner running the current Worker"
                className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-amber-200/40 text-[9px]"
              >
                ?
              </span>
            </div>
            <div>Connect a Runner running the current Worker.</div>
          </div>
          {isWorkerConnected && (
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] whitespace-nowrap text-slate-300">
              {ASM_ENGINES.length}/{ASM_ENGINES.length} Operational
            </span>
          )}
        </div>
      </div>

      {queuedMessage && (
        <div className="flex items-center justify-between rounded-[6px] border border-[#1C3554] bg-[#132238] px-3 py-2 text-[12px] text-[#60A5FA]">
          <span>{queuedMessage}</span>
          <button
            type="button"
            onClick={() => setQueuedMessage(null)}
            className="text-[#838C9E] hover:text-[#EEF1F7]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ASM_ENGINES.map((e) => {
            const Icon = ENGINE_ICON_MAP[e.icon]
            const isSelected = selectedEngineId === e.id
            return (
              <div
                key={e.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedEngineId(e.id)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault()
                    setSelectedEngineId(e.id)
                  }
                }}
                className={`flex h-full cursor-pointer flex-col rounded-xl border p-4 transition-colors outline-none focus-visible:border-[#3B82F6] ${
                  isSelected
                    ? `${theme.card.split(" ")[0]} border-[#3B82F6] ring-1 ring-[#3B82F6]/30`
                    : theme.card
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3B82F6]/20 bg-[#3B82F6]/10 text-[#3B82F6]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white">
                        {e.name}
                      </h3>
                      <div className="text-[11px] text-slate-400">
                        {e.stepsCount} steps · {e.toolsCount} tool(s)
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                      e.mode === "Passive"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        : "border-blue-500/30 bg-blue-500/10 text-blue-400"
                    }`}
                  >
                    {e.mode}
                  </span>
                </div>

                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-400">
                  {e.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {e.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded-md border px-2 py-0.5 text-[11px] whitespace-nowrap text-slate-300 ${theme.chip}`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-3">
                  {(() => {
                    const pct = Math.max(
                      0,
                      Math.min(100, Math.round((e.readyCount / Math.max(1, e.stepsCount)) * 100))
                    )
                    const isReady = pct === 100
                    const isNotReady = e.readyCount === 0
                    const barColor = isReady
                      ? "bg-emerald-500"
                      : isNotReady
                        ? "bg-red-500"
                        : "bg-amber-500"
                    const stateLabel = isReady
                      ? "Ready"
                      : isNotReady
                        ? "Not ready"
                        : "Partially ready"
                    const stateTextColor = isReady
                      ? "text-emerald-600 dark:text-emerald-400"
                      : isNotReady
                        ? "text-red-600 dark:text-red-400"
                        : "text-amber-700 dark:text-amber-400"
                    return (
                      <div className="mb-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={`font-medium ${stateTextColor}`}>
                            {stateLabel}
                          </span>
                          <span className="tabular-nums whitespace-nowrap text-muted-foreground">
                            {e.readyCount}/{e.stepsCount} ready ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })()}

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation()
                        setInspectedEngineId(e.id)
                      }}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      View steps and tools
                    </button>
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation()
                        handleRunEngine(e.name)
                      }}
                      className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium whitespace-nowrap text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                    >
                      <Play className="h-3 w-3" aria-hidden="true" />
                      Run
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {inspectedEngine && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${inspectedEngine.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          onClick={() => setInspectedEngineId(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-card p-5 text-foreground shadow-2xl"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-semibold text-foreground">
                  {inspectedEngine.name}
                </h3>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {inspectedEngine.stepsCount} steps · {inspectedEngine.toolsCount} tool(s)
                </p>
              </div>
              <button
                type="button"
                aria-label="Close engine details"
                onClick={() => setInspectedEngineId(null)}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
              {inspectedEngine.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {inspectedEngine.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-border bg-muted/60 px-2.5 py-1 text-[11.5px] text-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="mt-4 space-y-2 border-t border-border pt-3 text-[12px]">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mode</span>
                <span className="font-medium text-foreground">{inspectedEngine.mode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Readiness</span>
                <span className="font-medium tabular-nums text-foreground">
                  {inspectedEngine.readyCount}/{inspectedEngine.stepsCount} ready
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* 12. Scans */
type ScanDisplayStatus = "Running" | "Succeeded" | "Failed" | "Cancelled" | "Partly succeeded"

interface WhalviScanRecord {
  id: string
  runName: string
  note?: string
  target: string
  scope: string
  type: "Full" | "Passive recon"
  mode: "Active" | "Passive"
  status: ScanDisplayStatus
  startedAt: string
  initiatedBy: string
  progressSteps: number
  currentStep?: string
  resultsSummary: string
}

const WHALVI_SCANS: WhalviScanRecord[] = [
  {
    id: "RUN-20261211-00",
    runName: "Full scan: whalebium.com 2026-12-11",
    target: "whalebium.com",
    scope: "Domain Scope",
    type: "Full",
    mode: "Active",
    status: "Running",
    startedAt: "Dec 11, 2026 04:15 AM",
    initiatedBy: "Admin User",
    progressSteps: 3,
    currentStep: "Subdomain Discovery",
    resultsSummary: "In progress",
  },
  {
    id: "RUN-20261211-01",
    runName: "Full scan: whalebium.com 2026-12-10",
    target: "whalebium.com",
    scope: "Domain Scope",
    type: "Full",
    mode: "Active",
    status: "Partly succeeded",
    startedAt: "Dec 11, 2026 04:01 AM",
    initiatedBy: "Admin User",
    progressSteps: 4,
    resultsSummary: "Partial results",
  },
  {
    id: "RUN-20261211-02",
    runName: "Full scan: whalvi.com 2026-12-10",
    target: "whalvi.com",
    scope: "Domain Scope",
    type: "Full",
    mode: "Active",
    status: "Partly succeeded",
    startedAt: "Dec 11, 2026 02:56 AM",
    initiatedBy: "Admin User",
    progressSteps: 4,
    resultsSummary: "Partial results",
  },
  {
    id: "RUN-20261211-03",
    runName: "Full scan: whalvi.com 2026-12-10",
    target: "whalvi.com",
    scope: "Domain Scope",
    type: "Full",
    mode: "Active",
    status: "Succeeded",
    startedAt: "Dec 11, 2026 02:34 AM",
    initiatedBy: "Admin User",
    progressSteps: 6,
    resultsSummary: "Completed",
  },
  {
    id: "RUN-20261211-04",
    runName: "Passive recon: whalvi.com 2026-12-10",
    target: "whalvi.com",
    scope: "Domain Scope",
    type: "Passive recon",
    mode: "Passive",
    status: "Succeeded",
    startedAt: "Dec 11, 2026 02:21 AM",
    initiatedBy: "Admin User",
    progressSteps: 6,
    resultsSummary: "Completed",
  },
  {
    id: "RUN-20261211-05",
    runName: "Passive recon: whalvi.com 2026-12-10",
    target: "whalvi.com",
    scope: "Domain Scope",
    type: "Passive recon",
    mode: "Passive",
    status: "Cancelled",
    startedAt: "Dec 11, 2026 02:15 AM",
    initiatedBy: "Admin User",
    progressSteps: 0,
    resultsSummary: "Cancelled",
  },
  {
    id: "RUN-20261211-06",
    runName: "Passive recon: whalvi.com 2026-12-10",
    note: "No stage of this run produced a result",
    target: "whalvi.com",
    scope: "Domain Scope",
    type: "Passive recon",
    mode: "Passive",
    status: "Failed",
    startedAt: "Dec 11, 2026 02:00 AM",
    initiatedBy: "Admin User",
    progressSteps: 0,
    resultsSummary: "No stage produced a result",
  },
]

const SCAN_STATUS_BADGE_CLASSES: Record<ScanDisplayStatus, string> = {
  Running: "border-blue-500/40 bg-blue-500/12 text-blue-700 dark:text-blue-400",
  Succeeded: "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  "Partly succeeded": "border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-400",
  Cancelled: "border-border bg-muted/60 text-muted-foreground",
  Failed: "border-red-500/45 bg-red-500/12 text-red-700 dark:text-red-400",
}

function scanToJobRecord(scan: WhalviScanRecord): AsmJobRecord {
  return {
    jobId: scan.id,
    target: scan.target,
    step: scan.currentStep ?? "Subdomain discovery",
    tool: scan.mode === "Active" ? "subfinder" : "chaos",
    run: scan.id,
    status:
      scan.status === "Succeeded"
        ? "Completed"
        : scan.status === "Failed"
          ? "Failed"
          : scan.status === "Partly succeeded"
            ? "Retrying"
            : scan.status === "Cancelled"
              ? "Queued"
              : "Running",
    started: scan.startedAt,
    duration: scan.status === "Running" ? "In progress" : "12m 44s",
  }
}

export function AsmScansView() {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [modeFilter, setModeFilter] = useState<string>("all")
  const [selectedScan, setSelectedScan] = useState<WhalviScanRecord | null>(null)

  if (selectedScan) {
    return (
      <JobRegistryView
        initialJob={scanToJobRecord(selectedScan)}
        backLabel="Scans"
        onBack={() => setSelectedScan(null)}
      />
    )
  }

  const runTypes = Array.from(new Set(WHALVI_SCANS.map((s) => s.type)))

  const filteredScans = WHALVI_SCANS.filter((s) => {
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      s.id.toLowerCase().includes(q) ||
      s.runName.toLowerCase().includes(q) ||
      s.target.toLowerCase().includes(q) ||
      s.type.toLowerCase().includes(q)
    const matchesStatus = statusFilter === "all" || s.status === statusFilter
    const matchesType = typeFilter === "all" || s.type === typeFilter
    const matchesMode = modeFilter === "all" || s.mode === modeFilter
    return matchesSearch && matchesStatus && matchesType && matchesMode
  })

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-foreground">
            Scans
          </h1>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Runs that map the attack surface from the scope. Open a run to see its workflow map, steps, and logs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            Schedule
          </button>
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            <Play className="h-3 w-3 fill-current" />
            Start run
          </button>
        </div>
      </div>

      {/* Search and Global Shadcn Dropdown Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, target, or profile..."
            className="h-8 w-full rounded-md border border-border bg-card pr-3 pl-8 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <SelectDropdown
          value={statusFilter}
          onValueChange={setStatusFilter}
          ariaLabel="Filter by status"
          options={[
            { value: "all", label: "All statuses" },
            { value: "Running", label: "Running" },
            { value: "Succeeded", label: "Succeeded" },
            { value: "Partly succeeded", label: "Partly succeeded" },
            { value: "Cancelled", label: "Cancelled" },
            { value: "Failed", label: "Failed" },
          ]}
        />

        <SelectDropdown
          value={typeFilter}
          onValueChange={setTypeFilter}
          ariaLabel="Filter by run type"
          options={[
            { value: "all", label: "All run types" },
            ...runTypes.map((t) => ({ value: t, label: t })),
          ]}
        />

        <SelectDropdown
          value={modeFilter}
          onValueChange={setModeFilter}
          ariaLabel="Filter by mode"
          options={[
            { value: "all", label: "All modes" },
            { value: "Active", label: "Active" },
            { value: "Passive", label: "Passive" },
          ]}
        />
      </div>

      {/* Main Content Area: Table */}
      <div className="flex min-h-0 flex-1 flex-col">
        <DataTable
          data={filteredScans}
          getRowKey={(s) => s.id}
          onRowClick={(s) => setSelectedScan(s)}
          defaultPerPage={25}
          perPageOptions={[10, 25, 50]}
          emptyMessage="No scan runs match the current filters."
          columns={[
            {
              key: "run",
              header: "Run & ID",
              headerClassName: "text-left",
              render: (s) => (
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    {s.runName}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {s.id}
                  </span>
                  {s.note && (
                    <span className="text-[11px] text-muted-foreground">{s.note}</span>
                  )}
                </div>
              ),
            },
            {
              key: "targets",
              header: "Targets",
              cellClassName: "text-[12.5px] text-foreground whitespace-nowrap",
              render: (s) => s.target,
            },
            {
              key: "type",
              header: "Type",
              cellClassName: "text-[12.5px] text-foreground whitespace-nowrap",
              render: (s) => s.type,
            },
            {
              key: "mode",
              header: "Mode",
              render: (s) => (
                <span className="inline-flex items-center rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground">
                  {s.mode}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (s) => (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${SCAN_STATUS_BADGE_CLASSES[s.status]}`}
                >
                  {s.status}
                </span>
              ),
            },
            {
              key: "currentStep",
              header: "Current Step",
              cellClassName: "text-[12.5px] text-muted-foreground",
              render: (s) =>
                s.status === "Running" ? (
                  <div className="flex flex-col">
                    <span className="text-[12.5px] font-medium text-foreground">
                      {s.currentStep}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Step 3 · In Progress
                    </span>
                  </div>
                ) : (
                  "—"
                ),
            },
            {
              key: "started",
              header: "Started",
              render: (s) => (
                <div className="flex flex-col">
                  <span className="text-[12px] tabular-nums text-foreground whitespace-nowrap">
                    {s.startedAt}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {s.initiatedBy}
                  </span>
                </div>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              render: (s) => (
                <div
                  className="flex items-center justify-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    title="Download logs"
                    className="rounded-md border border-border bg-card p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <Download className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Open workflow map"
                    onClick={() => setSelectedScan(s)}
                    className="rounded-md border border-border bg-card p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <Eye className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Rerun scan"
                    className="rounded-md border border-border bg-card p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <RotateCw className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="More actions"
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
        />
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
