# Settings Page (incl. Design Studio & Icons Wall)

## Dependencies
```bash
npm install lucide-react @base-ui/react clsx tailwind-merge
```

## Files to Copy
- `SettingsView` from `src/components/ThreatIntelViews.tsx`
- `src/components/DesignStudio.tsx`
- `src/components/IconsWallPage.tsx`
- `src/components/TechIcon.tsx`
- `src/components/theme-provider.tsx`
- `src/components/DataTable.tsx`
- `src/components/ui/select-dropdown.tsx`, `pagination.tsx`, `tooltip.tsx`
- `public/shadcn.svg`, `marine.svg`, `gradient.svg`, `aws-s3.svg`
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- Workspace settings fields inside `SettingsView`

## Key Sections
- `General` tab + `Design Studio` tab
- Live `Shadcn | Marine | Gradient` + `Light | Dark` theme switcher
- UI showcase (buttons, badges, chips, dropdowns, tooltips, alerts, toasts, avatars zoom, drag-and-drop import, pagination, DataTable)
- Full-page `IconsWallPage` (app SVGs, CDN tech icons, Lucide icons with Copy SVG)

## Code Paste Area

### `src/components/ThreatIntelViews.tsx`
```tsx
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
```

### `src/components/DesignStudio.tsx`
```tsx
import { useEffect, useRef, useState } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Copy,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Globe,
  HelpCircle,
  Inbox,
  Info,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Moon,
  Network,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react"
import { useTheme, type ColorTheme } from "@/components/theme-provider"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { TechIcon } from "@/components/TechIcon"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import { IconsWallPage } from "@/components/IconsWallPage"
import { Pagination } from "@/components/ui/pagination"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ToastItem {
  id: number
  kind: "info" | "success" | "warning" | "error"
  title: string
  description: string
}

interface SampleRow {
  id: string
  component: string
  category: string
  status: "In use" | "Available"
  themeSupport: string
  updated: string
}

const SAMPLE_TABLE_ROWS: SampleRow[] = [
  { id: "r1", component: "DataTable", category: "Data Display", status: "In use", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r2", component: "SelectDropdown", category: "Navigation", status: "In use", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r3", component: "Tooltip (Arrow)", category: "Overlay", status: "In use", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r4", component: "Accordion", category: "Disclosure", status: "Available", themeSupport: "All 6 presets", updated: "Today" },
  { id: "r5", component: "Toast Stack", category: "Feedback", status: "Available", themeSupport: "All 6 presets", updated: "Today" },
]

const ACCORDION_ITEMS = [
  {
    id: "acc-1",
    title: "How do presets adapt across Light and Dark modes?",
    body: "Every component reads semantic CSS variables (--background, --card, --popover, --primary, --muted, --accent, --border, --foreground, --muted-foreground) defined in index.css for Shadcn (Mono), Marine, and Gradient in both Light and Dark modes.",
  },
  {
    id: "acc-2",
    title: "Which alignment rule does DataTable enforce?",
    body: "The first column header and body cells are strictly left-aligned (with pl-5 on the first header) and every subsequent column header and body cell is strictly center-aligned.",
  },
  {
    id: "acc-3",
    title: "How are tooltips styled across the app?",
    body: "Tooltips use a rounded speech-bubble container with a clean triangular SVG pointer arrow filled with the foreground token so it adapts seamlessly in both light and dark modes.",
  },
]

function SectionCard({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-[12px] text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function DesignStudio() {
  const { resolvedTheme, setTheme, colorTheme, setColorTheme } = useTheme()

  // Interactive showcase states
  const [selectVal, setSelectVal] = useState("active")
  const [switchA, setSwitchA] = useState(true)
  const [switchB, setSwitchB] = useState(false)
  const [checkedA, setCheckedA] = useState(true)
  const [checkedB, setCheckedB] = useState(false)
  const [radioVal, setRadioVal] = useState("standard")
  const [sliderVal, setSliderVal] = useState(64)
  const [openAccordion, setOpenAccordion] = useState<string>("acc-1")
  const [innerTab, setInnerTab] = useState<"overview" | "tokens" | "states">("overview")
  const [chips, setChips] = useState(["CVE-2024-3400", "Shadow IT", "TLS 1.3", "Production"])
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [zoomAvatar, setZoomAvatar] = useState<{ src: string; alt: string } | null>(null)
  const [isDraggingFile, setIsDraggingFile] = useState(false)

  useEffect(() => {
    if (!zoomAvatar) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomAvatar(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [zoomAvatar])
  const [droppedFiles, setDroppedFiles] = useState<Array<{ name: string; size: string }>>([
    { name: "targets-scope-q4.csv", size: "18 KB" },
    { name: "nmap-external.xml", size: "142 KB" },
  ])
  const [demoPage, setDemoPage] = useState(1)
  const [showIconsWall, setShowIconsWall] = useState(false)
  const [copiedIconName, setCopiedIconName] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const toastIdRef = useRef(0)

  const handleCopyPreviewIcon = (name: string, el: HTMLElement | null) => {
    const svg = el?.querySelector("svg")
    if (!svg) return
    navigator.clipboard?.writeText(svg.outerHTML).catch(() => {})
    setCopiedIconName(name)
    pushToast("success", "SVG copied", `Copied ${name} SVG markup to clipboard.`)
    window.setTimeout(() => setCopiedIconName((cur) => (cur === name ? null : cur)), 1600)
  }

  if (showIconsWall) {
    return <IconsWallPage onBack={() => setShowIconsWall(false)} />
  }

  const handleAddDroppedFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
    const next = Array.from(list).map((f) => ({
      name: f.name,
      size: f.size > 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }))
    setDroppedFiles((prev) => [...next, ...prev])
    pushToast("success", "Files added", `${next.length} file(s) ready to import.`)
  }

  const pushToast = (kind: ToastItem["kind"], title: string, description: string) => {
    toastIdRef.current += 1
    const id = toastIdRef.current
    setToasts((prev) => [...prev.slice(-3), { id, kind, title, description }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const tableColumns: DataTableColumn<SampleRow>[] = [
    {
      key: "component",
      header: "Component",
      cellClassName: "font-semibold text-[12.5px] text-foreground",
      render: (r) => r.component,
    },
    {
      key: "category",
      header: "Category",
      cellClassName: "text-[12px] text-muted-foreground",
      render: (r) => r.category,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            r.status === "In use"
              ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
              : "border-primary/40 bg-primary/10 text-primary"
          }`}
        >
          {r.status}
        </span>
      ),
    },
    {
      key: "themeSupport",
      header: "Themes",
      cellClassName: "text-[12px] text-foreground/85",
      render: (r) => r.themeSupport,
    },
    {
      key: "updated",
      header: "Updated",
      cellClassName: "text-[12px] text-muted-foreground",
      render: (r) => r.updated,
    },
  ]

  const themeOptions: Array<{ id: ColorTheme; label: string; swatch: string }> = [
    {
      id: "mono",
      label: "Shadcn",
      swatch: "linear-gradient(135deg, #09090b 50%, #fafafa 50%)",
    },
    {
      id: "marine",
      label: "Marine",
      swatch: "linear-gradient(135deg, #020c10 0%, #1b7289 55%, #84d8e4 100%)",
    },
    {
      id: "gradient",
      label: "Gradient",
      swatch: "linear-gradient(135deg, #3b5bfe 0%, #745aa1 55%, #d16b74 100%)",
    },
  ]

  return (
    <TooltipProvider delay={100}>
      <div className="space-y-4 pb-6">
        {/* Live Preset Switcher Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">
              Interactive Component &amp; Theme Studio
            </h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Preview every used and unused shadcn-style component live across all 3 presets in Light &amp; Dark mode.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1">
              {themeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColorTheme(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    colorTheme === opt.id
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-[3px] border border-border/60"
                    style={{ background: opt.swatch }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  resolvedTheme === "light"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  resolvedTheme === "dark"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </div>
        </div>

        {/* 1. Color Tokens & Typography */}
        <SectionCard
          title="Color Tokens & Typography"
          description="Live CSS variables updating instantaneously for the selected preset and mode."
        >
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { name: "Background", cls: "bg-background border border-border" },
              { name: "Card", cls: "bg-card border border-border" },
              { name: "Muted", cls: "bg-muted border border-border" },
              { name: "Accent", cls: "bg-accent border border-border" },
              { name: "Primary", cls: "bg-primary" },
              { name: "Destructive", cls: "bg-destructive" },
            ].map((tok) => (
              <div key={tok.name} className="space-y-1.5">
                <div className={`h-10 w-full rounded-md ${tok.cls}`} />
                <div className="text-[11px] font-medium text-foreground">{tok.name}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-2">
            <div>
              <div className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
                Heading Large (22px)
              </div>
              <div className="text-[15px] font-semibold text-foreground">
                Section Title (15px)
              </div>
              <div className="text-[12.5px] text-foreground/90">
                Body Copy (12.5px) — Crisp UI legibility across themes.
              </div>
              <div className="text-[11px] text-muted-foreground">
                Muted Caption (11px) · Tabular 0123456789
              </div>
            </div>
            <div className="flex flex-col justify-center gap-1 font-mono text-[12px]">
              <code className="rounded-md border border-border bg-muted/60 px-2.5 py-1 text-foreground">
                GET /api/v1/assets?scope=confirmed
              </code>
              <code className="rounded-md border border-border bg-muted/60 px-2.5 py-1 text-primary">
                CVE-2024-3400 · CVSS 10.0 · 198.51.100.14
              </code>
            </div>
          </div>
        </SectionCard>

        {/* 2. Buttons */}
        <SectionCard
          title="Buttons"
          description="Variants, sizes, icon buttons, loading, and disabled states."
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Primary
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-muted px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              Secondary
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:bg-accent"
            >
              <Download className="h-3.5 w-3.5" />
              Outline
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              Ghost
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-destructive px-3 text-[12px] font-medium text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Destructive
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1 px-2 text-[12px] font-medium text-primary hover:underline"
            >
              Link button
            </button>
            <button
              type="button"
              disabled
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground opacity-50"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading
            </button>
            <button
              type="button"
              aria-label="Add item"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-accent"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Copy"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground hover:bg-accent"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </SectionCard>

        {/* 3. Badges, Severity Pills & Chips */}
        <SectionCard
          title="Badges, Severity Pills & Technology Chips"
          description="Global status badges, semantic severity indicators, removable filter chips, and CDN tech chips."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground">
                Default
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                Secondary
              </span>
              <span className="rounded-full border border-border bg-transparent px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                Outline
              </span>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Succeeded
              </span>
              <span data-severity="Critical" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Critical
              </span>
              <span data-severity="High" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                High
              </span>
              <span data-severity="Medium" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Medium
              </span>
              <span data-severity="Low" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Low
              </span>
              <span data-severity="Info" className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                Info
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-transparent px-2 py-0.5 text-[11.5px] font-medium text-foreground"
                >
                  {chip}
                  <button
                    type="button"
                    aria-label={`Remove ${chip}`}
                    onClick={() => setChips((prev) => prev.filter((c) => c !== chip))}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {chips.length === 0 && (
                <button
                  type="button"
                  onClick={() => setChips(["CVE-2024-3400", "Shadow IT", "TLS 1.3", "Production"])}
                  className="text-[11.5px] font-medium text-primary hover:underline"
                >
                  Restore chips
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {["Nginx", "React", "Node.js", "PostgreSQL", "AWS S3", "Cloudflare", "Kong Gateway"].map(
                (tech) => (
                  <span
                    key={tech}
                    className="inline-flex h-[24px] items-center gap-1.5 rounded-md border border-border bg-card px-2 text-[11px] font-medium whitespace-nowrap text-foreground"
                  >
                    <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                    <span>{tech}</span>
                  </span>
                )
              )}
            </div>
          </div>
        </SectionCard>

        {/* 4. Dropdowns & Tooltips */}
        <SectionCard
          title="Dropdowns & Speech-Bubble Tooltips"
          description="Global SelectDropdown (primary highlight, no tick), DropdownMenu, and clean SVG-arrow Tooltip."
        >
          <div className="flex flex-wrap items-center gap-3">
            <SelectDropdown
              value={selectVal}
              onValueChange={setSelectVal}
              ariaLabel="Sample select dropdown"
              options={[
                { value: "active", label: "Active assets" },
                { value: "proposed", label: "Proposed targets" },
                { value: "archived", label: "Archived items" },
                { value: "all", label: "All records" },
              ]}
            />

            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-xs hover:bg-accent">
                Actions menu
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-44 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl">
                <DropdownMenuLabel className="px-2 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Row Actions
                </DropdownMenuLabel>
                <DropdownMenuItem className="cursor-pointer rounded-md px-2 py-1.5 text-[12px]">
                  Inspect details
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer rounded-md px-2 py-1.5 text-[12px]">
                  Export JSON
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-border" />
                <DropdownMenuItem className="cursor-pointer rounded-md px-2 py-1.5 text-[12px] text-destructive">
                  Delete record
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Help tooltip"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </button>
                }
              />
              <TooltipContent side="top">This is a tooltip</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="cursor-default rounded-md border border-dashed border-border px-2.5 py-1 text-[12px] text-muted-foreground">
                    Hover for bottom tooltip
                  </span>
                }
              />
              <TooltipContent side="bottom">Clean speech-bubble arrow</TooltipContent>
            </Tooltip>
          </div>
        </SectionCard>

        {/* 5. Form Controls */}
        <SectionCard
          title="Form Controls"
          description="Inputs, search bar, textarea, checkboxes, radios, switches, and range slider."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Text Input</label>
                <input
                  type="text"
                  placeholder="Enter domain or IPv4..."
                  className="h-8 w-full rounded-md border border-border bg-background px-3 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Search Input</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search components..."
                    className="h-8 w-full rounded-md border border-border bg-background pr-3 pl-8 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Textarea</label>
                <textarea
                  rows={2}
                  placeholder="Write remediation notes..."
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-[11.5px] font-medium text-foreground">Switches</div>
                {[
                  { label: "Continuous monitoring", val: switchA, toggle: () => setSwitchA((v) => !v) },
                  { label: "Auto-create Jira tickets", val: switchB, toggle: () => setSwitchB((v) => !v) },
                ].map((sw) => (
                  <div key={sw.label} className="flex items-center justify-between">
                    <span className="text-[12px] text-foreground/90">{sw.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sw.val}
                      onClick={sw.toggle}
                      className={`inline-flex h-5 w-9 items-center rounded-full border border-border p-0.5 transition-colors ${
                        sw.val ? "justify-end bg-primary" : "justify-start bg-muted"
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full bg-background shadow-xs" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-6">
                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-medium text-foreground">Checkboxes</div>
                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-foreground/90">
                    <input
                      type="checkbox"
                      checked={checkedA}
                      onChange={() => setCheckedA((v) => !v)}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    Confirmed only
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-foreground/90">
                    <input
                      type="checkbox"
                      checked={checkedB}
                      onChange={() => setCheckedB((v) => !v)}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    Include archived
                  </label>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-medium text-foreground">Radio Group</div>
                  {(["passive", "standard", "full"] as const).map((mode) => (
                    <label
                      key={mode}
                      className="flex cursor-pointer items-center gap-2 text-[12px] capitalize text-foreground/90"
                    >
                      <input
                        type="radio"
                        name="studio-radio"
                        checked={radioVal === mode}
                        onChange={() => setRadioVal(mode)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      {mode}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-foreground">Slider</span>
                  <span className="tabular-nums text-muted-foreground">{sliderVal}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderVal}
                  onChange={(e) => setSliderVal(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
            </div>
          </div>
        </SectionCard>

        {/* 6. Tabs, Breadcrumbs & Accordion */}
        <SectionCard
          title="Tabs, Breadcrumbs & Accordion"
          description="Navigation, disclosure, and progressive detail components."
        >
          <div className="space-y-4">
            <nav className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span className="hover:text-foreground">Workspace</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="hover:text-foreground">Settings</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-foreground">Design Studio</span>
            </nav>

            <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
              {(["overview", "tokens", "states"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInnerTab(t)}
                  className={`rounded-md px-3 py-1 text-[12px] font-medium capitalize transition-colors ${
                    innerTab === t
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
              {ACCORDION_ITEMS.map((item) => {
                const isOpen = openAccordion === item.id
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? "" : item.id)}
                      className="flex w-full items-center justify-between gap-2 bg-card px-4 py-3 text-left text-[12.5px] font-medium text-foreground transition-colors hover:bg-accent/40"
                    >
                      <span>{item.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-border bg-muted/25 px-4 py-3 text-[12px] leading-relaxed text-muted-foreground">
                        {item.body}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </SectionCard>

        {/* 7. Alerts & Toast Notifications */}
        <SectionCard
          title="Alerts & Toast Notifications"
          description="Inline status callouts and interactive floating toast triggers."
        >
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-lg border border-primary/40 bg-transparent px-3.5 py-2.5 text-[12px] text-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <div className="font-semibold">Info callout</div>
                <div className="text-muted-foreground">Minimal thin primary-outlined banner style.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-[12px] text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Success</div>
                <div className="opacity-85">All 24 scan pipeline steps finished cleanly.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3.5 py-2.5 text-[12px] text-amber-700 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Warning</div>
                <div className="opacity-85">9 TLS certificates expire within 30 days.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3.5 py-2.5 text-[12px] text-red-700 dark:text-red-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Destructive</div>
                <div className="opacity-85">Critical exposure detected on vpn.eu.acme-fin.com.</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => pushToast("info", "Sync started", "Refreshing external asset telemetry.")}
              className="inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-accent"
            >
              Show Info Toast
            </button>
            <button
              type="button"
              onClick={() => pushToast("success", "Saved changes", "Workspace presets updated successfully.")}
              className="inline-flex h-8 items-center rounded-md bg-emerald-600 px-3 text-[12px] font-medium text-white hover:opacity-90"
            >
              Show Success Toast
            </button>
            <button
              type="button"
              onClick={() => pushToast("warning", "Certificate warning", "TLS cert expires in 9 days.")}
              className="inline-flex h-8 items-center rounded-md bg-amber-500 px-3 text-[12px] font-medium text-white hover:opacity-90"
            >
              Show Warning Toast
            </button>
            <button
              type="button"
              onClick={() => pushToast("error", "Scan failed", "Worker exited with status code 1.")}
              className="inline-flex h-8 items-center rounded-md bg-destructive px-3 text-[12px] font-medium text-white hover:opacity-90"
            >
              Show Error Toast
            </button>
          </div>
        </SectionCard>

        {/* 8. Progress, Skeletons, Avatars, Dialog & Empty State */}
        <SectionCard
          title="Progress, Skeletons, Avatars, Dialog & Empty State"
          description="Feedback, loading, identity, and overlay patterns."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-foreground">Ready (100%)</span>
                  <span className="tabular-nums text-muted-foreground">12/12</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-full rounded-full bg-emerald-500" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-foreground">Partially ready (68%)</span>
                  <span className="tabular-nums text-muted-foreground">19/28</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-[68%] rounded-full bg-amber-500" />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="text-[11.5px] font-medium text-foreground">Skeleton Loaders</div>
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted" />
                    <div className="h-2 w-3/4 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                {[
                  { src: "/shadcn.svg", alt: "Shadcn theme avatar" },
                  { src: "/marine.svg", alt: "Marine theme avatar" },
                  { src: "/gradient.svg", alt: "Gradient theme avatar" },
                ].map((av) => (
                  <button
                    key={av.src}
                    type="button"
                    onClick={() => setZoomAvatar(av)}
                    className="cursor-zoom-in rounded-full border border-border transition-transform hover:scale-110 hover:border-primary focus:outline-none"
                  >
                    <img
                      src={av.src}
                      alt={av.alt}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="ml-auto inline-flex h-8 items-center rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs hover:opacity-90"
                >
                  Open Dialog
                </button>
              </div>

              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 p-5 text-center">
                <Inbox className="h-6 w-6 text-muted-foreground" />
                <div className="mt-1.5 text-[12.5px] font-medium text-foreground">No records found</div>
                <div className="text-[11.5px] text-muted-foreground">
                  Try adjusting your filters or run a new discovery scan.
                </div>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* 9. File Import Area (Drag & Drop) */}
        <SectionCard
          title="Import Area (Drag & Drop)"
          description="Interactive dropzone with browse trigger, drag-over feedback, and queued file list."
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              handleAddDroppedFiles(e.target.files)
              e.target.value = ""
            }}
          />
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDraggingFile(true)
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDraggingFile(false)
              handleAddDroppedFiles(e.dataTransfer.files)
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              isDraggingFile
                ? "border-primary bg-primary/10"
                : "border-border bg-muted/25 hover:border-primary/60 hover:bg-muted/40"
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-primary shadow-xs">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div className="mt-3 text-[13px] font-semibold text-foreground">
              Drag &amp; drop files here, or <span className="text-primary underline-offset-2 hover:underline">browse</span>
            </div>
            <div className="mt-1 text-[11.5px] text-muted-foreground">
              Supports CSV, XLSX, JSON, XML, and TXT scope files up to 25 MB
            </div>
          </div>

          {droppedFiles.length > 0 && (
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-muted/20">
              {droppedFiles.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2 text-[12px]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate font-medium text-foreground">{file.name}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{file.size}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setDroppedFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* 10. Icons Library */}
        <SectionCard
          title="Icons"
          description="Consistent Lucide and custom app icons — copy any icon as raw SVG or open the full Icons Wall."
          action={
            <button
              type="button"
              onClick={() => setShowIconsWall(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              View full page
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-10">
            {[
              { name: "Globe", Icon: Globe },
              { name: "Shield", Icon: Shield },
              { name: "Lock", Icon: Lock },
              { name: "Server", Icon: Server },
              { name: "Database", Icon: Database },
              { name: "Cloud", Icon: Cloud },
              { name: "Terminal", Icon: Terminal },
              { name: "Key", Icon: KeyRound },
              { name: "Activity", Icon: Activity },
              { name: "Bell", Icon: Bell },
              { name: "Calendar", Icon: Calendar },
              { name: "Settings", Icon: Settings },
              { name: "Upload", Icon: UploadCloud },
              { name: "CSV", Icon: FileText },
              { name: "XLSX", Icon: FileSpreadsheet },
              { name: "Network", Icon: Network },
              { name: "Eye", Icon: Eye },
              { name: "Layers", Icon: Layers },
              { name: "Filter", Icon: Filter },
              { name: "Refresh", Icon: RefreshCw },
            ].map(({ name, Icon }) => {
              const isCopied = copiedIconName === name
              return (
                <button
                  key={name}
                  type="button"
                  onClick={(e) => handleCopyPreviewIcon(name, e.currentTarget)}
                  title={`Copy ${name} SVG`}
                  className={`group flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-center transition-colors ${
                    isCopied
                      ? "border-primary bg-primary/10"
                      : "border-border bg-muted/25 hover:border-primary/60 hover:bg-accent/40"
                  }`}
                >
                  <Icon className="h-4 w-4 text-foreground" />
                  <span className="text-[10px] text-muted-foreground">{name}</span>
                  <span className="inline-flex items-center gap-1 text-[9.5px] font-medium text-primary">
                    {isCopied ? (
                      <>
                        <Check className="h-2.5 w-2.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5" />
                        SVG
                      </>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </SectionCard>

        {/* 11. Stepper, Pagination, Kbd & Metadata */}
        <SectionCard
          title="Stepper, Pagination, Shortcuts & Metadata"
          description="Workflow steps, standalone pagination, keyboard shortcut hints, and key-value lists."
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {["Scope", "Discover", "Verify", "Report"].map((label, idx) => (
                  <div key={label} className="flex flex-1 items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                        idx < 2
                          ? "bg-primary text-primary-foreground"
                          : idx === 2
                            ? "border-2 border-primary text-primary"
                            : "border border-border bg-muted text-muted-foreground"
                      }`}
                    >
                      {idx < 2 ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                    </span>
                    <span className={`text-[11.5px] font-medium ${idx <= 2 ? "text-foreground" : "text-muted-foreground"}`}>
                      {label}
                    </span>
                    {idx < 3 && <div className="h-px flex-1 bg-border" />}
                  </div>
                ))}
              </div>

              <Pagination
                page={demoPage}
                totalPages={4}
                onPageChange={setDemoPage}
                compact
              />

              <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  Search <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground">Ctrl+K</kbd>
                </span>
                <span className="inline-flex items-center gap-1">
                  Close <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground">Esc</kbd>
                </span>
                <span className="inline-flex items-center gap-1">
                  Submit <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground">Enter</kbd>
                </span>
              </div>
            </div>

            <dl className="divide-y divide-border rounded-lg border border-border bg-muted/20 text-[12px]">
              {[
                { k: "Active preset", v: colorTheme === "mono" ? "Shadcn (Mono)" : colorTheme === "marine" ? "Marine" : "Gradient" },
                { k: "Color mode", v: resolvedTheme === "dark" ? "Dark" : "Light" },
                { k: "Border radius", v: "0.375rem (6px)" },
                { k: "Font family", v: "Inter Variable" },
              ].map((row) => (
                <div key={row.k} className="flex items-center justify-between px-3.5 py-2">
                  <dt className="text-muted-foreground">{row.k}</dt>
                  <dd className="font-medium text-foreground">{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </SectionCard>

        {/* 12. Global DataTable */}
        <SectionCard
          title="Table (Global DataTable)"
          description="First column strictly left-aligned; all remaining columns strictly center-aligned."
        >
          <DataTable
            data={SAMPLE_TABLE_ROWS}
            columns={tableColumns}
            getRowKey={(r) => r.id}
            fillContainer={false}
            defaultPerPage={5}
            perPageOptions={[5, 10]}
          />
        </SectionCard>

        {/* Floating Toast Stack (matching inline Alert styling exactly) */}
        {toasts.length > 0 && (
          <div className="fixed right-4 bottom-4 z-50 flex w-[340px] flex-col gap-2">
            {toasts.map((t) => {
              const toneCls =
                t.kind === "success"
                  ? "border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                  : t.kind === "warning"
                    ? "border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-400"
                    : t.kind === "error"
                      ? "border-red-500/45 bg-red-500/12 text-red-700 dark:text-red-400"
                      : "border-primary/45 bg-popover text-foreground"
              return (
                <div
                  key={t.id}
                  className="overflow-hidden rounded-lg bg-card shadow-2xl animate-in slide-in-from-right-4 fade-in duration-200"
                >
                  <div className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[12px] ${toneCls}`}>
                    {t.kind === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : t.kind === "warning" ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : t.kind === "error" ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{t.title}</div>
                      <div className={t.kind === "info" ? "text-muted-foreground" : "opacity-85"}>
                        {t.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss toast"
                      onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                      className="opacity-70 transition-opacity hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Sample Modal Dialog */}
        {modalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-border bg-card p-5 text-card-foreground shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-foreground">Sample Dialog</h3>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Adapts across Shadcn, Marine, and Gradient in Light &amp; Dark modes.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false)
                    pushToast("success", "Confirmed", "Dialog action completed.")
                  }}
                  className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:opacity-90"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Minimal Picture / Avatar Zoom Dialog (zero clutter) */}
        {zoomAvatar && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={zoomAvatar.alt}
            onClick={() => setZoomAvatar(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[3px] animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-2xl animate-in zoom-in-95 duration-150"
            >
              <button
                type="button"
                aria-label="Close image preview"
                onClick={() => setZoomAvatar(null)}
                className="absolute top-2.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={zoomAvatar.src}
                alt={zoomAvatar.alt}
                className="h-[280px] w-[280px] rounded-xl object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}
```

### `src/components/IconsWallPage.tsx`
```tsx
import { useMemo, useRef, useState, type ReactNode } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  AtSign,
  Ban,
  Bell,
  Bot,
  Building2,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Code2,
  Copy,
  Cpu,
  CreditCard,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Fingerprint,
  Folder,
  Globe,
  Headphones,
  HelpCircle,
  Inbox,
  Info,
  KeyRound,
  Layers,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Moon,
  MoreHorizontal,
  Network,
  Palette,
  Paperclip,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Unlock,
  UploadCloud,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import {
  ClientAvatarIcon,
  CybercriminalIcon,
  ExposureVectorIcon,
  NationStateIcon,
  SidebarAskIcon,
  SidebarAssetsIcon,
  SidebarAttacksIcon,
  SidebarChangesIcon,
  SidebarCollapseIcon,
  SidebarCompromisedIcon,
  SidebarDashboardIcon,
  SidebarEnginesIcon,
  SidebarExposureIcon,
  SidebarFindingsIcon,
  SidebarGraphIcon,
  SidebarIntegrationsIcon,
  SidebarJobRegistryIcon,
  SidebarMalwareIcon,
  SidebarPlanIcon,
  SidebarReportExportIcon,
  SidebarScansIcon,
  SidebarServiceDeskIcon,
  SidebarSettingsIcon,
  SidebarSuspiciousIpIcon,
  SidebarTargetsIcon,
  SidebarThreatsIcon,
  SidebarTopologyIcon,
  SidebarUrlsIcon,
} from "@/components/icons"

import { TechIcon } from "@/components/TechIcon"

type IconCategory =
  | "All"
  | "Custom App"
  | "CDN Tech"
  | "Security"
  | "Navigation"
  | "Actions"
  | "Status & Data"

interface WallIconItem {
  id: string
  name: string
  category: Exclude<IconCategory, "All">
  node: ReactNode
}

const CATEGORIES: IconCategory[] = [
  "All",
  "Custom App",
  "CDN Tech",
  "Security",
  "Navigation",
  "Actions",
  "Status & Data",
]

const CDN_TECH_ICONS = [
  "Nginx",
  "OpenResty",
  "Express",
  "HSTS",
  "Apache",
  "ArgoCD",
  "ASP.NET",
  "AWS",
  "AWS S3",
  "Cloudflare",
  "Docusaurus",
  "Envoy",
  "Fastly",
  "Go",
  "Grafana",
  "GraphQL",
  "gRPC",
  "Java",
  "Jenkins",
  "Jetty",
  "jQuery",
  "Keycloak",
  "Kong Gateway",
  "Kubernetes",
  "Laravel",
  "Windows Server",
  "Next.js",
  "Node.js",
  "Okta",
  "OpenSSH",
  "OpenSSL",
  "OpenVPN",
  "PAN-OS",
  "PHP",
  "PostgreSQL",
  "Prometheus",
  "React",
  "Redis",
  "Stripe",
  "Swagger UI",
  "Tailwind CSS",
  "Ubuntu",
] as const

const ICON_WALL: WallIconItem[] = [
  // Custom App SVG Icons from @/components/icons
  { id: "c-dashboard", name: "SidebarDashboardIcon", category: "Custom App", node: <SidebarDashboardIcon active className="h-6 w-6" /> },
  { id: "c-ask", name: "SidebarAskIcon", category: "Custom App", node: <SidebarAskIcon active className="h-6 w-6" /> },
  { id: "c-targets", name: "SidebarTargetsIcon", category: "Custom App", node: <SidebarTargetsIcon active className="h-6 w-6" /> },
  { id: "c-assets", name: "SidebarAssetsIcon", category: "Custom App", node: <SidebarAssetsIcon active className="h-6 w-6" /> },
  { id: "c-urls", name: "SidebarUrlsIcon", category: "Custom App", node: <SidebarUrlsIcon active className="h-6 w-6" /> },
  { id: "c-topology", name: "SidebarTopologyIcon", category: "Custom App", node: <SidebarTopologyIcon active className="h-6 w-6" /> },
  { id: "c-findings", name: "SidebarFindingsIcon", category: "Custom App", node: <SidebarFindingsIcon active className="h-6 w-6" /> },
  { id: "c-exposure", name: "SidebarExposureIcon", category: "Custom App", node: <SidebarExposureIcon active className="h-6 w-6" /> },
  { id: "c-changes", name: "SidebarChangesIcon", category: "Custom App", node: <SidebarChangesIcon active className="h-6 w-6" /> },
  { id: "c-report", name: "SidebarReportExportIcon", category: "Custom App", node: <SidebarReportExportIcon active className="h-6 w-6" /> },
  { id: "c-engines", name: "SidebarEnginesIcon", category: "Custom App", node: <SidebarEnginesIcon active className="h-6 w-6" /> },
  { id: "c-scans", name: "SidebarScansIcon", category: "Custom App", node: <SidebarScansIcon active className="h-6 w-6" /> },
  { id: "c-jobs", name: "SidebarJobRegistryIcon", category: "Custom App", node: <SidebarJobRegistryIcon active className="h-6 w-6" /> },
  { id: "c-integrations", name: "SidebarIntegrationsIcon", category: "Custom App", node: <SidebarIntegrationsIcon active className="h-6 w-6" /> },
  { id: "c-plan", name: "SidebarPlanIcon", category: "Custom App", node: <SidebarPlanIcon active className="h-6 w-6" /> },
  { id: "c-threats", name: "SidebarThreatsIcon", category: "Custom App", node: <SidebarThreatsIcon active className="h-6 w-6" /> },
  { id: "c-compromised", name: "SidebarCompromisedIcon", category: "Custom App", node: <SidebarCompromisedIcon active className="h-6 w-6" /> },
  { id: "c-malware", name: "SidebarMalwareIcon", category: "Custom App", node: <SidebarMalwareIcon active className="h-6 w-6" /> },
  { id: "c-attacks", name: "SidebarAttacksIcon", category: "Custom App", node: <SidebarAttacksIcon active className="h-6 w-6" /> },
  { id: "c-susp-ip", name: "SidebarSuspiciousIpIcon", category: "Custom App", node: <SidebarSuspiciousIpIcon active className="h-6 w-6" /> },
  { id: "c-graph", name: "SidebarGraphIcon", category: "Custom App", node: <SidebarGraphIcon active className="h-6 w-6" /> },
  { id: "c-desk", name: "SidebarServiceDeskIcon", category: "Custom App", node: <SidebarServiceDeskIcon active className="h-6 w-6" /> },
  { id: "c-settings", name: "SidebarSettingsIcon", category: "Custom App", node: <SidebarSettingsIcon active className="h-6 w-6" /> },
  { id: "c-collapse", name: "SidebarCollapseIcon", category: "Custom App", node: <SidebarCollapseIcon collapsed={false} /> },
  { id: "c-avatar", name: "ClientAvatarIcon", category: "Custom App", node: <ClientAvatarIcon className="h-6 w-6" /> },
  { id: "c-cyber", name: "CybercriminalIcon", category: "Custom App", node: <CybercriminalIcon className="h-6 w-6" /> },
  { id: "c-nation", name: "NationStateIcon", category: "Custom App", node: <NationStateIcon className="h-6 w-6" /> },
  { id: "c-exp-cve", name: "ExposureVector (CVE)", category: "Custom App", node: <ExposureVectorIcon vector="cve" className="h-6 w-6" /> },
  { id: "c-exp-cloud", name: "ExposureVector (Cloud)", category: "Custom App", node: <ExposureVectorIcon vector="cloud" className="h-6 w-6" /> },
  { id: "c-exp-ports", name: "ExposureVector (Ports)", category: "Custom App", node: <ExposureVectorIcon vector="ports" className="h-6 w-6" /> },
  { id: "c-exp-web", name: "ExposureVector (Web)", category: "Custom App", node: <ExposureVectorIcon vector="web" className="h-6 w-6" /> },
  { id: "c-exp-tls", name: "ExposureVector (TLS)", category: "Custom App", node: <ExposureVectorIcon vector="tls" className="h-6 w-6" /> },

  // CDN & Local Technology Icons (via TechIcon)
  ...CDN_TECH_ICONS.map((name) => ({
    id: `cdn-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name,
    category: "CDN Tech" as const,
    node: <TechIcon name={name} className="h-6 w-6" />,
  })),

  // Security & Infra
  { id: "l-shield", name: "Shield", category: "Security", node: <Shield className="h-5 w-5" /> },
  { id: "l-shield-alert", name: "ShieldAlert", category: "Security", node: <ShieldAlert className="h-5 w-5" /> },
  { id: "l-shield-check", name: "ShieldCheck", category: "Security", node: <ShieldCheck className="h-5 w-5" /> },
  { id: "l-lock", name: "Lock", category: "Security", node: <Lock className="h-5 w-5" /> },
  { id: "l-unlock", name: "Unlock", category: "Security", node: <Unlock className="h-5 w-5" /> },
  { id: "l-key", name: "KeyRound", category: "Security", node: <KeyRound className="h-5 w-5" /> },
  { id: "l-fingerprint", name: "Fingerprint", category: "Security", node: <Fingerprint className="h-5 w-5" /> },
  { id: "l-ban", name: "Ban", category: "Security", node: <Ban className="h-5 w-5" /> },
  { id: "l-globe", name: "Globe", category: "Security", node: <Globe className="h-5 w-5" /> },
  { id: "l-server", name: "Server", category: "Security", node: <Server className="h-5 w-5" /> },
  { id: "l-db", name: "Database", category: "Security", node: <Database className="h-5 w-5" /> },
  { id: "l-cloud", name: "Cloud", category: "Security", node: <Cloud className="h-5 w-5" /> },
  { id: "l-network", name: "Network", category: "Security", node: <Network className="h-5 w-5" /> },
  { id: "l-terminal", name: "Terminal", category: "Security", node: <Terminal className="h-5 w-5" /> },
  { id: "l-cpu", name: "Cpu", category: "Security", node: <Cpu className="h-5 w-5" /> },
  { id: "l-code", name: "Code2", category: "Security", node: <Code2 className="h-5 w-5" /> },
  { id: "l-wrench", name: "Wrench", category: "Security", node: <Wrench className="h-5 w-5" /> },
  { id: "l-monitor", name: "Monitor", category: "Security", node: <Monitor className="h-5 w-5" /> },

  // Navigation
  { id: "l-arrow-left", name: "ArrowLeft", category: "Navigation", node: <ArrowLeft className="h-5 w-5" /> },
  { id: "l-arrow-right", name: "ArrowRight", category: "Navigation", node: <ArrowRight className="h-5 w-5" /> },
  { id: "l-arrow-down", name: "ArrowDown", category: "Navigation", node: <ArrowDown className="h-5 w-5" /> },
  { id: "l-chev-left", name: "ChevronLeft", category: "Navigation", node: <ChevronLeft className="h-5 w-5" /> },
  { id: "l-chev-right", name: "ChevronRight", category: "Navigation", node: <ChevronRight className="h-5 w-5" /> },
  { id: "l-chev-down", name: "ChevronDown", category: "Navigation", node: <ChevronDown className="h-5 w-5" /> },
  { id: "l-search", name: "Search", category: "Navigation", node: <Search className="h-5 w-5" /> },
  { id: "l-filter", name: "Filter", category: "Navigation", node: <Filter className="h-5 w-5" /> },
  { id: "l-sliders", name: "SlidersHorizontal", category: "Navigation", node: <SlidersHorizontal className="h-5 w-5" /> },
  { id: "l-layers", name: "Layers", category: "Navigation", node: <Layers className="h-5 w-5" /> },
  { id: "l-more", name: "MoreHorizontal", category: "Navigation", node: <MoreHorizontal className="h-5 w-5" /> },
  { id: "l-settings", name: "Settings", category: "Navigation", node: <Settings className="h-5 w-5" /> },
  { id: "l-logout", name: "LogOut", category: "Navigation", node: <LogOut className="h-5 w-5" /> },

  // Actions
  { id: "l-plus", name: "Plus", category: "Actions", node: <Plus className="h-5 w-5" /> },
  { id: "l-minus", name: "Minus", category: "Actions", node: <Minus className="h-5 w-5" /> },
  { id: "l-x", name: "X", category: "Actions", node: <X className="h-5 w-5" /> },
  { id: "l-check", name: "Check", category: "Actions", node: <Check className="h-5 w-5" /> },
  { id: "l-check-check", name: "CheckCheck", category: "Actions", node: <CheckCheck className="h-5 w-5" /> },
  { id: "l-copy", name: "Copy", category: "Actions", node: <Copy className="h-5 w-5" /> },
  { id: "l-pencil", name: "Pencil", category: "Actions", node: <Pencil className="h-5 w-5" /> },
  { id: "l-trash", name: "Trash2", category: "Actions", node: <Trash2 className="h-5 w-5" /> },
  { id: "l-download", name: "Download", category: "Actions", node: <Download className="h-5 w-5" /> },
  { id: "l-upload", name: "UploadCloud", category: "Actions", node: <UploadCloud className="h-5 w-5" /> },
  { id: "l-play", name: "Play", category: "Actions", node: <Play className="h-5 w-5" /> },
  { id: "l-pause", name: "Pause", category: "Actions", node: <Pause className="h-5 w-5" /> },
  { id: "l-refresh", name: "RefreshCw", category: "Actions", node: <RefreshCw className="h-5 w-5" /> },
  { id: "l-rotate-ccw", name: "RotateCcw", category: "Actions", node: <RotateCcw className="h-5 w-5" /> },
  { id: "l-rotate-cw", name: "RotateCw", category: "Actions", node: <RotateCw className="h-5 w-5" /> },
  { id: "l-max", name: "Maximize2", category: "Actions", node: <Maximize2 className="h-5 w-5" /> },
  { id: "l-min", name: "Minimize2", category: "Actions", node: <Minimize2 className="h-5 w-5" /> },
  { id: "l-zoom-in", name: "ZoomIn", category: "Actions", node: <ZoomIn className="h-5 w-5" /> },
  { id: "l-zoom-out", name: "ZoomOut", category: "Actions", node: <ZoomOut className="h-5 w-5" /> },
  { id: "l-eye", name: "Eye", category: "Actions", node: <Eye className="h-5 w-5" /> },
  { id: "l-link", name: "Link2", category: "Actions", node: <Link2 className="h-5 w-5" /> },
  { id: "l-paperclip", name: "Paperclip", category: "Actions", node: <Paperclip className="h-5 w-5" /> },

  // Status & Data
  { id: "l-info", name: "Info", category: "Status & Data", node: <Info className="h-5 w-5" /> },
  { id: "l-help", name: "HelpCircle", category: "Status & Data", node: <HelpCircle className="h-5 w-5" /> },
  { id: "l-alert-circle", name: "AlertCircle", category: "Status & Data", node: <AlertCircle className="h-5 w-5" /> },
  { id: "l-alert-tri", name: "AlertTriangle", category: "Status & Data", node: <AlertTriangle className="h-5 w-5" /> },
  { id: "l-check-circle", name: "CheckCircle2", category: "Status & Data", node: <CheckCircle2 className="h-5 w-5" /> },
  { id: "l-activity", name: "Activity", category: "Status & Data", node: <Activity className="h-5 w-5" /> },
  { id: "l-bell", name: "Bell", category: "Status & Data", node: <Bell className="h-5 w-5" /> },
  { id: "l-calendar", name: "Calendar", category: "Status & Data", node: <Calendar className="h-5 w-5" /> },
  { id: "l-file-text", name: "FileText", category: "Status & Data", node: <FileText className="h-5 w-5" /> },
  { id: "l-file-sheet", name: "FileSpreadsheet", category: "Status & Data", node: <FileSpreadsheet className="h-5 w-5" /> },
  { id: "l-folder", name: "Folder", category: "Status & Data", node: <Folder className="h-5 w-5" /> },
  { id: "l-inbox", name: "Inbox", category: "Status & Data", node: <Inbox className="h-5 w-5" /> },
  { id: "l-mail", name: "Mail", category: "Status & Data", node: <Mail className="h-5 w-5" /> },
  { id: "l-building", name: "Building2", category: "Status & Data", node: <Building2 className="h-5 w-5" /> },
  { id: "l-card", name: "CreditCard", category: "Status & Data", node: <CreditCard className="h-5 w-5" /> },
  { id: "l-headphones", name: "Headphones", category: "Status & Data", node: <Headphones className="h-5 w-5" /> },
  { id: "l-bot", name: "Bot", category: "Status & Data", node: <Bot className="h-5 w-5" /> },
  { id: "l-at", name: "AtSign", category: "Status & Data", node: <AtSign className="h-5 w-5" /> },
  { id: "l-sparkles", name: "Sparkles", category: "Status & Data", node: <Sparkles className="h-5 w-5" /> },
  { id: "l-sun", name: "Sun", category: "Status & Data", node: <Sun className="h-5 w-5" /> },
  { id: "l-moon", name: "Moon", category: "Status & Data", node: <Moon className="h-5 w-5" /> },
  { id: "l-palette", name: "Palette", category: "Status & Data", node: <Palette className="h-5 w-5" /> },
  { id: "l-loader", name: "Loader2", category: "Status & Data", node: <Loader2 className="h-5 w-5" /> },
]

function IconWallCard({
  item,
  copied,
  onCopy,
}: {
  item: WallIconItem
  copied: boolean
  onCopy: (id: string, name: string, container: HTMLDivElement | null) => void
}) {
  const iconBoxRef = useRef<HTMLDivElement>(null)

  return (
    <div className="group flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/60">
      <div
        ref={iconBoxRef}
        className="flex h-12 items-center justify-center rounded-md bg-muted/40 text-foreground"
      >
        {item.node}
      </div>
      <div className="truncate text-center text-[11px] font-medium text-foreground" title={item.name}>
        {item.name}
      </div>
      <button
        type="button"
        onClick={() => onCopy(item.id, item.name, iconBoxRef.current)}
        className={`inline-flex h-7 w-full items-center justify-center gap-1 rounded-md text-[11px] font-medium transition-colors ${
          copied
            ? "bg-primary text-primary-foreground"
            : "border border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
        }`}
      >
        {copied ? (
          <>
            <Check className="h-3 w-3" />
            Copied SVG
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            Copy SVG
          </>
        )}
      </button>
    </div>
  )
}

export function IconsWallPage({ onBack }: { onBack: () => void }) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<IconCategory>("All")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ICON_WALL.filter((item) => {
      if (category !== "All" && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      )
    })
  }, [search, category])

  const handleCopySvg = async (id: string, _name: string, container: HTMLDivElement | null) => {
    if (!container) return
    const svgEl = container.querySelector("svg")
    const imgEl = container.querySelector("img")
    let markup = ""

    if (svgEl) {
      markup = svgEl.outerHTML
    } else if (imgEl?.src) {
      try {
        const res = await fetch(imgEl.src)
        markup = res.ok ? await res.text() : imgEl.outerHTML
      } catch {
        markup = imgEl.outerHTML
      }
    }

    if (!markup) return
    navigator.clipboard?.writeText(markup).catch(() => {})
    setCopiedId(id)
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800)
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:opacity-80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Design Studio
          </button>
          <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.015em] text-foreground">
            Icons Wall
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            All custom SVG and Lucide icons used across the application — click Copy SVG on any tile for instant reuse.
          </p>
        </div>

        <span className="rounded-md border border-border bg-card px-3 py-1 text-[11.5px] font-medium tabular-nums text-foreground">
          {filtered.length} / {ICON_WALL.length} icons
        </span>
      </div>

      {/* Search + Category Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1 sm:max-w-[300px]">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search icons..."
            className="h-8 w-full rounded-md border border-border bg-card pr-3 pl-8 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                category === cat
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Wall Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
        {filtered.map((item) => (
          <IconWallCard
            key={item.id}
            item={item}
            copied={copiedId === item.id}
            onCopy={handleCopySvg}
          />
        ))}
      </div>
    </div>
  )
}
```

### `src/components/TechIcon.tsx`
```tsx
import { useState } from "react"
import {
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Monitor,
  Server,
  Shield,
  Terminal,
  Wrench,
} from "lucide-react"

interface TechMeta {
  src?: string
  invertDark?: boolean
  slug?: string
  color?: string
  fallback: "cloud" | "code" | "cpu" | "db" | "globe" | "key" | "lock" | "mail" | "monitor" | "server" | "shield" | "terminal" | "wrench"
}

const TECH_RULES: Array<[RegExp, TechMeta]> = [
  [/nginx/i, { slug: "nginx", color: "009639", fallback: "server" }],
  [/openresty/i, { src: "/openresty.svg", fallback: "server" }],
  [/express/i, { src: "/express.svg", invertDark: true, fallback: "code" }],
  [/hsts/i, { src: "/hsts.svg", fallback: "lock" }],
  [/apache/i, { slug: "apache", color: "D22128", fallback: "server" }],
  [/argocd/i, { slug: "argo", color: "EF7B4D", fallback: "cpu" }],
  [/asp\.net/i, { slug: "dotnet", color: "512BD4", fallback: "code" }],
  [/aws\s*s3|\bs3\b/i, { src: "/aws-s3.svg", fallback: "cloud" }],
  [/aws/i, { slug: "amazonaws", color: "FF9900", fallback: "cloud" }],
  [/cloudflare/i, { slug: "cloudflare", color: "F38020", fallback: "cloud" }],
  [/docusaurus/i, { slug: "docusaurus", color: "3ECC5F", fallback: "code" }],
  [/envoy/i, { slug: "envoyproxy", color: "AC6199", fallback: "server" }],
  [/fastly/i, { slug: "fastly", color: "FF282D", fallback: "cloud" }],
  [/\bgo\b/i, { slug: "go", color: "00ADD8", fallback: "code" }],
  [/grafana/i, { slug: "grafana", color: "F46800", fallback: "monitor" }],
  [/graphql/i, { slug: "graphql", color: "E10098", fallback: "code" }],
  [/grpc/i, { slug: "grpc", color: "244C5A", fallback: "cpu" }],
  [/java\b/i, { slug: "openjdk", color: "ED8B00", fallback: "code" }],
  [/jenkins/i, { slug: "jenkins", color: "D24939", fallback: "wrench" }],
  [/jetty/i, { slug: "eclipsejetty", color: "F7941E", fallback: "server" }],
  [/jquery/i, { slug: "jquery", color: "0769AD", fallback: "code" }],
  [/keycloak/i, { slug: "keycloak", color: "4D9FDB", fallback: "key" }],
  [/kong/i, { slug: "kong", color: "003459", fallback: "server" }],
  [/kubernetes/i, { slug: "kubernetes", color: "326CE5", fallback: "cpu" }],
  [/laravel/i, { slug: "laravel", color: "FF2D20", fallback: "code" }],
  [/iis|windows server/i, { slug: "windows", color: "0078D6", fallback: "monitor" }],
  [/next\.js/i, { slug: "nextdotjs", color: "808080", fallback: "code" }],
  [/node\.js/i, { slug: "nodedotjs", color: "339933", fallback: "code" }],
  [/okta/i, { slug: "okta", color: "007DC1", fallback: "key" }],
  [/openssh/i, { slug: "gnubash", color: "4EAA25", fallback: "terminal" }],
  [/openssl/i, { slug: "openssl", color: "721412", fallback: "lock" }],
  [/openvpn/i, { slug: "openvpn", color: "EA7E20", fallback: "shield" }],
  [/pan-os|globalprotect/i, { slug: "paloaltonetworks", color: "FA582D", fallback: "shield" }],
  [/php/i, { slug: "php", color: "777BB4", fallback: "code" }],
  [/postfix|spf|dmarc/i, { fallback: "mail" }],
  [/postgresql/i, { slug: "postgresql", color: "4169E1", fallback: "db" }],
  [/prometheus/i, { slug: "prometheus", color: "E6522C", fallback: "monitor" }],
  [/react/i, { slug: "react", color: "61DAFB", fallback: "code" }],
  [/redis/i, { slug: "redis", color: "FF4438", fallback: "db" }],
  [/stripe/i, { slug: "stripe", color: "635BFF", fallback: "globe" }],
  [/swagger/i, { slug: "swagger", color: "85EA2D", fallback: "code" }],
  [/tailwind/i, { slug: "tailwindcss", color: "06B6D4", fallback: "code" }],
  [/ubuntu/i, { slug: "ubuntu", color: "E95420", fallback: "terminal" }],
  [/http\/3/i, { fallback: "globe" }],
  [/rdp/i, { fallback: "monitor" }],
  [/listacl/i, { fallback: "shield" }],
  [/tr-069/i, { fallback: "cpu" }],
]

function resolveTechMeta(name: string): TechMeta {
  for (const [re, meta] of TECH_RULES) {
    if (re.test(name)) return meta
  }
  return { fallback: "code" }
}

function FallbackIcon({
  kind,
  className,
}: {
  kind: TechMeta["fallback"]
  className: string
}) {
  switch (kind) {
    case "cloud":
      return <Cloud className={className} />
    case "cpu":
      return <Cpu className={className} />
    case "db":
      return <Database className={className} />
    case "globe":
      return <Globe className={className} />
    case "key":
      return <KeyRound className={className} />
    case "lock":
      return <Lock className={className} />
    case "mail":
      return <Mail className={className} />
    case "monitor":
      return <Monitor className={className} />
    case "server":
      return <Server className={className} />
    case "shield":
      return <Shield className={className} />
    case "terminal":
      return <Terminal className={className} />
    case "wrench":
      return <Wrench className={className} />
    default:
      return <Code2 className={className} />
  }
}

export function TechIcon({
  name,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  name: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const meta = resolveTechMeta(name)

  if ((!meta.src && !meta.slug) || failed) {
    return <FallbackIcon kind={meta.fallback} className={`${className} text-muted-foreground`} />
  }

  const src =
    meta.src ??
    (meta.color
      ? `https://cdn.simpleicons.org/${meta.slug}/${meta.color}`
      : `https://cdn.simpleicons.org/${meta.slug}`)

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} object-contain${meta.invertDark ? " dark:invert" : ""}`}
    />
  )
}
```

### `src/components/theme-provider.tsx`
```tsx
import * as React from "react"

type Theme = "dark" | "light" | "system"
type ResolvedTheme = "dark" | "light"
export type ColorTheme = "gradient" | "mono" | "marine"

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  defaultColorTheme?: ColorTheme
  storageKey?: string
  colorStorageKey?: string
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
  colorTheme: ColorTheme
  setColorTheme: (colorTheme: ColorTheme) => void
}

const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)"
const THEME_VALUES: Theme[] = ["dark", "light", "system"]

const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined)

function isTheme(value: string | null): value is Theme {
  if (value === null) {
    return false
  }

  return THEME_VALUES.includes(value as Theme)
}

function getSystemTheme(): ResolvedTheme {
  if (window.matchMedia(COLOR_SCHEME_QUERY).matches) {
    return "dark"
  }

  return "light"
}

function disableTransitionsTemporarily() {
  const style = document.createElement("style")
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"
    )
  )
  document.head.appendChild(style)

  return () => {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        style.remove()
      })
    })
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const editableParent = target.closest(
    "input, textarea, select, [contenteditable='true']"
  )
  if (editableParent) {
    return true
  }

  return false
}

export function ThemeProvider({
  children,
  defaultTheme = "dark",
  defaultColorTheme = "mono",
  storageKey = "theme",
  colorStorageKey = "color-theme",
  disableTransitionOnChange = true,
  ...props
}: ThemeProviderProps) {
  // Always start strictly on the configured default theme (shadcn + dark mode).
  const [theme, setThemeState] = React.useState<Theme>(defaultTheme)
  const [colorTheme, setColorThemeState] = React.useState<ColorTheme>(defaultColorTheme)

  const applyThemeDom = React.useCallback(
    (nextTheme: Theme, nextColorTheme: ColorTheme, skipTransitionReset = false) => {
      const root = document.documentElement
      const nextResolved =
        nextTheme === "system" ? getSystemTheme() : nextTheme
      const restoreTransitions =
        disableTransitionOnChange && !skipTransitionReset
          ? disableTransitionsTemporarily()
          : null

      root.classList.remove("light", "dark")
      root.classList.add(nextResolved)
      root.dataset.colorTheme = nextColorTheme

      const faviconMap: Record<ColorTheme, string> = {
        gradient: "/Logogradient.svg",
        mono: "/Logoshadcn.svg",
        marine: "/Logomarine.svg",
      }
      const favicon = document.querySelector<HTMLLinkElement>("link[rel='icon']")
      if (favicon) {
        favicon.href = faviconMap[nextColorTheme]
      }

      if (restoreTransitions) {
        restoreTransitions()
      }
    },
    [disableTransitionOnChange]
  )

  const runViewTransition = React.useCallback(
    (nextTheme: Theme, nextColorTheme: ColorTheme) => {
      const update = () => {
        applyThemeDom(nextTheme, nextColorTheme, true)
        setThemeState(nextTheme)
        setColorThemeState(nextColorTheme)
      }

      const startVT = (
        document as Document & {
          startViewTransition?: (cb: () => void) => unknown
        }
      ).startViewTransition

      if (typeof startVT !== "function") {
        update()
        return
      }

      startVT.call(document, update)
    },
    [applyThemeDom]
  )

  const setTheme = React.useCallback(
    (nextTheme: Theme) => {
      localStorage.setItem(storageKey, nextTheme)
      runViewTransition(nextTheme, colorTheme)
    },
    [storageKey, colorTheme, runViewTransition]
  )

  const setColorTheme = React.useCallback(
    (nextColorTheme: ColorTheme) => {
      localStorage.setItem(colorStorageKey, nextColorTheme)
      runViewTransition(theme, nextColorTheme)
    },
    [colorStorageKey, theme, runViewTransition]
  )

  const resolvedTheme: ResolvedTheme =
    theme === "system" ? getSystemTheme() : theme

  React.useEffect(() => {
    applyThemeDom(theme, colorTheme)

    if (theme !== "system") {
      return undefined
    }

    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleChange = () => {
      applyThemeDom("system", colorTheme)
    }

    mediaQuery.addEventListener("change", handleChange)

    return () => {
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [theme, colorTheme, applyThemeDom])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (isEditableTarget(event.target)) {
        return
      }

      const key = event.key.toLowerCase()

      if (key === "d") {
        const nextTheme: Theme =
          theme === "dark"
            ? "light"
            : theme === "light"
              ? "dark"
              : getSystemTheme() === "dark"
                ? "light"
                : "dark"

        localStorage.setItem(storageKey, nextTheme)
        runViewTransition(nextTheme, colorTheme)
        return
      }

      if (key === "s") {
        setColorTheme("mono")
        return
      }

      if (key === "g") {
        setColorTheme("gradient")
        return
      }

      if (key === "m") {
        setColorTheme("marine")
      }
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [storageKey, theme, colorTheme, setColorTheme, runViewTransition])

  React.useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) {
        return
      }

      if (event.key !== storageKey) {
        return
      }

      if (isTheme(event.newValue)) {
        setThemeState(event.newValue)
        return
      }

      setThemeState(defaultTheme)
    }

    window.addEventListener("storage", handleStorageChange)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
    }
  }, [defaultTheme, storageKey])

  const value = React.useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      colorTheme,
      setColorTheme,
    }),
    [theme, resolvedTheme, setTheme, colorTheme, setColorTheme]
  )

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext)

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }

  return context
}
```

### `src/components/DataTable.tsx`
```tsx
import { useState, type ReactNode } from "react"
import { Pagination } from "@/components/ui/pagination"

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
                  className={`bg-[#1C2230] px-2.5 py-2 whitespace-nowrap ${
                    colIdx === 0 ? "pl-4 text-left" : "text-center"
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
                      className={`px-2.5 py-1.5 ${
                        colIdx === 0 ? "pl-4 text-left" : "text-center"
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

      {/* Global Reusable Pagination Footer */}
      {showPagination && (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          perPage={perPage}
          perPageOptions={perPageOptions}
          onPageChange={setPage}
          onPerPageChange={(next) => {
            setPerPage(next)
            setPage(1)
          }}
        />
      )}
    </div>
  )
}
```

### `src/components/ui/select-dropdown.tsx`
```tsx
import { ChevronDown } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

export interface SelectDropdownOption<T extends string = string> {
  value: T
  label: string
}

export interface SelectDropdownProps<T extends string = string> {
  value: T
  onValueChange: (value: T) => void
  options: SelectDropdownOption<T>[]
  placeholder?: string
  ariaLabel?: string
  className?: string
  contentClassName?: string
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  size?: "sm" | "md"
}

export function SelectDropdown<T extends string = string>({
  value,
  onValueChange,
  options,
  placeholder = "Select...",
  ariaLabel,
  className,
  contentClassName,
  align = "start",
  side = "bottom",
  size = "md",
}: SelectDropdownProps<T>) {
  const selected = options.find((o) => o.value === value)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "inline-flex items-center justify-between gap-2 rounded-md border border-border bg-card text-foreground shadow-xs transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 data-popup-open:border-ring data-popup-open:bg-accent",
          size === "sm"
            ? "h-7 px-2 text-[11.5px]"
            : "h-8 px-2.5 text-[12px]",
          className
        )}
      >
        <span className="truncate whitespace-nowrap">
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
          strokeWidth={2}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        side={side}
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "max-h-[260px] min-w-[140px] space-y-0.5 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl",
          contentClassName
        )}
      >
        {options.map((opt) => {
          const isActive = opt.value === value
          return (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => onValueChange(opt.value)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1.5 text-[12px] whitespace-nowrap transition-colors",
                isActive
                  ? "bg-primary font-medium text-primary-foreground focus:bg-primary focus:text-primary-foreground"
                  : "text-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {opt.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

### `pagination.tsx`
```tsx
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import { cn } from "@/lib/utils"

export interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  perPage?: number
  perPageOptions?: number[]
  onPerPageChange?: (perPage: number) => void
  compact?: boolean
  className?: string
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  perPage,
  perPageOptions,
  onPerPageChange,
  compact = false,
  className,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages)
  const safePage = Math.max(1, Math.min(page, safeTotalPages))
  const hasPerPage =
    perPage !== undefined && Boolean(perPageOptions) && Boolean(onPerPageChange)

  const iconBtnCls =
    "inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"

  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-2 text-[12px] text-muted-foreground",
        !compact && !hasPerPage ? "justify-end" : "justify-between",
        compact
          ? ""
          : "border-t border-border bg-muted/40 px-3.5 py-2",
        className
      )}
    >
      {!compact && hasPerPage && perPageOptions && onPerPageChange && (
        <div className="flex items-center gap-2.5">
          <span>Per page</span>
          <SelectDropdown
            value={String(perPage)}
            onValueChange={(val) => onPerPageChange(Number(val))}
            size="sm"
            side="top"
            ariaLabel="Rows per page"
            contentClassName="min-w-[84px]"
            options={perPageOptions.map((opt) => ({
              value: String(opt),
              label: String(opt),
            }))}
          />
        </div>
      )}

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage === 1}
          aria-label="First page"
          onClick={() => onPageChange(1)}
          className={iconBtnCls}
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage === 1}
          aria-label="Previous page"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className={iconBtnCls}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        {Array.from({ length: safeTotalPages }, (_, i) => i + 1).map((p) => {
          const isActive = p === safePage
          return (
            <button
              key={p}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onPageChange(p)}
              className={cn(
                "inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-2 text-center text-[11.5px] leading-none font-medium tabular-nums transition-colors",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {p}
            </button>
          )
        })}

        <button
          type="button"
          disabled={safePage === safeTotalPages}
          aria-label="Next page"
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          className={iconBtnCls}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage === safeTotalPages}
          aria-label="Last page"
          onClick={() => onPageChange(safeTotalPages)}
          className={iconBtnCls}
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
```

### `tooltip.tsx`
```tsx
"use client"

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { cn } from "cn"

function TooltipProvider({
  delay = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      {...props}
    />
  )
}

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 6,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-md data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="flex items-center justify-center data-[side=bottom]:-top-[5px] data-[side=bottom]:rotate-180 data-[side=left]:-right-[7px] data-[side=left]:-rotate-90 data-[side=right]:-left-[7px] data-[side=right]:rotate-90 data-[side=top]:-bottom-[5px]">
            <svg
              width="10"
              height="5"
              viewBox="0 0 10 5"
              className="fill-foreground"
              aria-hidden="true"
            >
              <path d="M0 0L5 5L10 0H0Z" />
            </svg>
          </TooltipPrimitive.Arrow>
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
```




### `aws-s3.svg`
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="428" height="512" viewBox="0 0 428 512">
  <defs>
    <style>
      .cls-1 {
        fill: #e25444;
      }

      .cls-1, .cls-2, .cls-3 {
        fill-rule: evenodd;
      }

      .cls-2 {
        fill: #7b1d13;
      }

      .cls-3 {
        fill: #58150d;
      }
    </style>
  </defs>
  <path class="cls-1" d="M378,99L295,257l83,158,34-19V118Z"/>
  <path class="cls-2" d="M378,99L212,118,127.5,257,212,396l166,19V99Z"/>
  <path class="cls-3" d="M43,99L16,111V403l27,12L212,257Z"/>
  <path class="cls-1" d="M42.637,98.667l169.587,47.111V372.444L42.637,415.111V98.667Z"/>
  <path class="cls-3" d="M212.313,170.667l-72.008-11.556,72.008-81.778,71.83,81.778Z"/>
  <path class="cls-3" d="M284.143,159.111l-71.919,11.733-71.919-11.733V77.333"/>
  <path class="cls-3" d="M212.313,342.222l-72.008,13.334,72.008,70.222,71.83-70.222Z"/>
  <path class="cls-2" d="M212,16L140,54V159l72.224-20.333Z"/>
  <path class="cls-2" d="M212.224,196.444l-71.919,7.823V309.105l71.919,8.228V196.444Z"/>
  <path class="cls-2" d="M212.224,373.333L140.305,355.3V458.363L212.224,496V373.333Z"/>
  <path class="cls-1" d="M284.143,355.3l-71.919,18.038V496l71.919-37.637V355.3Z"/>
  <path class="cls-1" d="M212.224,196.444l71.919,7.823V309.105l-71.919,8.228V196.444Z"/>
  <path class="cls-1" d="M212,16l72,38V159l-72-20V16Z"/>
</svg>
```

### `src/lib/utils.ts`
```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```
