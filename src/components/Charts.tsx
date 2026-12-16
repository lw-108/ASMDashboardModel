import NumberFlow from "@number-flow/react"
import { useState } from "react"
import { Gauge } from "@/components/charts/gauge"
import {
  ASSET_DISTRIBUTION,
  DISCOVERY_VELOCITY,
  POSTURE_TREND,
} from "@/data/asmData"

export function SecurityScoreGauge({
  score,
  grade,
  delta,
}: {
  score: number
  grade: string
  delta: number
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center">
        <Gauge
          activeGradient={["#3B5BFE", "#D16B74"]}
          endAngle={400}
          glow
          height={156}
          inactiveFillOpacity={0.4}
          inactiveGradient={["#334155", "#4C92D4"]}
          notchCornerRadius={7}
          spacing={0}
          startAngle={140}
          useGradient
          value={score}
          width={204}
        />

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2">
          <div className="flex items-baseline gap-0.5">
            <NumberFlow
              value={score}
              className="text-[28px] leading-none font-semibold tracking-tight tabular-nums text-[#F4F6FA]"
            />
            <span className="text-[11px] font-normal text-[#838C9E]">/100</span>
          </div>
        </div>
      </div>

      <div className="-mt-1 flex items-center gap-2 text-[11.5px]">
        <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-1.5 py-[1px] font-medium text-[#4C92D4]">
          Grade {grade}
        </span>
        <span className={delta < 0 ? "text-[#D16B74]" : "text-[#4C92D4]"}>
          {delta > 0 ? `+${delta}` : delta} pts (30d)
        </span>
      </div>
    </div>
  )
}

export function PostureTrendChart({ heightClass = "h-[172px]" }: { heightClass?: string }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(POSTURE_TREND.length - 1)
  const w = 520
  const h = 172
  const padL = 28
  const padR = 14
  const padT = 14
  const padB = 26

  const innerW = w - padL - padR
  const innerH = h - padT - padB

  const getX = (i: number) => padL + (i / (POSTURE_TREND.length - 1)) * innerW
  const getScoreY = (s: number) => padT + ((100 - s) / 45) * innerH
  const getExpY = (e: number) => padT + ((180 - e) / 100) * innerH

  const scorePath = POSTURE_TREND.map(
    (p, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getScoreY(p.score).toFixed(1)}`
  ).join(" ")

  const areaPath = `${scorePath} L ${getX(POSTURE_TREND.length - 1).toFixed(1)} ${
    padT + innerH
  } L ${getX(0).toFixed(1)} ${padT + innerH} Z`

  const expPath = POSTURE_TREND.map(
    (p, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getExpY(p.exposures).toFixed(1)}`
  ).join(" ")

  const activePoint = hoveredIdx !== null ? POSTURE_TREND[hoveredIdx] : null

  return (
    <div className="flex flex-col">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-[#BCC3D1]">
            <span className="h-[2.5px] w-3.5 rounded-full bg-[#5B7CFA]" />
            Security Score
          </span>
          <span className="flex items-center gap-1.5 text-[#BCC3D1]">
            <span className="h-[2.5px] w-3.5 rounded-full bg-[#D16B74]" />
            Active Exposures
          </span>
        </div>
        {activePoint && (
          <div className="text-[11px] tabular-nums text-[#98A0B2]">
            <span className="text-[#F2F5FA]">{activePoint.date}</span> · Score{" "}
            <span className="font-medium text-[#5B7CFA]">{activePoint.score}</span> · Exposures{" "}
            <span className="font-medium text-[#D16B74]">{activePoint.exposures}</span> · Shadow IT{" "}
            <span className="font-medium text-[#BCC3D1]">{activePoint.shadowAssets}</span>
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className={`${heightClass} w-full`}>
        <defs>
          <linearGradient id="postureArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4E78E8" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#161C2A" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[60, 70, 80, 90, 100].map((tick) => {
          const y = getScoreY(tick)
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#2A3144" strokeDasharray="3 3" />
              <text x={4} y={y + 3} fill="#7B8498" fontSize="9.5">
                {tick}
              </text>
            </g>
          )
        })}

        <path d={areaPath} fill="url(#postureArea)" />
        <path d={scorePath} fill="none" stroke="#5B7CFA" strokeWidth="2.2" strokeLinecap="round" />
        <path
          d={expPath}
          fill="none"
          stroke="#D16B74"
          strokeWidth="1.7"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />

        {POSTURE_TREND.map((p, i) => {
          const cx = getX(i)
          const cy = getScoreY(p.score)
          const isHov = hoveredIdx === i
          return (
            <g key={p.date}>
              {i % 2 === 0 && (
                <text x={cx} y={h - 6} textAnchor="middle" fill="#7B8498" fontSize="9.5">
                  {p.date}
                </text>
              )}
              {isHov && (
                <line x1={cx} y1={padT} x2={cx} y2={padT + innerH} stroke="#85A5C8" strokeOpacity="0.45" />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isHov ? 4.2 : 2.5}
                fill={isHov ? "#FFFFFF" : "#5B7CFA"}
                stroke="#212735"
                strokeWidth="1.5"
              />
              <rect
                x={cx - 18}
                y={padT}
                width={36}
                height={innerH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function AssetDonutChart() {
  const [selected, setSelected] = useState<string | null>(null)
  const total = ASSET_DISTRIBUTION.reduce((acc, item) => acc + item.count, 0)
  const radius = 56
  const circ = 2 * Math.PI * radius

  const segments = ASSET_DISTRIBUTION.reduce<
    Array<(typeof ASSET_DISTRIBUTION)[number] & { length: number; dashOffset: number }>
  >((acc, item) => {
    const prevLength = acc.reduce((sum, seg) => sum + seg.length, 0)
    const length = (item.count / total) * circ
    acc.push({ ...item, length, dashOffset: -prevLength })
    return acc
  }, [])

  const activeItem = ASSET_DISTRIBUTION.find((a) => a.label === selected)

  return (
    <div className="flex flex-col items-center gap-3 2xl:flex-row 2xl:gap-4">
      <div className="relative flex h-[104px] w-[104px] shrink-0 items-center justify-center 2xl:h-[124px] 2xl:w-[124px]">
        <svg viewBox="0 0 148 148" className="h-full w-full -rotate-90">
          {segments.map((seg) => {
            const isDim = selected !== null && selected !== seg.label
            return (
              <circle
                key={seg.label}
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={selected === seg.label ? 18 : 15}
                strokeDasharray={`${Math.max(0, seg.length - 2)} ${circ}`}
                strokeDashoffset={seg.dashOffset}
                opacity={isDim ? 0.35 : 1}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setSelected(seg.label)}
                onMouseLeave={() => setSelected(null)}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute flex flex-col items-center text-center">
          <span className="text-[18px] font-semibold tabular-nums text-[#F4F6FA] 2xl:text-[20px]">
            {(activeItem ? activeItem.count : total).toLocaleString()}
          </span>
          <span className="max-w-[72px] truncate text-[9.5px] text-[#838C9E]">
            {activeItem ? activeItem.label : "Total Assets"}
          </span>
        </div>
      </div>

      <div className="grid w-full flex-1 grid-cols-1 gap-1">
        {ASSET_DISTRIBUTION.map((item) => (
          <div
            key={item.label}
            onMouseEnter={() => setSelected(item.label)}
            onMouseLeave={() => setSelected(null)}
            className="flex cursor-pointer items-center justify-between gap-2 rounded-[4px] px-1.5 py-0.5 text-[11.5px] transition-colors hover:bg-white/[0.04]"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-[#BCC3D1]">{item.label}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2 tabular-nums">
              <span className="text-[10.5px] text-[#838C9E]">{item.shadowCount} shadow</span>
              <span className="font-medium text-[#EEF1F7]">{item.count.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DiscoveryVelocityChart() {
  const maxVal = 160
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-[11.5px] text-[#BCC3D1]">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#4E78E8]" /> Added
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#D16B74]" /> Shadow IT
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#3C4B6E]" /> Removed
        </span>
      </div>

      <div className="grid h-[146px] grid-cols-8 items-end gap-2.5 border-b border-[#2A3144] pb-2">
        {DISCOVERY_VELOCITY.map((wk) => (
          <div key={wk.week} className="group flex h-full flex-col items-center justify-end gap-1">
            <div className="flex h-[116px] w-full items-end justify-center gap-[3px]">
              <div
                title={`${wk.week}: +${wk.added} added`}
                className="w-[8px] rounded-t-[2px] bg-[#4E78E8] transition-opacity group-hover:opacity-90"
                style={{ height: `${(wk.added / maxVal) * 100}%` }}
              />
              <div
                title={`${wk.week}: ${wk.shadow} shadow IT`}
                className="w-[8px] rounded-t-[2px] bg-[#D16B74] transition-opacity group-hover:opacity-90"
                style={{ height: `${(wk.shadow / maxVal) * 100}%` }}
              />
              <div
                title={`${wk.week}: -${wk.removed} removed`}
                className="w-[8px] rounded-t-[2px] bg-[#3C4B6E] transition-opacity group-hover:opacity-90"
                style={{ height: `${(wk.removed / maxVal) * 100}%` }}
              />
            </div>
            <span className="text-[10px] text-[#838C9E]">{wk.week}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* Interactive Attack Surface Topology Graph */

interface TopoNode {
  id: string
  label: string
  sublabel: string
  x: number
  y: number
  kind: "seed" | "asset" | "cloud" | "finding"
  risk: "Critical" | "High" | "Clean"
}

const TOPO_NODES: TopoNode[] = [
  { id: "seed-1", label: "acme-fin.com", sublabel: "Root Seed · 1,642 assets", x: 110, y: 155, kind: "seed", risk: "Clean" },
  { id: "seed-2", label: "paybridge-eu.io", sublabel: "M&A Seed · 519 assets", x: 110, y: 295, kind: "seed", risk: "High" },
  { id: "ast-vpn", label: "vpn.eu.acme-fin.com", sublabel: "198.51.100.14 · PAN-OS 10.2", x: 335, y: 95, kind: "asset", risk: "Critical" },
  { id: "ast-api", label: "api-v1.acme-fin.com", sublabel: "34.231.19.77 · Kong/GraphQL", x: 335, y: 175, kind: "asset", risk: "High" },
  { id: "ast-jen", label: "jenkins-legacy", sublabel: "20.112.44.108 · Shadow IT", x: 335, y: 255, kind: "asset", risk: "Critical" },
  { id: "ast-db", label: "staging-db-02", sublabel: "54.212.88.41 · PostgreSQL 5432", x: 335, y: 335, kind: "asset", risk: "Critical" },
  { id: "cld-s3", label: "s3://acme-fin-kyc-dev", sublabel: "AWS us-east-1 · Public ListACL", x: 575, y: 135, kind: "cloud", risk: "Critical" },
  { id: "fnd-cve", label: "CVE-2024-3400", sublabel: "CVSS 10.0 · Lockbit Exploited", x: 575, y: 65, kind: "finding", risk: "Critical" },
  { id: "fnd-jen", label: "Exposed /script Console", sublabel: "CVE-2024-23897 · Unauthenticated", x: 575, y: 245, kind: "finding", risk: "Critical" },
  { id: "fnd-pg", label: "Open 5432/tcp DB", sublabel: "ALPHV Targeted · Shadow IT", x: 575, y: 335, kind: "finding", risk: "Critical" },
]

const TOPO_EDGES: Array<[string, string]> = [
  ["seed-1", "ast-vpn"],
  ["seed-1", "ast-api"],
  ["seed-1", "ast-jen"],
  ["seed-2", "ast-db"],
  ["seed-2", "ast-jen"],
  ["ast-vpn", "fnd-cve"],
  ["ast-api", "cld-s3"],
  ["ast-jen", "fnd-jen"],
  ["ast-db", "fnd-pg"],
]

export function TopologyGraphView() {
  const [selectedId, setSelectedId] = useState<string>("ast-vpn")
  const selectedNode = TOPO_NODES.find((n) => n.id === selectedId) ?? TOPO_NODES[0]

  const riskColor = (r: TopoNode["risk"]) =>
    r === "Critical" ? "#D16B74" : r === "High" ? "#D98E54" : "#4C92D4"

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_290px]">
      <div className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
        <div className="mb-3 flex items-center justify-between text-[12px] text-[#98A0B2]">
          <span>External Perimeter Dependency Graph (Click node to inspect)</span>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#4C92D4]" /> Clean
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#D98E54]" /> High
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#D16B74]" /> Critical
            </span>
          </div>
        </div>

        <svg viewBox="0 0 700 390" className="h-[360px] w-full rounded-[4px] bg-[#161C2A]">
          {TOPO_EDGES.map(([fromId, toId]) => {
            const a = TOPO_NODES.find((n) => n.id === fromId)
            const b = TOPO_NODES.find((n) => n.id === toId)
            if (!a || !b) return null
            const active = selectedId === a.id || selectedId === b.id
            return (
              <path
                key={`${fromId}-${toId}`}
                d={`M ${a.x + 56} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x - 56} ${b.y}`}
                fill="none"
                stroke={active ? "#85A5C8" : "#2D364D"}
                strokeWidth={active ? 2 : 1.3}
              />
            )
          })}

          {TOPO_NODES.map((node) => {
            const isSelected = node.id === selectedId
            const stroke = riskColor(node.risk)
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
              >
                <rect
                  x={node.x - 74}
                  y={node.y - 22}
                  width={148}
                  height={44}
                  rx={5}
                  fill={isSelected ? "#2C3447" : "#212735"}
                  stroke={isSelected ? "#85A5C8" : stroke}
                  strokeWidth={isSelected ? 1.8 : 1}
                />
                <circle cx={node.x - 60} cy={node.y} r={4} fill={stroke} />
                <text x={node.x - 50} y={node.y - 3} fill="#F2F5FA" fontSize="10.5" fontWeight="600">
                  {node.label}
                </text>
                <text x={node.x - 50} y={node.y + 11} fill="#8E98AB" fontSize="8.3">
                  {node.sublabel.slice(0, 24)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
        <div className="text-[11px] tracking-wider text-[#838C9E] uppercase">Node Inspector</div>
        <h3 className="mt-1.5 text-[16px] font-medium text-[#F4F6FA]">{selectedNode.label}</h3>
        <p className="mt-1 text-[12px] text-[#98A0B2]">{selectedNode.sublabel}</p>

        <div className="mt-4 space-y-2.5 border-t border-white/[0.06] pt-3 text-[12px]">
          <div className="flex justify-between">
            <span className="text-[#838C9E]">Node Layer</span>
            <span className="font-medium capitalize text-[#EEF1F7]">{selectedNode.kind}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#838C9E]">Risk State</span>
            <span
              className="rounded-[3px] px-2 py-[1px] text-[11px] font-medium"
              style={{
                backgroundColor: selectedNode.risk === "Critical" ? "#2D1D26" : "#132238",
                color: riskColor(selectedNode.risk),
              }}
            >
              {selectedNode.risk}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#838C9E]">Connected Edges</span>
            <span className="font-medium text-[#EEF1F7]">
              {TOPO_EDGES.filter(([a, b]) => a === selectedNode.id || b === selectedNode.id).length}
            </span>
          </div>
        </div>

        <div className="mt-4">
          <div className="text-[11.5px] text-[#838C9E]">Attack Path Exposure</div>
          <div className="mt-2 h-[3px] w-full rounded-full bg-gradient-to-r from-[#1E2D4C] via-[#4458B8] to-[#B56183]" />
        </div>
      </div>
    </div>
  )
}
