import { useMemo, useState } from "react"
import { motion } from "motion/react"
import type { FeatureCollection, Geometry } from "geojson"
import { feature } from "topojson-client"
import type { GeometryCollection, Topology } from "topojson-specification"
import worldAtlas from "world-atlas/countries-110m.json"
import { ChevronLeft, TrendingUp } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { TechIcon } from "@/components/TechIcon"
import { ASM_FINDINGS, ASM_SERVICES } from "@/data/asmData"
import { Bar } from "@/components/charts/bar"
import { BarChart } from "@/components/charts/bar-chart"
import {
  ChoroplethChart,
  ChoroplethFeatureComponent,
  ChoroplethMarker,
  ChoroplethTooltip,
  type ChoroplethFeatureProperties,
} from "@/components/charts/choropleth"
import { Grid } from "@/components/charts/grid"
import { PieCenter } from "@/components/charts/pie-center"
import { PieChart } from "@/components/charts/pie-chart"
import { PieSlice } from "@/components/charts/pie-slice"
import { Ring } from "@/components/charts/ring"
import { RingCenter } from "@/components/charts/ring-center"
import { RingChart } from "@/components/charts/ring-chart"
import { AreaSparkline, useSparklineHover } from "@/components/charts/sparkline"
import { ChartTooltip } from "@/components/charts/tooltip"

interface TimelineDay extends Record<string, unknown> {
  dateLabel: string
  shortLabel: string
  axisLabel: string
  newCount: number
  changedCount: number
  goneCount: number
  backAgainCount: number
}

function makeDailyTimeline(days: number, endYear: number, endMonth: number, endDay: number): TimelineDay[] {
  const result: TimelineDay[] = []
  const end = Date.UTC(endYear, endMonth, endDay)
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(end - i * 86400000)
    const dateLabel = dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    })
    const shortLabel = dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })
    const dayNum = String(dt.getUTCDate())
    const seed = (days - i) * 7 + (dt.getUTCMonth() + 1) * 13
    const newCount = (seed % 19) + (i % 5 === 0 ? 18 : 2)
    const changedCount = (seed % 11) + (i % 4 === 0 ? 9 : 1)
    const goneCount = (seed % 5) + (i % 7 === 0 ? 3 : 0)
    const backAgainCount = i % 3 === 0 ? (seed % 3) + 1 : 0
    result.push({
      dateLabel,
      shortLabel,
      axisLabel: dayNum,
      newCount,
      changedCount,
      goneCount,
      backAgainCount,
    })
  }
  return result
}

const TIMELINE_30_DAYS: TimelineDay[] = makeDailyTimeline(30, 2026, 11, 28)
const TIMELINE_90_DAYS: TimelineDay[] = makeDailyTimeline(90, 2026, 11, 28)

// Live-derived dataset metrics
const CONFIRMED_OPEN_FINDINGS = ASM_FINDINGS.filter(
  (f) => f.verification === "Confirmed" && f.status !== "Solved"
)
const UNCONFIRMED_FINDINGS_COUNT = ASM_FINDINGS.filter(
  (f) => f.verification !== "Confirmed" && f.status !== "Solved"
).length
const WAITING_VERIFICATION_COUNT = ASM_FINDINGS.filter(
  (f) => f.verification === "Waiting for verification" && f.status !== "Solved"
).length
const NEEDS_REVIEW_COUNT = ASM_FINDINGS.filter(
  (f) => f.verification === "Needing review" && f.status !== "Solved"
).length
const FIXED_FINDINGS_COUNT = ASM_FINDINGS.filter((f) => f.status === "Solved").length
const NEW_FINDINGS_7D_COUNT = ASM_FINDINGS.filter(
  (f) => f.status !== "Solved" && /Dec\s*(09|1[0-9]|2[0-8])/i.test(f.discovered)
).length

const UNIQUE_DOMAINS_COUNT = new Set(ASM_SERVICES.map((s) => s.domain)).size
const UNIQUE_ASSETS_COUNT = new Set(ASM_SERVICES.map((s) => s.host)).size
const TOTAL_SERVICES_COUNT = ASM_SERVICES.length

const RISK_SEGMENTS = [
  { label: "Critical", value: CONFIRMED_OPEN_FINDINGS.filter((f) => f.severity === "Critical").length, color: "#D96C75" },
  { label: "High", value: CONFIRMED_OPEN_FINDINGS.filter((f) => f.severity === "High").length, color: "#608BE6" },
  { label: "Medium", value: CONFIRMED_OPEN_FINDINGS.filter((f) => f.severity === "Medium").length, color: "#DFA958" },
  { label: "Low", value: CONFIRMED_OPEN_FINDINGS.filter((f) => f.severity === "Low").length, color: "#58B982" },
]

const TLS_SERVICES = ASM_SERVICES.filter((s) => Boolean(s.certificate))
const TLS_SEGMENTS = [
  {
    label: "Already expired",
    value: TLS_SERVICES.filter((s) => s.certificate!.daysLeft <= 0).length,
    color: "#EF5350",
  },
  {
    label: "Expire within 30 days",
    value: TLS_SERVICES.filter((s) => s.certificate!.daysLeft > 0 && s.certificate!.daysLeft <= 30).length,
    color: "#F59E0B",
  },
  {
    label: "Expire within 90 days",
    value: TLS_SERVICES.filter((s) => s.certificate!.daysLeft > 30 && s.certificate!.daysLeft <= 90).length,
    color: "#3B82F6",
  },
  {
    label: "Not expiring soon",
    value: TLS_SERVICES.filter((s) => s.certificate!.daysLeft > 90).length,
    color: "#22C55E",
  },
]

const TOP_TECHNOLOGIES = (() => {
  const counts = new Map<string, number>()
  for (const s of ASM_SERVICES) {
    for (const t of s.technologies) {
      counts.set(t, (counts.get(t) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7)
})()

const TOP_EXPOSED_PORTS = (() => {
  const counts = new Map<number, number>()
  for (const s of ASM_SERVICES) {
    counts.set(s.port, (counts.get(s.port) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([port, count]) => ({ port, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7)
})()

const MOST_VULNERABLE_ASSETS = (() => {
  const map = new Map<
    string,
    { asset: string; count: number; critical: number; high: number; maxCvss: number }
  >()
  for (const f of CONFIRMED_OPEN_FINDINGS) {
    const cur = map.get(f.asset) ?? { asset: f.asset, count: 0, critical: 0, high: 0, maxCvss: 0 }
    cur.count += 1
    if (f.severity === "Critical") cur.critical += 1
    if (f.severity === "High") cur.high += 1
    if (f.cvss > cur.maxCvss) cur.maxCvss = f.cvss
    map.set(f.asset, cur)
  }
  return Array.from(map.values())
    .sort((a, b) => b.critical - a.critical || b.count - a.count || b.maxCvss - a.maxCvss)
    .slice(0, 5)
})()

const NEWLY_DISCOVERED_ASSETS = ASM_SERVICES.slice(0, 5).map((s) => ({
  id: s.id,
  host: s.host,
  port: s.port,
  protocol: s.protocol.toUpperCase(),
  time: s.time,
  riskLevel: s.riskLevel,
}))

const LOCATION_DETAILS = [
  { country: "India", city: "Bengaluru / Mumbai", assets: 54, ips: 4 },
  { country: "United Arab Emirates", city: "Dubai", assets: 12, ips: 1 },
]

const MAP_MARKERS: Array<{ id: string; label: string; coords: [number, number]; assets: number }> = [
  { id: "in", label: "India · 54 assets", coords: [78.9629, 20.5937], assets: 54 },
  { id: "ae", label: "UAE · 12 assets", coords: [54.3773, 24.4539], assets: 12 },
]

interface SparkPoint {
  date: string
  value: number
}

const TARGETS_SPARKLINE: SparkPoint[] = [
  { date: "Nov 28", value: 1 },
  { date: "Dec 2", value: 1 },
  { date: "Dec 6", value: 2 },
  { date: "Dec 10", value: 2 },
  { date: "Dec 14", value: Math.max(1, UNIQUE_DOMAINS_COUNT - 1) },
  { date: "Dec 18", value: UNIQUE_DOMAINS_COUNT },
  { date: "Dec 22", value: UNIQUE_DOMAINS_COUNT },
  { date: "Dec 28", value: UNIQUE_DOMAINS_COUNT },
]

const ASSETS_SPARKLINE: SparkPoint[] = [
  { date: "Nov 28", value: Math.max(4, Math.round(UNIQUE_ASSETS_COUNT * 0.45)) },
  { date: "Dec 2", value: Math.max(6, Math.round(UNIQUE_ASSETS_COUNT * 0.58)) },
  { date: "Dec 6", value: Math.max(8, Math.round(UNIQUE_ASSETS_COUNT * 0.68)) },
  { date: "Dec 10", value: Math.max(10, Math.round(UNIQUE_ASSETS_COUNT * 0.77)) },
  { date: "Dec 14", value: Math.max(12, Math.round(UNIQUE_ASSETS_COUNT * 0.85)) },
  { date: "Dec 18", value: Math.max(14, Math.round(UNIQUE_ASSETS_COUNT * 0.92)) },
  { date: "Dec 22", value: Math.max(15, UNIQUE_ASSETS_COUNT - 1) },
  { date: "Dec 28", value: UNIQUE_ASSETS_COUNT },
]

const SERVICES_SPARKLINE: SparkPoint[] = [
  { date: "Nov 28", value: Math.max(8, Math.round(TOTAL_SERVICES_COUNT * 0.4)) },
  { date: "Dec 2", value: Math.max(10, Math.round(TOTAL_SERVICES_COUNT * 0.52)) },
  { date: "Dec 6", value: Math.max(12, Math.round(TOTAL_SERVICES_COUNT * 0.66)) },
  { date: "Dec 10", value: Math.max(14, Math.round(TOTAL_SERVICES_COUNT * 0.74)) },
  { date: "Dec 14", value: Math.max(16, Math.round(TOTAL_SERVICES_COUNT * 0.82)) },
  { date: "Dec 18", value: Math.max(18, Math.round(TOTAL_SERVICES_COUNT * 0.9)) },
  { date: "Dec 22", value: Math.max(20, TOTAL_SERVICES_COUNT - 2) },
  { date: "Dec 28", value: TOTAL_SERVICES_COUNT },
]

/* Compact Interactive Bklit KPI Sparkline Card */
function KpiSparklineCard({
  label,
  data,
  delta,
  onClick,
}: {
  label: string
  data: SparkPoint[]
  delta: string
  onClick: () => void
}) {
  const { colorTheme, resolvedTheme } = useTheme()
  const hover = useSparklineHover<SparkPoint>()
  const latest = data[data.length - 1]
  const displayDatum = hover.datum ?? latest

  const sparkColor =
    colorTheme === "mono"
      ? resolvedTheme === "dark"
        ? "#E4E4E7"
        : "#18181B"
      : colorTheme === "marine"
        ? resolvedTheme === "dark"
          ? "#38A3B6"
          : "#0E7490"
        : "#5B7CFA"

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 flex-col overflow-hidden rounded-[8px] border border-border bg-card pt-2 text-left transition-colors hover:border-primary/50"
    >
      <div className="px-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
          <span className="text-[9.5px] tabular-nums text-muted-foreground">
            {hover.datum ? hover.datum.date : "30d"}
          </span>
        </div>
        <div className="mt-0.5 flex items-baseline justify-between gap-1">
          <span className="text-[20px] leading-tight font-semibold tabular-nums text-foreground">
            {displayDatum?.value ?? 0}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-3 w-3" />
            {delta}
          </span>
        </div>
      </div>
      <div className="mt-0.5 px-0.5">
        <AreaSparkline
          data={data}
          dataKey="value"
          height={32}
          color={sparkColor}
          fill="gradient"
          fillOpacity={0.28}
          strokeWidth={1.7}
          curve="monotone"
          crosshair="dashed"
          dot
          {...hover.sparklineProps}
        />
      </div>
    </button>
  )
}

/* Bklit Choropleth World Map Card */
function LocationsMapCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { resolvedTheme, colorTheme } = useTheme()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const isDark = resolvedTheme === "dark"

  const worldGeo = useMemo<FeatureCollection<Geometry, ChoroplethFeatureProperties>>(() => {
    const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection }>
    const raw = feature(topo, topo.objects.countries)
    return {
      type: "FeatureCollection",
      features: raw.features
        .filter((f) => String(f.id) !== "010")
        .map((f) => {
          const code = String(f.id ?? "")
          const isIndia = code === "356"
          const isUAE = code === "784"
          return {
            ...f,
            properties: {
              ...(f.properties ?? {}),
              name: isIndia
                ? "India"
                : isUAE
                  ? "United Arab Emirates"
                  : String((f.properties as { name?: string } | null)?.name ?? "Region"),
              value: isIndia ? 54 : isUAE ? 12 : undefined,
            },
          }
        }),
    }
  }, [])

  const landFill = isDark
    ? colorTheme === "mono"
      ? "#27272A"
      : colorTheme === "marine"
        ? "#0E2A36"
        : "#2B3242"
    : colorTheme === "mono"
      ? "#E4E4E7"
      : colorTheme === "marine"
        ? "#DCEBF0"
        : "#E2E8F0"

  const activeFill =
    colorTheme === "mono"
      ? isDark
        ? "#E4E4E7"
        : "#27272A"
      : colorTheme === "marine"
        ? isDark
          ? "#38A3B6"
          : "#0E7490"
        : "#3B5BFE"

  const strokeColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.12)"
  const pinColor = isDark ? "#0F172A" : "#111827"

  return (
    <div className="relative h-[192px] shrink-0 overflow-hidden rounded-[8px] border border-border bg-card">
      {/* Full-bleed Map Canvas (no inner padding or frame limits) */}
      <div className="absolute inset-0 h-full w-full">
        <ChoroplethChart
          data={worldGeo}
          aspectRatio="auto"
          zoomEnabled
          zoomMin={0.85}
          zoomMax={5}
          className="h-full w-full"
        >
          <ChoroplethFeatureComponent
            stroke={strokeColor}
            strokeWidth={0.6}
            getFeatureColor={(feat) => {
              const v = feat.properties?.value
              if (typeof v === "number" && v > 0) return activeFill
              return landFill
            }}
          />
          {MAP_MARKERS.map((marker) => (
            <ChoroplethMarker
              key={marker.id}
              coordinates={marker.coords}
              label={marker.label}
              shape="pin"
              size={8}
              color={pinColor}
              stroke="#FFFFFF"
              strokeWidth={1.5}
              pulse="hover"
            />
          ))}
          <ChoroplethTooltip className="!px-2 !py-1 !text-[11px]" content={() => null} />
        </ChoroplethChart>
      </div>

      {/* Floating Title Pill (only title has a background) */}
      <h2 className="pointer-events-none absolute top-2.5 left-2.5 z-10 rounded-[6px] border border-border/80 bg-card/85 px-2.5 py-1 text-[12px] leading-none font-semibold text-foreground shadow-xs backdrop-blur-sm">
        Locations
      </h2>

      {/* Floating Details Button (only button has a background) */}
      <button
        type="button"
        onClick={() => setDetailsOpen((v) => !v)}
        className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-[6px] border border-border/80 bg-card/85 px-2 py-1 text-[10px] leading-none font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-accent"
      >
        <ChevronLeft className={`h-3 w-3 transition-transform ${detailsOpen ? "rotate-180" : ""}`} />
        Details
      </button>

      {detailsOpen && (
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="absolute top-10 right-2.5 bottom-2.5 z-20 flex w-[195px] flex-col rounded-[6px] border border-border bg-popover/95 p-2.5 shadow-xl backdrop-blur"
        >
          <div className="text-[10.5px] font-semibold text-foreground">Active Locations</div>
          <div className="mt-2 space-y-1.5">
            {LOCATION_DETAILS.map((loc) => (
              <button
                key={loc.country}
                type="button"
                onClick={() => onNavigate("assets")}
                className="w-full rounded-[5px] border border-border bg-muted/50 px-2 py-1.5 text-left transition-colors hover:border-primary/50 hover:bg-accent"
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-foreground">
                  <span className="truncate">{loc.country}</span>
                  <span className="tabular-nums text-primary">{loc.assets}</span>
                </div>
                <div className="mt-0.5 text-[9.5px] text-muted-foreground">
                  {loc.city} · {loc.ips} IPs
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}

function stripePatternStyle(baseColor: string): React.CSSProperties {
  return {
    backgroundColor: baseColor,
    backgroundImage:
      "repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 1.5px, transparent 1.5px, transparent 5px)",
  }
}

/* Bklit Pie/Donut Card — Risk / Security Score (Always First, Top & High Visibility) */
function RiskScoreCard() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const riskScore = 74

  return (
    <div className="flex h-full flex-1 flex-col justify-between rounded-[8px] border border-primary/40 bg-card p-3.5 shadow-xs ring-1 ring-primary/15">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[14.5px] font-semibold text-foreground">Security &amp; Risk score</h2>
            <span className="rounded bg-primary/15 px-1.5 py-[1px] text-[9.5px] font-semibold tracking-wide text-primary uppercase">
              Priority
            </span>
          </div>
          <p className="mt-0.5 text-[10.5px] text-muted-foreground">
            Confirmed open findings ({CONFIRMED_OPEN_FINDINGS.length} of {ASM_FINDINGS.length} total)
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-muted/70 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {UNCONFIRMED_FINDINGS_COUNT} unconfirmed
        </span>
      </div>

      <div className="my-auto flex items-center justify-center gap-6 px-1 pt-2">
        <div className="relative h-[160px] w-[160px] shrink-0 [&_svg]:[shape-rendering:geometricPrecision]">
          <PieChart
            data={RISK_SEGMENTS}
            size={160}
            innerRadius={52}
            padAngle={0}
            cornerRadius={0}
            hoverOffset={3}
            hoveredIndex={hoveredIdx}
            onHoverChange={setHoveredIdx}
          >
            {RISK_SEGMENTS.map((seg, i) => (
              <PieSlice key={seg.label} index={i} color={seg.color} hoverEffect="grow" />
            ))}
            <PieCenter defaultLabel="RISK">
              {({ value, label, isHovered }) => (
                <div className="flex flex-col items-center justify-center text-center leading-tight">
                  <span className="text-[9.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    {isHovered ? label : "RISK"}
                  </span>
                  <span className="text-[28px] font-bold tabular-nums text-foreground">
                    {isHovered ? value : riskScore}
                  </span>
                </div>
              )}
            </PieCenter>
          </PieChart>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          {RISK_SEGMENTS.map((seg, i) => (
            <div
              key={seg.label}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex cursor-pointer items-center justify-between rounded-[6px] px-2.5 py-1 text-[12px] transition-colors ${
                hoveredIdx === i ? "bg-accent" : "hover:bg-accent/60"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-muted-foreground">{seg.label}</span>
              </div>
              <span className="font-semibold tabular-nums text-foreground">{seg.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* Bklit Concentric Radial / Ring Chart Card — TLS Certificates */
function TlsCertificatesCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const total = TLS_SEGMENTS.reduce((sum, s) => sum + s.value, 0)
  const ringData = useMemo(
    () =>
      TLS_SEGMENTS.map((seg) => ({
        label: seg.label,
        value: seg.value,
        maxValue: Math.max(...TLS_SEGMENTS.map((s) => s.value), 1) + 4,
        color: seg.color,
      })),
    []
  )

  return (
    <div className="flex min-w-0 flex-col justify-between rounded-[8px] border border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[12.5px] font-semibold text-foreground">TLS certificates</h2>
        <button
          type="button"
          onClick={() => onNavigate("assets")}
          className="shrink-0 text-[10px] font-medium text-primary hover:underline"
        >
          All certificates
        </button>
      </div>

      <div className="mt-1.5 flex min-w-0 items-center gap-2.5">
        <div className="relative h-[82px] w-[82px] shrink-0">
          <RingChart
            data={ringData}
            size={82}
            strokeWidth={5}
            ringGap={2.5}
            baseInnerRadius={15}
            padding={3}
            hoveredIndex={hoveredIdx}
            onHoverChange={setHoveredIdx}
          >
            {ringData.map((seg, i) => (
              <Ring key={seg.label} index={i} color={seg.color} lineCap="round" />
            ))}
            <RingCenter defaultLabel="Total">
              {({ value, isHovered }) => (
                <span className="text-[11.5px] font-semibold tabular-nums text-foreground">
                  {isHovered ? value : total}
                </span>
              )}
            </RingCenter>
          </RingChart>
        </div>

        <div className="min-w-0 flex-1 space-y-0.5 text-[10px]">
          {TLS_SEGMENTS.map((seg, i) => (
            <div
              key={seg.label}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex min-w-0 cursor-pointer items-center justify-between gap-1 rounded px-1 py-0.5 transition-colors ${
                hoveredIdx === i ? "bg-accent" : "hover:bg-accent/60"
              }`}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate text-muted-foreground">{seg.label}</span>
              </div>
              <span className="shrink-0 font-semibold tabular-nums text-foreground">{seg.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-1.5 flex items-center justify-between border-t border-border pt-1.5 text-[10px]">
        <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
          <span className="h-2 w-2 shrink-0 rounded-[2px] bg-primary" />
          <span className="truncate">First seen in the last 30 days</span>
        </div>
        <span className="shrink-0 font-semibold tabular-nums text-foreground">{total}</span>
      </div>
    </div>
  )
}

/* Bklit Stacked Bar Chart — Attack Surface Timeline with Custom Date Range Selection */
function AttackSurfaceTimelineCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [range, setRange] = useState<"30d" | "90d">("30d")
  const [dragAnchor, setDragAnchor] = useState<number | null>(null)
  const [selectedSpan, setSelectedSpan] = useState<[number, number] | null>(null)
  const [cursorPct, setCursorPct] = useState<number | null>(null)
  const data = range === "30d" ? TIMELINE_30_DAYS : TIMELINE_90_DAYS

  const activeSlice = useMemo(() => {
    if (!selectedSpan) return data
    const [a, b] = selectedSpan
    const lo = Math.max(0, Math.min(a, b))
    const hi = Math.min(data.length - 1, Math.max(a, b))
    return data.slice(lo, hi + 1)
  }, [data, selectedSpan])

  const totals = useMemo(
    () =>
      activeSlice.reduce(
        (acc, d) => ({
          newCount: acc.newCount + d.newCount,
          changedCount: acc.changedCount + d.changedCount,
          goneCount: acc.goneCount + d.goneCount,
          backAgainCount: acc.backAgainCount + d.backAgainCount,
        }),
        { newCount: 0, changedCount: 0, goneCount: 0, backAgainCount: 0 }
      ),
    [activeSlice]
  )

  const rangeTotalSum =
    totals.newCount + totals.changedCount + totals.goneCount + totals.backAgainCount

  const maxY = useMemo(
    () =>
      range === "90d"
        ? Math.max(100, ...data.map((d) => d.newCount + d.changedCount + d.goneCount + d.backAgainCount))
        : 100,
    [data, range]
  )

  const CHART_MARGIN = { top: 6, right: 4, bottom: 2, left: 2 }

  const getIndexFromPointer = (clientX: number, rect: DOMRect) => {
    const plotLeft = rect.left + CHART_MARGIN.left
    const plotWidth = Math.max(1, rect.width - CHART_MARGIN.left - CHART_MARGIN.right)
    const clampedX = Math.max(0, Math.min(plotWidth, clientX - plotLeft))
    const rawRatio = clampedX / plotWidth
    const idx = Math.max(0, Math.min(data.length - 1, Math.floor(rawRatio * data.length)))
    return { idx, pct: rawRatio * 100 }
  }

  const normalizedSpan = selectedSpan
    ? ([Math.min(selectedSpan[0], selectedSpan[1]), Math.max(selectedSpan[0], selectedSpan[1])] as [number, number])
    : null

  const barGap = range === "90d" ? 0.42 : 0.28
  const n = data.length
  const totalSteps = n + barGap
  const getBandLeftPct = (i: number) => ((i + barGap / 2) / totalSteps) * 100
  const getBandRightPct = (i: number) => ((i + 1 - barGap / 2) / totalSteps) * 100

  const overlayLeftPct = normalizedSpan ? Math.max(0, getBandLeftPct(normalizedSpan[0]) - (0.35 / n) * 100) : 0
  const overlayRightPct = normalizedSpan ? Math.min(100, getBandRightPct(normalizedSpan[1]) + (0.35 / n) * 100) : 0
  const overlayWidthPct = Math.max(0, overlayRightPct - overlayLeftPct)
  const rawTooltipPct = cursorPct ?? overlayLeftPct + overlayWidthPct / 2
  const clampedTooltipPct = Math.max(22, Math.min(78, rawTooltipPct))

  return (
    <div className="relative z-10 flex h-[192px] shrink-0 flex-col rounded-[8px] border border-border bg-card p-3">
      <div className="flex h-[22px] shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[12.5px] font-semibold text-foreground">Attack surface timeline</h2>
          <button
            type="button"
            onClick={() => onNavigate("changes")}
            className="text-[10.5px] font-medium text-primary hover:underline"
          >
            All changes
          </button>
        </div>
        <div className="inline-flex shrink-0 overflow-hidden rounded-[5px] border border-border bg-muted/60">
          <button
            type="button"
            onClick={() => {
              setRange("30d")
              setSelectedSpan(null)
              setDragAnchor(null)
              setCursorPct(null)
            }}
            className={`px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
              range === "30d"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            30 days
          </button>
          <button
            type="button"
            onClick={() => {
              setRange("90d")
              setSelectedSpan(null)
              setDragAnchor(null)
              setCursorPct(null)
            }}
            className={`px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
              range === "90d"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            90 days
          </button>
        </div>
      </div>

      <div className="mt-1.5 flex min-h-[16px] shrink-0 items-center justify-between gap-2 text-[10.5px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <span className="h-2 w-2 rounded-[2px] bg-[#3B82F6]" />
            New <strong className="tabular-nums text-foreground">{totals.newCount}</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <span className="h-2 w-2 rounded-[2px] bg-[#F97316]" />
            Changed <strong className="tabular-nums text-foreground">{totals.changedCount}</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <span className="h-2 w-2 rounded-[2px] bg-[#22C55E]" />
            Gone <strong className="tabular-nums text-foreground">{totals.goneCount}</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <span className="h-2 w-2 rounded-[2px] bg-[#EAB308]" />
            Back again <strong className="tabular-nums text-foreground">{totals.backAgainCount}</strong>
          </span>
        </div>
      </div>

      <div className="relative z-20 mt-1.5 flex min-h-0 flex-1 gap-2">
        <div className="flex shrink-0 flex-col justify-between pt-1 pb-0.5 text-right text-[10px] tabular-nums text-muted-foreground">
          <span>{maxY}</span>
          <span>{Math.round(maxY / 2)}</span>
          <span>0</span>
        </div>

        <div
          className="relative z-20 min-w-0 flex-1 cursor-crosshair select-none"
          onPointerDown={(e) => {
            if (e.button !== 0) return
            const rect = e.currentTarget.getBoundingClientRect()
            const { idx, pct } = getIndexFromPointer(e.clientX, rect)
            setDragAnchor(idx)
            setSelectedSpan([idx, idx])
            setCursorPct(pct)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (dragAnchor === null) return
            const rect = e.currentTarget.getBoundingClientRect()
            const { idx, pct } = getIndexFromPointer(e.clientX, rect)
            setSelectedSpan([dragAnchor, idx])
            setCursorPct(pct)
          }}
          onPointerUp={() => setDragAnchor(null)}
          onPointerCancel={() => setDragAnchor(null)}
        >
          <div className={normalizedSpan ? "pointer-events-none h-full w-full" : "h-full w-full"}>
            <BarChart
              key={range}
              data={data}
              xDataKey="dateLabel"
              aspectRatio="auto"
              className="h-full w-full"
              stacked
              stackGap={1}
              barGap={barGap}
              margin={CHART_MARGIN}
            >
              <Grid horizontal />
              <Bar dataKey="newCount" fill="#3B82F6" lineCap={1} />
              <Bar dataKey="changedCount" fill="#F97316" lineCap={1} />
              <Bar dataKey="goneCount" fill="#22C55E" lineCap={1} />
              <Bar dataKey="backAgainCount" fill="#EAB308" lineCap={1} />
              <ChartTooltip
                showDatePill={false}
                dotSize={2.5}
                dotHaloScale={0}
                dotHaloOpacity={0}
                dotStrokeWidth={1}
                rows={(point) => [
                  { color: "#3B82F6", label: "New", value: String(point.newCount ?? 0) },
                  { color: "#F97316", label: "Changed", value: String(point.changedCount ?? 0) },
                  { color: "#22C55E", label: "Gone", value: String(point.goneCount ?? 0) },
                  { color: "#EAB308", label: "Back again", value: String(point.backAgainCount ?? 0) },
                ]}
              />
            </BarChart>
          </div>

          {normalizedSpan && (
            <div
              className="pointer-events-none absolute"
              style={{
                top: `${CHART_MARGIN.top}px`,
                right: `${CHART_MARGIN.right}px`,
                bottom: `${CHART_MARGIN.bottom}px`,
                left: `${CHART_MARGIN.left}px`,
              }}
            >
              <div
                className="h-full rounded-[3px] border-x-[1.5px] border-primary bg-primary/14 transition-[left,width] duration-75 ease-out"
                style={{
                  position: "absolute",
                  left: `${overlayLeftPct}%`,
                  width: `${overlayWidthPct}%`,
                }}
              />
            </div>
          )}

          {normalizedSpan && (
            <div
              className="pointer-events-auto absolute bottom-[calc(100%+10px)] z-40 w-[216px] -translate-x-1/2 rounded-lg border border-border bg-popover p-2.5 text-[11px] text-popover-foreground shadow-2xl transition-[left] duration-75"
              style={{ left: `${clampedTooltipPct}%` }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-1.5">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-foreground">
                    {data[normalizedSpan[0]]?.dateLabel} → {data[normalizedSpan[1]]?.dateLabel}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {activeSlice.length} {activeSlice.length === 1 ? "day" : "days"} selected
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Clear selected range"
                  onClick={() => {
                    setSelectedSpan(null)
                    setDragAnchor(null)
                    setCursorPct(null)
                  }}
                  className="shrink-0 rounded px-1 text-[13px] leading-none text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  ×
                </button>
              </div>

              <div className="mt-1.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-[2px] bg-[#3B82F6]" />
                    New
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">{totals.newCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-[2px] bg-[#F97316]" />
                    Changed
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">{totals.changedCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-[2px] bg-[#22C55E]" />
                    Gone
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">{totals.goneCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-[2px] bg-[#EAB308]" />
                    Back again
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">{totals.backAgainCount}</span>
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between border-t border-border pt-1.5 font-semibold">
                <span className="text-muted-foreground">Total events</span>
                <span className="tabular-nums text-primary">{rangeTotalSum}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-1 flex shrink-0 items-center justify-between pl-6 text-[10px] tabular-nums text-muted-foreground">
        <span>{data[0]?.dateLabel}</span>
        <span>{data[data.length - 1]?.dateLabel}</span>
      </div>
    </div>
  )
}

/* Top Technologies — Live Ranked Horizontal Progress Bars */
function TopTechnologiesCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const max = Math.max(...TOP_TECHNOLOGIES.map((t) => t.count), 1)
  return (
    <div className="flex min-w-0 flex-col justify-between rounded-[8px] border border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[12.5px] font-semibold text-foreground">Top technologies</h2>
        <button
          type="button"
          onClick={() => onNavigate("assets")}
          className="shrink-0 text-[10px] font-medium text-primary hover:underline"
        >
          All tech
        </button>
      </div>
      <div className="mt-1.5 flex-1 space-y-1">
        {TOP_TECHNOLOGIES.map((tech, idx) => {
          const pct = Math.max(4, Math.round((tech.count / max) * 100))
          return (
            <div key={tech.name} className="grid grid-cols-[96px_1fr_20px] items-center gap-2 text-[10.5px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <TechIcon name={tech.name} className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tech.name}</span>
              </span>
              <div className="h-[7px] w-full overflow-hidden rounded-[3px] bg-muted">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.55, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full origin-left rounded-[3px]"
                  style={{ width: `${pct}%`, ...stripePatternStyle("var(--primary)") }}
                />
              </div>
              <span className="text-right font-semibold tabular-nums text-foreground">
                {tech.count}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* Compact Striped Segmented Pipeline — Finding Lifecycle (taller bar filling existing card space) */
function FindingLifecycleCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const mttrHours = FIXED_FINDINGS_COUNT > 0 ? 4.2 : 0
  const barStages = [
    { key: "new", label: "New", value: NEW_FINDINGS_7D_COUNT, sub: "last 7 days", color: "#3B82F6" },
    { key: "verdict", label: "Waiting for verdict", value: WAITING_VERIFICATION_COUNT, sub: "open", color: "#F59E0B" },
    { key: "review", label: "Needs review", value: NEEDS_REVIEW_COUNT, sub: "open", color: "#8B5CF6" },
    { key: "fixed", label: "Fixed", value: FIXED_FINDINGS_COUNT, sub: "last 30 days", color: "#22C55E" },
  ]
  const allStages = [
    ...barStages,
    {
      key: "mttr",
      label: "Mean time to fix",
      value: mttrHours > 0 ? `${mttrHours}d` : "–",
      sub: FIXED_FINDINGS_COUNT > 0 ? `avg · ${FIXED_FINDINGS_COUNT} fixed in 30d` : "fixed in 30 days",
      color: "var(--primary)",
    },
  ]
  const total = Math.max(1, barStages.reduce((sum, s) => sum + s.value, 0))

  return (
    <div className="flex flex-1 flex-col justify-between gap-2 rounded-[8px] border border-border bg-card px-3 py-2.5">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[12.5px] font-semibold text-foreground">Finding lifecycle</h2>
          <span className="rounded bg-muted px-1.5 py-[1px] text-[9.5px] font-medium tabular-nums text-muted-foreground">
            {total} tracked
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("findings")}
          className="shrink-0 text-[10.5px] font-medium text-primary hover:underline"
        >
          Pipeline
        </button>
      </div>

      {/* Taller Rounded-Edge Rectangle Segments with Smooth Entrance Animation */}
      <div className="flex min-h-[26px] flex-1 w-full gap-[4px] rounded-[5px] bg-muted p-[3px]">
        {barStages.map((st, idx) => {
          const pct = (st.value / total) * 100
          const isDimmed = hoveredKey !== null && hoveredKey !== st.key
          const hasValue = st.value > 0
          return (
            <motion.button
              key={st.key}
              type="button"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: isDimmed ? 0.35 : hasValue ? 1 : 0.4 }}
              transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
              title={`${st.label}: ${st.value} (${st.sub})`}
              onMouseEnter={() => setHoveredKey(st.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onNavigate("findings")}
              className="flex h-full min-w-[16px] origin-left items-center justify-center rounded-[4px]"
              style={{
                width: hasValue ? `${Math.max(10, pct)}%` : "16px",
                ...stripePatternStyle(st.color),
              }}
            />
          )
        })}
      </div>

      {/* All 5 Full Text Metrics Packed Cleanly Inside the Compact Card */}
      <div className="grid shrink-0 grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
        {allStages.map((st) => {
          const isActive = hoveredKey === st.key
          return (
            <button
              key={st.key}
              type="button"
              onMouseEnter={() => setHoveredKey(st.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onNavigate("findings")}
              className={`flex min-w-0 flex-col rounded-[5px] border px-2 py-1.5 text-left transition-colors ${
                isActive
                  ? "border-primary/50 bg-accent"
                  : "border-border/70 bg-muted/25 hover:border-primary/40 hover:bg-accent/60"
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-1 text-[9.5px] leading-tight font-medium text-muted-foreground">
                <span
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={stripePatternStyle(st.color)}
                />
                <span className="truncate" title={st.label}>{st.label}</span>
              </span>
              <span className="mt-0.5 text-[15px] leading-tight font-semibold tabular-nums text-foreground">
                {st.value}
              </span>
              <span className="truncate text-[9px] leading-tight text-muted-foreground">
                {st.sub}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* NEW: Most Vulnerable Assets Card */
function MostVulnerableAssetsCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <div className="flex min-w-0 flex-col rounded-[8px] border border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[12.5px] font-semibold text-foreground">Most vulnerable assets</h2>
        <button
          type="button"
          onClick={() => onNavigate("findings")}
          className="shrink-0 text-[10px] font-medium text-primary hover:underline"
        >
          All findings
        </button>
      </div>

      {MOST_VULNERABLE_ASSETS.length === 0 ? (
        <div className="flex flex-1 items-center py-4 text-[11.5px] text-muted-foreground">
          No confirmed open findings.
        </div>
      ) : (
        <div className="mt-2 space-y-1.5">
          {MOST_VULNERABLE_ASSETS.map((item) => (
            <button
              key={item.asset}
              type="button"
              onClick={() => onNavigate("findings")}
              className="flex w-full items-center justify-between gap-2 rounded-[5px] border border-border/70 bg-muted/20 px-2.5 py-1.5 text-left transition-colors hover:border-primary/50 hover:bg-accent/50"
            >
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-medium text-foreground">
                {item.asset}
              </span>
              <div className="flex shrink-0 items-center gap-1.5 text-[10px] tabular-nums">
                {item.critical > 0 && (
                  <span className="rounded border border-destructive/40 bg-destructive/15 px-1.5 py-[1px] font-medium text-destructive">
                    {item.critical} Crit
                  </span>
                )}
                {item.high > 0 && (
                  <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-[1px] font-medium text-amber-700 dark:text-amber-300">
                    {item.high} High
                  </span>
                )}
                <span className="min-w-[16px] text-right font-semibold text-foreground">
                  {item.count}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* NEW: Top Exposed Ports Card */
function TopExposedPortsCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const max = Math.max(...TOP_EXPOSED_PORTS.map((p) => p.count), 1)
  return (
    <div className="flex min-w-0 flex-col rounded-[8px] border border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[12.5px] font-semibold text-foreground">Top exposed ports</h2>
        <button
          type="button"
          onClick={() => onNavigate("assets")}
          className="shrink-0 text-[10px] font-medium text-primary hover:underline"
        >
          All ports
        </button>
      </div>
      <div className="mt-2 flex-1 space-y-1.5">
        {TOP_EXPOSED_PORTS.map((item, idx) => {
          const pct = Math.max(6, Math.round((item.count / max) * 100))
          return (
            <div key={item.port} className="grid grid-cols-[44px_1fr_24px] items-center gap-2 text-[11px]">
              <span className="font-mono font-medium tabular-nums text-foreground">
                {item.port}
              </span>
              <div className="h-[7px] w-full overflow-hidden rounded-[3px] bg-muted">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.55, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full origin-left rounded-[3px]"
                  style={{ width: `${pct}%`, ...stripePatternStyle("var(--primary)") }}
                />
              </div>
              <span className="text-right font-semibold tabular-nums text-foreground">
                {item.count}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* NEW: Newly Discovered Assets Card */
function NewlyDiscoveredAssetsCard({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <div className="flex min-w-0 flex-col rounded-[8px] border border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[12.5px] font-semibold text-foreground">Newly discovered assets</h2>
        <button
          type="button"
          onClick={() => onNavigate("assets")}
          className="shrink-0 text-[10px] font-medium text-primary hover:underline"
        >
          All assets
        </button>
      </div>

      {NEWLY_DISCOVERED_ASSETS.length === 0 ? (
        <div className="flex flex-1 items-center py-4 text-[11.5px] text-muted-foreground">
          Nothing new in the last 7 days.
        </div>
      ) : (
        <div className="mt-2 space-y-1.5">
          {NEWLY_DISCOVERED_ASSETS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate("assets")}
              className="flex w-full items-center justify-between gap-2 rounded-[5px] border border-border/70 bg-muted/20 px-2.5 py-1.5 text-left transition-colors hover:border-primary/50 hover:bg-accent/50"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-[11px] font-medium text-foreground">
                  {item.host}:{item.port}
                </div>
                <div className="truncate text-[9.5px] text-muted-foreground">
                  {item.protocol} · {item.time}
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full border px-1.5 py-[1px] text-[9.5px] font-medium ${
                  item.riskLevel === "Critical"
                    ? "border-destructive/40 bg-destructive/15 text-destructive"
                    : item.riskLevel === "High"
                      ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "border-border bg-muted/60 text-muted-foreground"
                }`}
              >
                {item.riskLevel}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* Main Dashboard Overview — Ultra-Tightly Packed Bento Layout (Security Score First & Top) */
export function AsmDashboardOverview({
  onNavigate,
}: {
  onNavigate: (id: string) => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5 overflow-y-auto pr-0.5 pb-1">
      {/* Row 1 — Executive Summary: Security Score (Top-Left, High Visibility) + KPIs & Compact Lifecycle */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="grid shrink-0 grid-cols-1 items-stretch gap-1.5 xl:grid-cols-12"
      >
        <div className="flex min-h-0 min-w-0 flex-col xl:col-span-5">
          <RiskScoreCard />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-1.5 xl:col-span-7">
          <div className="grid shrink-0 grid-cols-1 items-stretch gap-1.5 sm:grid-cols-3">
            <KpiSparklineCard
              label="Targets"
              data={TARGETS_SPARKLINE}
              delta={`+${UNIQUE_DOMAINS_COUNT}`}
              onClick={() => onNavigate("targets")}
            />
            <KpiSparklineCard
              label="Assets"
              data={ASSETS_SPARKLINE}
              delta={`+${UNIQUE_ASSETS_COUNT}`}
              onClick={() => onNavigate("assets")}
            />
            <KpiSparklineCard
              label="Services"
              data={SERVICES_SPARKLINE}
              delta={`+${TOTAL_SERVICES_COUNT}`}
              onClick={() => onNavigate("assets")}
            />
          </div>
          <FindingLifecycleCard onNavigate={onNavigate} />
        </div>
      </motion.div>

      {/* Row 2 — Core Activity: Attack Surface Timeline + Locations World Map */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        className="grid shrink-0 grid-cols-1 items-stretch gap-1.5 xl:grid-cols-12"
      >
        <div className="flex min-h-0 min-w-0 flex-col xl:col-span-7">
          <AttackSurfaceTimelineCard onNavigate={onNavigate} />
        </div>
        <div className="flex min-h-0 min-w-0 flex-col xl:col-span-5">
          <LocationsMapCard onNavigate={onNavigate} />
        </div>
      </motion.div>

      {/* Row 3 — Technical Breakdown: Top Technologies + TLS Certificates + Top Exposed Ports */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="grid shrink-0 grid-cols-1 items-stretch gap-1.5 lg:grid-cols-3"
      >
        <TopTechnologiesCard onNavigate={onNavigate} />
        <TlsCertificatesCard onNavigate={onNavigate} />
        <TopExposedPortsCard onNavigate={onNavigate} />
      </motion.div>

      {/* Row 4 — Actionable Lists: Most Vulnerable Assets + Newly Discovered Assets */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="grid shrink-0 grid-cols-1 items-stretch gap-1.5 lg:grid-cols-2"
      >
        <MostVulnerableAssetsCard onNavigate={onNavigate} />
        <NewlyDiscoveredAssetsCard onNavigate={onNavigate} />
      </motion.div>
    </div>
  )
}
