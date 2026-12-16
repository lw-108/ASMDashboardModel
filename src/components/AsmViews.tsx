import { useState } from "react"
import {
  ASM_ASK_PRESETS,
  ASM_CHANGES,
  ASM_ENGINES,
  ASM_EXPOSURE_VECTORS,
  ASM_FINDINGS,
  ASM_INTEGRATIONS,
  ASM_JOBS,
  ASM_PLAN,
  ASM_REPORTS,
  ASM_SCANS,
  ASM_SECURITY_SCORE,
  CLOUD_ASN_BREAKDOWN,
  EXPOSURE_BY_SEVERITY,
  type Severity,
} from "@/data/asmData"
import {
  AssetDonutChart,
  DiscoveryVelocityChart,
  PostureTrendChart,
  SecurityScoreGauge,
} from "@/components/Charts"
import { AssetsPanel } from "@/components/AssetsPanel"
import { DataTable } from "@/components/DataTable"
import { FindingsPanel } from "@/components/FindingsPanel"
import { ExposureVectorIcon } from "@/components/icons"
import { TargetsPanel } from "@/components/TargetsPanel"
import { TopologyPanel } from "@/components/TopologyPanel"
import { UrlsPanel } from "@/components/UrlsPanel"

function SeverityPill({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    Critical: "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]",
    High: "border-[#543A28] bg-[#2E2219] text-[#E0975C]",
    Medium: "border-[#2D3D6B] bg-[#182342] text-[#7D9BFF]",
    Low: "border-[#1C3554] bg-[#132238] text-[#4C92D4]",
    Info: "border-[#2D3548] bg-[#1C2230] text-[#98A0B2]",
  }
  return (
    <span className={`inline-flex items-center rounded-[3px] border px-2 py-[2px] text-[11px] font-medium ${styles[severity]}`}>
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
            { label: "Total Discovered Assets", value: "4,812", sub: "318 Shadow IT / Unmanaged", accent: "from-[#1E2D4C] via-[#4458B8] to-[#B56183]", nav: "assets" },
            { label: "Active Findings", value: "147", sub: "14 Critical · 38 High", accent: "from-[#1E2845] via-[#745AA1] to-[#D16B74]", nav: "findings" },
            { label: "Exposed Risky Ports", value: "23", sub: "PostgreSQL, Redis, RDP, SSH", accent: "from-[#1E2D4C] via-[#3C52A8] to-[#92588B]", nav: "exposure" },
            { label: "Certs Expiring < 30d", value: "19", sub: "3 Weak TLS 1.1 ciphers", accent: "from-[#1E2D4C] via-[#4E58B8] to-[#B65D7D]", nav: "urls" },
            { label: "Mean Time to Remediate", value: "4.2d", sub: "86% SLA Compliance", accent: "from-[#1E2D4C] via-[#374A96] to-[#5B7CFA]", nav: "changes" },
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

/* 2. Ask (AI ASM & Threat Analyst) */
export function AsmAskView() {
  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0)
  const [query, setQuery] = useState("")
  const [customAnswer, setCustomAnswer] = useState<string | null>(null)

  const active = ASM_ASK_PRESETS[selectedPromptIdx]

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    setCustomAnswer(
      `Analyzed 4,812 discovered assets, 147 active findings, and 15 tracked threat actors for "${query.trim()}": Highest priority exposure remains vpn.eu.acme-fin.com (CVE-2024-3400, CVSS 10.0) and staging-db-02.paybridge-eu.io (exposed PostgreSQL 5432). Immediate mitigation cuts critical external exposure by 43%.`
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Ask Acme AI"
        subtitle="Natural-language interrogation across your external attack surface inventory, CVEs, and threat intelligence"
        rightBadge="Context: 4,812 Assets · 147 Findings · 15 Actors"
      />

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">

      <form onSubmit={handleAsk} className="flex gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about exposed ports, shadow IT, CVEs exploited by tracked APTs, or score changes..."
          className="flex-1 rounded-[6px] border border-[#35394A] bg-[#212735] px-4 py-3 text-[13.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-[6px] bg-[#364EE4] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#445DF2]"
        >
          Analyze
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {ASM_ASK_PRESETS.map((p, idx) => (
          <button
            key={p.prompt}
            type="button"
            onClick={() => {
              setSelectedPromptIdx(idx)
              setCustomAnswer(null)
            }}
            className={`rounded-[4px] border px-3 py-1.5 text-[12px] transition-colors ${
              selectedPromptIdx === idx && !customAnswer
                ? "border-[#5B7CFA] bg-[#1C2847] text-[#F2F5FA]"
                : "border-white/[0.06] bg-[#212735] text-[#98A0B2] hover:text-white"
            }`}
          >
            {p.prompt}
          </button>
        ))}
      </div>

      <div className="rounded-[6px] border border-white/[0.05] bg-[#212735] p-5">
        <div className="text-[11px] tracking-wider text-[#85A5C8] uppercase">Intelligence Synthesis</div>
        <h3 className="mt-1.5 text-[15.5px] font-medium text-[#F4F6FA]">
          {customAnswer ? query : active.prompt}
        </h3>
        <p className="mt-3 text-[13.5px] leading-[1.6] text-[#C4C9D6]">
          {customAnswer ?? active.answer}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.05] pt-3">
          <span className="text-[11.5px] text-[#838C9E]">Referenced Assets:</span>
          {active.referencedAssets.map((a) => (
            <span
              key={a}
              className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[11.5px] text-[#4C92D4]"
            >
              {a}
            </span>
          ))}
        </div>
      </div>
      </div>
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
export function AsmExposureView({ onNavigate }: { onNavigate?: (navId: string) => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Exposure Posture Matrix"
        subtitle="Attack-vector grouping across CVEs, open databases, cloud storage, web headers, and TLS hygiene"
        rightBadge="5 Primary Vectors · 147 Findings"
      />
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ASM_EXPOSURE_VECTORS.map((v) => {
            const isIncreasing = v.weeklyDelta.startsWith("+")
            return (
              <div
                key={v.id}
                className="flex flex-col justify-between rounded-[6px] border border-white/[0.05] bg-[#212735] p-5 transition-colors hover:border-[#3D62F5]/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[6px] border border-white/[0.06] bg-[#161C2A]">
                        <ExposureVectorIcon vector={v.iconKey} className="h-[23px] w-[23px]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-medium tracking-[0.04em] text-[#85A5C8] uppercase">
                          {v.categoryTag}
                        </div>
                        <h3 className="mt-0.5 text-[15px] leading-snug font-medium text-[#F4F6FA]">
                          {v.name}
                        </h3>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-[20px] leading-none font-semibold tabular-nums text-[#EEF1F7]">
                        {v.totalFindings}
                      </div>
                      <div
                        className={`mt-1 text-[10.5px] font-medium ${
                          isIncreasing ? "text-[#D16B74]" : "text-[#4C92D4]"
                        }`}
                      >
                        {v.weeklyDelta}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-[12px] leading-[1.45] text-[#98A0B2]">{v.summary}</p>

                  <div className="mt-3 rounded-[4px] border border-white/[0.04] bg-[#161C2A] px-3 py-2">
                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#7B8498]">
                      <span className="uppercase tracking-[0.04em]">Top Signal</span>
                      <span>{v.slaCompliance}</span>
                    </div>
                    <div className="mt-1 truncate font-mono text-[11.5px] text-[#D8DFEC]">
                      {v.topSignal}
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-0.5 text-[#D16B74]">
                      {v.critical} Critical
                    </span>
                    <span className="rounded-[3px] border border-[#543A28] bg-[#2E2219] px-2 py-0.5 text-[#E0975C]">
                      {v.high} High
                    </span>
                    <span className="rounded-[3px] border border-[#2D3D6B] bg-[#182342] px-2 py-0.5 text-[#7D9BFF]">
                      {v.medium} Med
                    </span>
                    <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[#4C92D4]">
                      {v.affectedAssets} Assets
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-[11.5px] text-[#838C9E]">
                    <span>Remediation Progress</span>
                    <span className="font-medium tabular-nums text-[#EEF1F7]">{v.remediationRate}%</span>
                  </div>
                  <div className="mt-2 h-[3px] w-full rounded-full bg-[#161C2A]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1E2D4C] via-[#4458B8] to-[#B56183]"
                      style={{ width: `${v.remediationRate}%` }}
                    />
                  </div>

                  {onNavigate && (
                    <div className="mt-3 flex justify-end border-t border-white/[0.04] pt-2.5">
                      <button
                        type="button"
                        onClick={() => onNavigate("findings")}
                        className="text-[11.5px] font-medium text-[#85A5C8] transition-colors hover:text-white"
                      >
                        Inspect vector findings →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* 9. Changes */
export function AsmChangesView() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Surface Changes & Drift Log"
        subtitle="Real-time changelog of newly spun-up assets, newly opened ports, certificate expirations, and decommissions"
        rightBadge="Last 7 Days · 93 Added / 44 Removed"
      />
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {ASM_CHANGES.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div>
              <div className="flex items-center gap-2.5">
                <SeverityPill severity={c.severity} />
                <span className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[11px] font-medium text-[#85A5C8]">
                  {c.changeType}
                </span>
                <span className="text-[14px] font-medium text-[#F4F6FA]">{c.asset}</span>
              </div>
              <p className="mt-1.5 text-[12.5px] text-[#BCC3D1]">{c.detail}</p>
            </div>
            <div className="text-right text-[11.5px] text-[#838C9E]">
              <div>Target: {c.target}</div>
              <div className="mt-0.5">{c.timestamp}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* 10. Report & Export */
export function AsmReportsView() {
  const [downloadedId, setDownloadedId] = useState<string | null>(null)
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Report & Export"
        subtitle="Executive attack surface briefs, compliance framework audits, and raw inventory exports"
        rightBadge="Automated Weekly Digest Active"
      />
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {ASM_REPORTS.map((r) => (
          <div key={r.id} className="flex flex-col justify-between rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[11px] font-medium text-[#4C92D4]">
                  {r.framework}
                </span>
                <span className="text-[11px] text-[#838C9E]">{r.generatedAt} · {r.size}</span>
              </div>
              <h3 className="mt-2.5 text-[14.5px] font-medium text-[#F4F6FA]">{r.name}</h3>
              <p className="mt-1 text-[12px] text-[#98A0B2]">Scope: {r.scope}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3">
              <span className="text-[11.5px] text-[#838C9E]">Format: {r.format}</span>
              <button
                type="button"
                onClick={() => setDownloadedId(r.id)}
                className="rounded-[4px] bg-[#364EE4] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#465DF2]"
              >
                {downloadedId === r.id ? "Export Ready ✓" : `Download ${r.format}`}
              </button>
            </div>
          </div>
        ))}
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
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Job Registry"
        subtitle="Distributed worker task execution logs, shard distribution, and retry telemetry"
        rightBadge="Worker Pool: EU-West & US-East"
      />
      <DataTable
        data={ASM_JOBS}
        getRowKey={(j) => j.jobId}
        columns={[
          {
            key: "id",
            header: "Job ID",
            cellClassName: "font-mono text-[12px] text-[#85A5C8]",
            render: (j) => j.jobId,
          },
          {
            key: "engine",
            header: "Engine",
            cellClassName: "text-[12.5px] text-[#F4F6FA]",
            render: (j) => j.engine,
          },
          {
            key: "shard",
            header: "Target Shard",
            cellClassName: "text-[12.5px] text-[#BCC3D1]",
            render: (j) => j.targetShard,
          },
          {
            key: "worker",
            header: "Worker Node",
            cellClassName: "text-[12.5px] text-[#98A0B2]",
            render: (j) => j.worker,
          },
          {
            key: "latency",
            header: "Latency",
            cellClassName: "text-[12.5px] tabular-nums text-[#EEF1F7]",
            render: (j) => j.latency,
          },
          {
            key: "state",
            header: "State",
            render: (j) => (
              <span
                className={`rounded-[3px] px-2 py-0.5 text-[11px] font-medium ${
                  j.state === "Retrying"
                    ? "bg-[#2D1D26] text-[#D16B74]"
                    : "bg-[#132238] text-[#4C92D4]"
                }`}
              >
                {j.state}
              </span>
            ),
          },
        ]}
      />
    </div>
  )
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
  const assetPct = Math.round((ASM_PLAN.assetsUsed / ASM_PLAN.assetsLimit) * 100)
  const targetPct = Math.round((ASM_PLAN.targetsUsed / ASM_PLAN.targetsLimit) * 100)
  const apiPct = Math.round((ASM_PLAN.apiCallsUsed / ASM_PLAN.apiCallsLimit) * 100)

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <SectionHeading
        title="Subscription & Plan"
        subtitle="Organization licensing, asset discovery quotas, API rate limits, and active intelligence entitlements"
        rightBadge={ASM_PLAN.contractId}
      />

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
      <div className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-[#85A5C8]">Active License Tier</div>
            <h2 className="text-[19px] font-medium text-[#F4F6FA]">{ASM_PLAN.tier}</h2>
          </div>
          <div className="text-right text-[12px] text-[#98A0B2]">
            <div>Renewal: <span className="text-[#EEF1F7]">{ASM_PLAN.renewalDate}</span></div>
            <div>Telemetry Retention: <span className="text-[#EEF1F7]">{ASM_PLAN.retentionDays} days</span></div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { label: "Monitored External Assets", used: ASM_PLAN.assetsUsed.toLocaleString(), max: ASM_PLAN.assetsLimit.toLocaleString(), pct: assetPct },
            { label: "Seed Targets", used: ASM_PLAN.targetsUsed, max: ASM_PLAN.targetsLimit, pct: targetPct },
            { label: "Monthly API Requests", used: ASM_PLAN.apiCallsUsed.toLocaleString(), max: ASM_PLAN.apiCallsLimit.toLocaleString(), pct: apiPct },
          ].map((q) => (
            <div key={q.label} className="rounded-[4px] bg-[#161C2A] p-3.5">
              <div className="text-[11.5px] text-[#838C9E]">{q.label}</div>
              <div className="mt-1 text-[16px] font-semibold tabular-nums text-[#F4F6FA]">
                {q.used} <span className="text-[12px] font-normal text-[#838C9E]">/ {q.max}</span>
              </div>
              <div className="mt-2.5 h-[3px] w-full rounded-full bg-[#212735]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#364EE4] to-[#B56183]"
                  style={{ width: `${q.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {ASM_PLAN.modules.map((m) => (
            <div key={m.name} className="flex items-center justify-between rounded-[4px] border border-white/[0.04] bg-[#161C2A] px-3.5 py-2.5 text-[12.5px]">
              <span className="text-[#BCC3D1]">{m.name}</span>
              <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[11px] font-medium text-[#4C92D4]">
                Active
              </span>
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  )
}
