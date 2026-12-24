import { useState } from "react"
import {
  ANALYST_REPORTS,
  ATTACK_EVENTS,
  COMPROMISED_LEAKS,
  DARKWEB_MENTIONS,
  LAST_THREATS_FEED,
  MALWARE_FAMILIES,
  SERVICE_DESK_TICKETS,
  SUSPICIOUS_IPS,
  THREAT_COLUMNS,
  THREAT_TEMPLATES,
} from "@/data/threatLandscape"
import { CybercriminalIcon, FlagIcon, NationStateIcon } from "@/components/icons"
import { ThreatPivotGraphView } from "@/components/ThreatPivotGraph"
import { DataTable } from "@/components/DataTable"
import { DesignStudio } from "@/components/DesignStudio"

function HeaderBlock({ title, subtitle, badge }: { title: string; subtitle: string; badge?: string }) {
  return (
    <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">{title}</h1>
        <p className="mt-1 text-[12.5px] text-[#98A0B2]">{subtitle}</p>
      </div>
      {badge && (
        <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-3 py-1 text-[11.5px] font-medium text-[#4C92D4]">
          {badge}
        </span>
      )}
    </div>
  )
}

/* Threats -> Actors Directory Tab */
export function ActorsDirectoryTab() {
  const [filter, setFilter] = useState<"All" | "Cybercriminal" | "Nation-State">("All")
  const [search, setSearch] = useState("")

  const allActors = THREAT_COLUMNS.flatMap((col) =>
    col.actors.map((a) => ({ ...a, group: col.title }))
  )

  const filtered = allActors.filter((a) => {
    if (filter !== "All" && a.type !== filter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      a.name.toLowerCase().includes(q) ||
      a.aliases?.some((al) => al.toLowerCase().includes(q)) ||
      a.malware?.some((m) => m.toLowerCase().includes(q))
    )
  })

  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search actors, aliases, or malware families..."
          className="w-full max-w-sm rounded-[6px] border border-[#35394A] bg-[#212735] px-3.5 py-2 text-[13px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
        />
        <div className="flex gap-2">
          {(["All", "Cybercriminal", "Nation-State"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`rounded-[4px] border px-3 py-1.5 text-[12px] ${
                filter === t
                  ? "border-[#85A5C8] bg-[#283247] text-white"
                  : "border-white/[0.06] bg-[#212735] text-[#98A0B2]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((a) => (
          <div key={a.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] text-[#838C9E]">{a.group} · Added {a.addedDate}</div>
                <h3 className="mt-1 text-[16px] font-medium text-[#F4F6FA]">{a.name}</h3>
                {a.aliases && (
                  <div className="text-[11px] text-[#85A5C8]">AKA: {a.aliases.join(", ")}</div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {a.type === "Cybercriminal" ? (
                  <CybercriminalIcon className="h-[17px] w-[17px]" />
                ) : (
                  <NationStateIcon className="h-[17px] w-[17px]" />
                )}
                {a.country && <FlagIcon country={a.country} />}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {a.ttps?.map((t) => (
                <span key={t} className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[10.5px] text-[#85A5C8]">
                  {t}
                </span>
              ))}
              {a.malware?.map((m) => (
                <span key={m} className="rounded-[3px] bg-[#282B3A] px-2 py-0.5 text-[10.5px] text-[#BCC3D1]">
                  {m}
                </span>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between text-[12px] text-[#838C9E]">
              <span>Attacks: <strong className="text-[#EEF1F7]">{a.attacks}</strong></span>
              <span>IoCs: <strong className="text-[#EEF1F7]">{a.ioc}</strong></span>
              <span>Inactivity: <strong className="text-[#EEF1F7]">{a.inactivityDays}d</strong></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* Threats -> Last Threats Tab */
export function LastThreatsTab() {
  return (
    <div className="mt-5 space-y-3.5">
      {LAST_THREATS_FEED.map((item) => (
        <div key={item.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className={`rounded-[3px] border px-2 py-[1.5px] text-[11px] font-medium ${
                  item.severity === "Critical"
                    ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
                    : item.severity === "High"
                    ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
                    : "border-[#1C3554] bg-[#132238] text-[#4C92D4]"
                }`}
              >
                {item.severity}
              </span>
              <span className="text-[11.5px] text-[#838C9E]">{item.id} · {item.timestamp}</span>
            </div>
            <span className="text-[11.5px] text-[#85A5C8]">Campaign: {item.campaign}</span>
          </div>

          <h3 className="mt-2 text-[15.5px] font-medium text-[#F4F6FA]">{item.title}</h3>
          <p className="mt-1 text-[12.5px] text-[#98A0B2]">{item.summary}</p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] pt-2.5">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[11px] text-[#EEF1F7]">
                Actor: {item.actor}
              </span>
              {item.ttps.map((ttp) => (
                <span key={ttp} className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[11px] text-[#85A5C8]">
                  {ttp}
                </span>
              ))}
            </div>
            <span className="text-[11.5px] font-medium text-[#BCC3D1]">{item.iocs} IoCs correlated</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* Threats -> Darkweb Tab */
export function DarkwebTab() {
  return (
    <DataTable
      data={DARKWEB_MENTIONS}
      getRowKey={(d) => d.id}
      columns={[
          {
            key: "id",
            header: "ID / Date",
            render: (d) => (
              <>
                <div className="text-[12.5px] font-medium text-[#EEF1F7]">{d.id}</div>
                <div className="text-[11px] text-[#838C9E]">{d.date}</div>
              </>
            ),
          },
          {
            key: "forum",
            header: "Forum / Channel",
            render: (d) => (
              <>
                <div className="text-[12.5px] text-[#F4F6FA]">{d.forum}</div>
                <div className="text-[11px] text-[#85A5C8]">@{d.handle}</div>
              </>
            ),
          },
          {
            key: "category",
            header: "Category",
            render: (d) => (
              <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-0.5 text-[11px] text-[#D16B74]">
                {d.category}
              </span>
            ),
          },
          {
            key: "title",
            header: "Listing Title",
            cellClassName: "max-w-md text-[12.5px] text-[#BCC3D1]",
            render: (d) => d.title,
          },
          {
            key: "price",
            header: "Price",
            cellClassName: "text-[12.5px] font-medium text-[#EEF1F7]",
            render: (d) => d.price,
          },
          {
            key: "confidence",
            header: "Confidence",
            cellClassName: "text-[12.5px] tabular-nums text-[#4C92D4]",
            render: (d) => `${d.confidence}%`,
          },
          {
            key: "status",
            header: "Status",
            cellClassName: "text-[12.5px] text-[#98A0B2]",
            render: (d) => d.status,
          },
        ]}
      />
  )
}

/* Threats -> Analyst Reports Tab */
export function AnalystReportsTab() {
  return (
    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
      {ANALYST_REPORTS.map((r) => (
        <div key={r.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 font-medium text-[#4C92D4]">
              {r.category}
            </span>
            <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-0.5 font-medium text-[#D16B74]">
              {r.tlp}
            </span>
          </div>
          <h3 className="mt-2.5 text-[15.5px] font-medium text-[#F4F6FA]">{r.title}</h3>
          <p className="mt-1.5 text-[12px] leading-[1.45] text-[#98A0B2]">{r.summary}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {r.actors.map((a) => (
              <span key={a} className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[11px] text-[#BCC3D1]">
                {a}
              </span>
            ))}
          </div>
          <div className="mt-3.5 flex items-center justify-between border-t border-white/[0.05] pt-2.5 text-[11.5px] text-[#838C9E]">
            <span>{r.id} · {r.date}</span>
            <span className="text-[#85A5C8]">{r.pages} pages · PDF</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* Threats -> Threat landscape -> Templates Sub-Tab */
export function ThreatTemplatesSubTab() {
  const [applied, setApplied] = useState<string[]>([])
  return (
    <div className="mt-[18px] grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {THREAT_TEMPLATES.map((tpl) => {
        const isApplied = applied.includes(tpl.id)
        return (
          <div key={tpl.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[16px] font-medium text-[#F4F6FA]">{tpl.industry}</h3>
                <div className="mt-0.5 text-[11px] text-[#838C9E]">Updated {tpl.updatedAt} · {tpl.actorCount} Actors</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setApplied((prev) =>
                    prev.includes(tpl.id) ? prev.filter((id) => id !== tpl.id) : [...prev, tpl.id]
                  )
                }
                className={`rounded-[4px] px-2.5 py-1 text-[11.5px] font-medium ${
                  isApplied
                    ? "border border-[#1C3554] bg-[#132238] text-[#4C92D4]"
                    : "bg-[#364EE4] text-white hover:bg-[#465DF2]"
                }`}
              >
                {isApplied ? "Applied ✓" : "Apply Template"}
              </button>
            </div>
            <p className="mt-2 text-[12px] leading-[1.45] text-[#98A0B2]">{tpl.description}</p>
            <div className="mt-3 flex gap-2">
              <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-[2px] text-[11px] font-medium text-[#D16B74]">
                {tpl.cybercriminal} Cybercriminal
              </span>
              <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-[2px] text-[11px] font-medium text-[#4C92D4]">
                {tpl.nationState} Nation-State
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.05] pt-2.5">
              {tpl.actors.map((act) => (
                <span key={act} className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[11px] text-[#BCC3D1]">
                  {act}
                </span>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* Sidebar -> Compromised & Leaks */
export function CompromisedLeaksView() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <HeaderBlock
        title="Compromised & Leaks"
        subtitle="Infostealer session cookies, leaked corporate credentials, exposed API tokens, and breach dumps"
        badge="2 Critical Active Exposures"
      />
      <DataTable
        data={COMPROMISED_LEAKS}
        getRowKey={(l) => l.id}
        columns={[
          {
            key: "detected",
            header: "Detected",
            render: (l) => (
              <>
                <div className="text-[12.5px] font-medium text-[#EEF1F7]">{l.id}</div>
                <div className="text-[11px] text-[#838C9E]">{l.detectedAt}</div>
              </>
            ),
          },
          {
            key: "type",
            header: "Type",
            render: (l) => (
              <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-0.5 text-[11px] text-[#D16B74]">
                {l.type}
              </span>
            ),
          },
          {
            key: "identity",
            header: "Compromised Identity",
            cellClassName: "font-mono text-[12px] text-[#F4F6FA]",
            render: (l) => l.identity,
          },
          {
            key: "source",
            header: "Source / Stealer",
            cellClassName: "text-[12.5px] text-[#BCC3D1]",
            render: (l) => `${l.source} (${l.stealerFamily})`,
          },
          {
            key: "asset",
            header: "Target Asset",
            cellClassName: "text-[12.5px] text-[#85A5C8]",
            render: (l) => l.hostAsset,
          },
          {
            key: "status",
            header: "Status",
            cellClassName: "text-[12.5px] text-[#EEF1F7]",
            render: (l) => l.status,
          },
        ]}
      />
    </div>
  )
}

/* Sidebar -> Malware */
export function MalwareView() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <HeaderBlock
        title="Malware Intelligence"
        subtitle="Reverse-engineered payloads, YARA detection rules, C2 beacons, and actor attribution"
        badge="6 Tracked Families"
      />
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {MALWARE_FAMILIES.map((m) => (
          <div key={m.id} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-0.5 text-[11px] text-[#D16B74]">
                  {m.category}
                </span>
                <h3 className="mt-2 text-[16px] font-medium text-[#F4F6FA]">{m.family}</h3>
              </div>
              <span className="text-[11.5px] text-[#838C9E]">{m.firstSeen}</span>
            </div>
            <div className="mt-2 truncate font-mono text-[11px] text-[#85A5C8]">SHA256: {m.sha256}</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
              <div>
                <div className="text-[11px] text-[#838C9E]">Actor</div>
                <div className="font-medium text-[#EEF1F7]">{m.linkedActor}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#838C9E]">C2 Nodes</div>
                <div className="font-medium text-[#EEF1F7]">{m.c2Count}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#838C9E]">YARA Rules</div>
                <div className="font-medium text-[#EEF1F7]">{m.yaraRules}</div>
              </div>
            </div>
            <div className="mt-3 h-[3px] w-full rounded-full bg-[#161C2A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1E2D4C] via-[#4458B8] to-[#B56183]"
                style={{ width: `${m.detectionRate}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      </div>
    </div>
  )
}

/* Sidebar -> Attacks */
export function AttacksView() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <HeaderBlock
        title="Attacks Telemetry"
        subtitle="Live perimeter attack vectors, credential stuffing waves, DDoS bursts, and lookalike phishing takedowns"
        badge="Live Telemetry"
      />
      <DataTable
        data={ATTACK_EVENTS}
        getRowKey={(a) => a.id}
        columns={[
          {
            key: "event",
            header: "Event",
            render: (a) => (
              <>
                <div className="text-[12.5px] font-medium text-[#EEF1F7]">{a.id}</div>
                <div className="text-[11px] text-[#838C9E]">{a.time}</div>
              </>
            ),
          },
          {
            key: "vector",
            header: "Vector",
            cellClassName: "text-[12.5px] text-[#F4F6FA]",
            render: (a) => a.vector,
          },
          {
            key: "asset",
            header: "Target Asset",
            cellClassName: "text-[12.5px] text-[#85A5C8]",
            render: (a) => a.targetAsset,
          },
          {
            key: "actor",
            header: "Attributed Actor",
            render: (a) => (
              <div className="flex items-center gap-2 text-[12.5px]">
                <FlagIcon country={a.origin} />
                <span className="text-[#BCC3D1]">{a.sourceActor}</span>
              </div>
            ),
          },
          {
            key: "volume",
            header: "Volume",
            cellClassName: "text-[12.5px] tabular-nums text-[#EEF1F7]",
            render: (a) => a.requestsPerSec,
          },
          {
            key: "mitigation",
            header: "Mitigation",
            render: (a) => (
              <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[11px] text-[#4C92D4]">
                {a.mitigation}
              </span>
            ),
          },
        ]}
      />
  </div>
  )
}

/* Sidebar -> Suspicious IP */
export function SuspiciousIpView() {
  const [ips, setIps] = useState(SUSPICIOUS_IPS)
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <HeaderBlock
        title="Suspicious IP Matrix"
        subtitle="High-confidence C2 relays, Tor exits, bulletproof hosts, and exploit scanners hitting your perimeter"
        badge={`${ips.filter((i) => i.blocked).length}/${ips.length} Blocked on Edge`}
      />
      <DataTable
        data={ips}
        getRowKey={(row) => row.ip}
        columns={[
          {
            key: "ip",
            header: "IP Address",
            cellClassName: "font-mono text-[12.5px] font-medium text-[#F4F6FA]",
            render: (row) => row.ip,
          },
          {
            key: "asn",
            header: "ASN / Geo",
            render: (row) => (
              <div className="flex items-center gap-2 text-[12.5px] text-[#BCC3D1]">
                <FlagIcon country={row.country} />
                <span>{row.asn}</span>
              </div>
            ),
          },
          {
            key: "category",
            header: "Classification",
            cellClassName: "text-[12.5px] text-[#D16B74]",
            render: (row) => row.category,
          },
          {
            key: "actor",
            header: "Linked Actor",
            cellClassName: "text-[12.5px] text-[#85A5C8]",
            render: (row) => row.linkedActor,
          },
          {
            key: "confidence",
            header: "Confidence",
            cellClassName: "text-[12.5px] tabular-nums text-[#EEF1F7]",
            render: (row) => `${row.confidence}%`,
          },
          {
            key: "hits",
            header: "Perimeter Hits",
            cellClassName: "text-[12.5px] tabular-nums text-[#98A0B2]",
            render: (row) => `${row.hitsOnPerimeter} (${row.lastSeen})`,
          },
          {
            key: "action",
            header: "Edge Action",
            render: (row) => (
              <button
                type="button"
                onClick={() =>
                  setIps((prev) =>
                    prev.map((x) => (x.ip === row.ip ? { ...x, blocked: !x.blocked } : x))
                  )
                }
                className={`rounded-[3px] border px-2.5 py-0.5 text-[11px] font-medium ${
                  row.blocked
                    ? "border-[#1C3554] bg-[#132238] text-[#4C92D4]"
                    : "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
                }`}
              >
                {row.blocked ? "Blocked" : "Block IP"}
              </button>
            ),
          },
        ]}
      />
    </div>
  )
}

/* Sidebar -> Graph */
export function ThreatGraphView() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <HeaderBlock
        title="Threat Intelligence Graph"
        subtitle="Animated kill-chain simulation & heavy multi-vector pivoting from tracked adversaries to crown jewels"
        badge="Pivot Simulator v4 · Live Vectors"
      />
      <div className="min-h-0 flex-1">
        <ThreatPivotGraphView />
      </div>
    </div>
  )
}

/* Sidebar -> Service desk */
export function ServiceDeskView() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <HeaderBlock
        title="Service Desk & CERT Requests"
        subtitle="24/7 phishing takedowns, darkweb verification escalations, and tailored intelligence requests"
        badge="24/7 Group-IB CERT"
      />
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {SERVICE_DESK_TICKETS.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
            <div>
              <div className="flex items-center gap-2 text-[11.5px]">
                <span className="font-medium text-[#85A5C8]">{t.id}</span>
                <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-0.5 text-[#D16B74]">
                  {t.priority}
                </span>
                <span className="text-[#838C9E]">{t.type} · {t.createdAt}</span>
              </div>
              <h3 className="mt-1.5 text-[14.5px] font-medium text-[#F4F6FA]">{t.subject}</h3>
            </div>
            <div className="text-right text-[12px]">
              <div className="text-[#EEF1F7]">{t.status}</div>
              <div className="mt-0.5 text-[11px] text-[#838C9E]">
                {t.assignee} · SLA: {t.slaRemaining}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* Sidebar -> Settings */
export function SettingsView() {
  const [settingsTab, setSettingsTab] = useState<"general" | "design-studio">("general")
  const [autoBlock, setAutoBlock] = useState(true)
  const [tailoredAlerts, setTailoredAlerts] = useState(true)
  const [shadowAlerts, setShadowAlerts] = useState(true)

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <HeaderBlock
        title="Portal Settings"
        subtitle="Alert thresholds, automated perimeter correlation, API tokens, and Design Studio"
      />

      {/* Tabs: General | Design Studio */}
      <div className="flex shrink-0 items-center gap-6 border-b border-border">
        {[
          { id: "general" as const, label: "General" },
          { id: "design-studio" as const, label: "Design Studio" },
        ].map((tab) => {
          const active = settingsTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSettingsTab(tab.id)}
              className={`relative pb-2.5 text-[13px] transition-colors ${
                active
                  ? "font-semibold text-foreground"
                  : "font-normal text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-primary" />
              )}
            </button>
          )
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {settingsTab === "design-studio" ? (
          <DesignStudio />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-border bg-card p-5">
              <h2 className="text-[15px] font-semibold text-foreground">Automation &amp; Alerting Rules</h2>
              {[
                { label: "Auto-correlate ASM CVEs with active APT campaigns", state: tailoredAlerts, toggle: () => setTailoredAlerts((v) => !v) },
                { label: "Instant Slack / SIEM webhook on Shadow IT discovery", state: shadowAlerts, toggle: () => setShadowAlerts((v) => !v) },
                { label: "Sync high-confidence C2 IPs to Perimeter WAF Blocklist", state: autoBlock, toggle: () => setAutoBlock((v) => !v) },
              ].map((opt) => (
                <div key={opt.label} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5">
                  <span className="text-[12.5px] text-foreground/90">{opt.label}</span>
                  <button
                    type="button"
                    onClick={opt.toggle}
                    className={`shrink-0 rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      opt.state
                        ? "border-primary/40 bg-primary/12 text-primary"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    {opt.state ? "Enabled" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-[15px] font-semibold text-foreground">REST API Credentials</h2>
              <p className="mt-1 text-[12px] text-muted-foreground">Used by Splunk, DefectDojo, and CI/CD secret checks</p>
              <div className="mt-4 rounded-md border border-border bg-muted/50 p-3 font-mono text-[12px] text-foreground">
                gib_live_98e4c1a0f77b2d43••••••••••••4b9e
              </div>
              <div className="mt-3 text-[11.5px] text-muted-foreground">
                Last rotated: 01 Dec 2026 · Scope: ASM Read/Write + TI Feeds
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
