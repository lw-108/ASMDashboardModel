import { useMemo, useState } from "react"
import type { FeatureCollection, Geometry } from "geojson"
import { feature } from "topojson-client"
import type { GeometryCollection, Topology } from "topojson-specification"
import worldAtlas from "world-atlas/countries-110m.json"
import { ChevronLeft, TrendingUp } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { TechIcon } from "@/components/TechIcon"
import { ASM_FINDINGS } from "@/data/asmData"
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
    // Deterministic realistic variation across all 4 stacked series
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

const TIMELINE_30_DAYS: TimelineDay[] = makeDailyTimeline(30, 2026, 11, 23)
const TIMELINE_90_DAYS: TimelineDay[] = makeDailyTimeline(90, 2026, 11, 23)

const TOP_TECHNOLOGIES = [
  { name: "Nginx", count: 13 },
  { name: "OpenResty", count: 9 },
  { name: "HSTS", count: 2 },
  { name: "Express", count: 1 },
  { name: "Node.js", count: 1 },
  { name: "React", count: 1 },
]

const TLS_SEGMENTS = [
  { label: "Already expired", value: 2, color: "#EF5350" },
  { label: "Expire within 30 days", value: 9, color: "#F59E0B" },
  { label: "Expire within 90 days", value: 14, color: "#3B82F6" },
  { label: "Not expiring soon", value: 2, color: "#22C55E" },
]

const CONFIRMED_OPEN_FINDINGS = ASM_FINDINGS.filter(
  (f) => f.verification === "Confirmed" && f.status !== "Solved"
)
const UNCONFIRMED_FINDINGS_COUNT = ASM_FINDINGS.filter(
  (f) => f.verification !== "Confirmed" && f.status !== "Solved"
).length

const RISK_SEGMENTS = [
  { label: "Critical", value: ASM_FINDINGS.filter((f) => f.severity === "Critical").length, color: "#D96C75" },
  { label: "High", value: ASM_FINDINGS.filter((f) => f.severity === "High").length, color: "#608BE6" },
  { label: "Medium", value: ASM_FINDINGS.filter((f) => f.severity === "Medium").length, color: "#DFA958" },
  { label: "Low", value: ASM_FINDINGS.filter((f) => f.severity === "Low").length, color: "#58B982" },
]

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
  { date: "Nov 24", value: 1 },
  { date: "Nov 26", value: 1 },
  { date: "Nov 28", value: 1 },
  { date: "Nov 30", value: 2 },
  { date: "Dec 2", value: 2 },
  { date: "Dec 4", value: 2 },
  { date: "Dec 6", value: 3 },
  { date: "Dec 8", value: 2 },
  { date: "Dec 10", value: 2 },
  { date: "Dec 12", value: 3 },
  { date: "Dec 14", value: 2 },
  { date: "Dec 16", value: 4 },
  { date: "Dec 18", value: 3 },
  { date: "Dec 20", value: 2 },
  { date: "Dec 22", value: 2 },
  { date: "Dec 23", value: 2 },
]

const ASSETS_SPARKLINE: SparkPoint[] = [
  { date: "Nov 24", value: 18 },
  { date: "Nov 26", value: 22 },
  { date: "Nov 28", value: 21 },
  { date: "Nov 30", value: 29 },
  { date: "Dec 2", value: 34 },
  { date: "Dec 4", value: 31 },
  { date: "Dec 6", value: 40 },
  { date: "Dec 8", value: 44 },
  { date: "Dec 10", value: 42 },
  { date: "Dec 12", value: 51 },
  { date: "Dec 14", value: 49 },
  { date: "Dec 16", value: 58 },
  { date: "Dec 18", value: 62 },
  { date: "Dec 20", value: 60 },
  { date: "Dec 22", value: 64 },
  { date: "Dec 23", value: 66 },
]

/* Interactive Bklit KPI Sparkline Card */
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
      className="flex flex-col overflow-hidden rounded-[8px] border border-border bg-card pt-2.5 text-left transition-colors hover:border-primary/50"
    >
      <div className="px-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-muted-foreground">{label}</span>
          <span className="text-[10px] tabular-nums text-muted-foreground">
            {hover.datum ? hover.datum.date : "30d range"}
          </span>
        </div>
        <div className="mt-0.5 flex items-baseline justify-between">
          <span className="text-[20px] font-semibold tabular-nums text-foreground">
            {displayDatum?.value ?? 0}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-3 w-3" />
            {delta}
          </span>
        </div>
      </div>
      <div className="mt-1 px-0.5">
        <AreaSparkline
          data={data}
          dataKey="value"
          height={40}
          color={sparkColor}
          fill="gradient"
          fillOpacity={0.28}
          strokeWidth={1.8}
          curve="monotone"
          crosshair="dashed"
          dot
          {...hover.sparklineProps}
        />
      </div>
    </button>
  )
}

/* Bklit Choropleth World Map with Theme Highlight & Dark Pin Markings */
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
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[8px] border border-border bg-card">
      <div className="relative z-10 flex items-center justify-between px-3.5 pt-2.5 pb-1">
        <h2 className="text-[13.5px] font-semibold text-foreground">Locations</h2>
        <button
          type="button"
          onClick={() => setDetailsOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-[5px] border border-border bg-muted/60 px-2 py-0.5 text-[10.5px] font-medium text-foreground transition-colors hover:bg-accent"
        >
          <ChevronLeft className={`h-3 w-3 transition-transform ${detailsOpen ? "rotate-180" : ""}`} />
          Details
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 pb-1.5">
        <ChoroplethChart
          data={worldGeo}
          aspectRatio="16 / 7"
          zoomEnabled
          zoomMin={0.9}
          zoomMax={4}
          className="h-full max-h-full w-full"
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
              size={9}
              color={pinColor}
              stroke="#FFFFFF"
              strokeWidth={1.5}
              pulse="hover"
            />
          ))}
          {/* Suppress country polygon tooltip so only the marker pin tooltip (with coordinates) shows */}
          <ChoroplethTooltip
            className="!px-2 !py-1 !text-[11px]"
            content={() => null}
          />
        </ChoroplethChart>

        {detailsOpen && (
          <div className="absolute top-2 right-3 bottom-3 z-20 flex w-[210px] flex-col rounded-[6px] border border-border bg-popover/95 p-3 shadow-xl backdrop-blur">
            <div className="text-[11px] font-semibold text-foreground">Active Locations</div>
            <div className="mt-2.5 space-y-2">
              {LOCATION_DETAILS.map((loc) => (
                <button
                  key={loc.country}
                  type="button"
                  onClick={() => onNavigate("assets")}
                  className="w-full rounded-[5px] border border-border bg-muted/50 px-2.5 py-2 text-left transition-colors hover:border-primary/50 hover:bg-accent"
                >
                  <div className="flex items-center justify-between text-[11.5px] font-medium text-foreground">
                    <span className="truncate">{loc.country}</span>
                    <span className="tabular-nums text-primary">{loc.assets}</span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground">
                    {loc.city} · {loc.ips} IPs
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* Bklit Pie/Donut Card — Risk Score */
function RiskScoreCard() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const riskScore = 74

  return (
    <div className="flex shrink-0 flex-col rounded-[8px] border border-border bg-card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[14.5px] font-semibold text-foreground">Risk score</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Confirmed open findings ({CONFIRMED_OPEN_FINDINGS.length} of {ASM_FINDINGS.length} total)
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-muted/70 px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          {UNCONFIRMED_FINDINGS_COUNT} unconfirmed
        </span>
      </div>

      <div className="mt-3 flex items-center gap-5 px-0.5">
        <div className="relative h-[122px] w-[122px] shrink-0">
          <PieChart
            data={RISK_SEGMENTS}
            size={122}
            innerRadius={40}
            padAngle={0.03}
            cornerRadius={4}
            hoverOffset={4}
            hoveredIndex={hoveredIdx}
            onHoverChange={setHoveredIdx}
          >
            {RISK_SEGMENTS.map((seg, i) => (
              <PieSlice key={seg.label} index={i} color={seg.color} hoverEffect="grow" />
            ))}
            <PieCenter defaultLabel="RISK">
              {({ value, label, isHovered }) => (
                <div className="flex flex-col items-center justify-center text-center leading-tight">
                  <span className="text-[9px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    {isHovered ? label : "RISK"}
                  </span>
                  <span className="text-[21px] font-semibold tabular-nums text-foreground">
                    {isHovered ? value : riskScore}
                  </span>
                </div>
              )}
            </PieCenter>
          </PieChart>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          {RISK_SEGMENTS.map((seg, i) => (
            <div
              key={seg.label}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex cursor-pointer items-center justify-between rounded-[5px] px-2 py-0.5 text-[11.5px] transition-colors ${
                hoveredIdx === i ? "bg-accent" : "hover:bg-accent/60"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-[2px]"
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
        <h2 className="text-[13px] font-semibold text-foreground">TLS certificates</h2>
        <button
          type="button"
          onClick={() => onNavigate("assets")}
          className="shrink-0 text-[10.5px] font-medium text-primary hover:underline"
        >
          All certificates
        </button>
      </div>

      <div className="mt-2 flex min-w-0 items-center gap-2.5">
        <div className="relative h-[88px] w-[88px] shrink-0">
          <RingChart
            data={ringData}
            size={88}
            strokeWidth={5}
            ringGap={2.5}
            baseInnerRadius={17}
            padding={4}
            hoveredIndex={hoveredIdx}
            onHoverChange={setHoveredIdx}
          >
            {ringData.map((seg, i) => (
              <Ring key={seg.label} index={i} color={seg.color} lineCap="round" />
            ))}
            <RingCenter defaultLabel="Total">
              {({ value, isHovered }) => (
                <span className="text-[12px] font-semibold tabular-nums text-foreground">
                  {isHovered ? value : total}
                </span>
              )}
            </RingCenter>
          </RingChart>
        </div>

        <div className="min-w-0 flex-1 space-y-1 text-[10px]">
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

      <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-[10.5px]">
        <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
          <span className="h-2 w-2 shrink-0 rounded-[2px] bg-primary" />
          <span className="truncate">First seen in the last 30 days</span>
        </div>
        <span className="shrink-0 font-semibold tabular-nums text-foreground">27</span>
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
    return {
      idx,
      pct: rawRatio * 100,
    }
  }

  const normalizedSpan = selectedSpan
    ? ([Math.min(selectedSpan[0], selectedSpan[1]), Math.max(selectedSpan[0], selectedSpan[1])] as [number, number])
    : null

  // Exact band-slot geometry matching Bklit scaleBand padding inside the plot area
  const barGap = range === "90d" ? 0.42 : 0.28
  const n = data.length
  // visx scaleBand padding(barGap): step = width / (n + barGap), bandwidth = step * (1 - barGap), outerPad = step * barGap / 2
  const totalSteps = n + barGap
  const getBandLeftPct = (i: number) => ((i + barGap / 2) / totalSteps) * 100
  const getBandRightPct = (i: number) => ((i + 1 - barGap / 2) / totalSteps) * 100

  const overlayLeftPct = normalizedSpan ? Math.max(0, getBandLeftPct(normalizedSpan[0]) - (0.35 / n) * 100) : 0
  const overlayRightPct = normalizedSpan ? Math.min(100, getBandRightPct(normalizedSpan[1]) + (0.35 / n) * 100) : 0
  const overlayWidthPct = Math.max(0, overlayRightPct - overlayLeftPct)
  const rawTooltipPct = cursorPct ?? overlayLeftPct + overlayWidthPct / 2
  const clampedTooltipPct = Math.max(22, Math.min(78, rawTooltipPct))

  return (
    <div className="relative z-10 flex min-h-[268px] flex-1 flex-col rounded-[8px] border border-border bg-card p-3.5">
      <div className="flex h-[24px] shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[13.5px] font-semibold text-foreground">Attack surface timeline</h2>
          <button
            type="button"
            onClick={() => onNavigate("changes")}
            className="text-[11px] font-medium text-primary hover:underline"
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
            className={`px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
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
            className={`px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
              range === "90d"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            90 days
          </button>
        </div>
      </div>

      {/* Inline Metric Summary Legend (fixed min-height so bars NEVER jump/levitate) */}
      <div className="mt-2 flex min-h-[18px] shrink-0 items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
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

      {/* Stacked Bklit BarChart with non-shifting drag-to-select date range */}
      <div className="relative z-20 mt-2.5 flex min-h-0 flex-1 gap-2">
        {/* Left Y-axis numeric meter */}
        <div className="flex shrink-0 flex-col justify-between pt-1 pb-0.5 text-right text-[10.5px] tabular-nums text-muted-foreground">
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
          onPointerUp={() => {
            setDragAnchor(null)
          }}
          onPointerCancel={() => {
            setDragAnchor(null)
          }}
        >
          {/* Keep BarChart children stable so bars never re-animate/levitate on select */}
          <div
            className={normalizedSpan ? "pointer-events-none h-full w-full" : "h-full w-full"}
          >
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
                rows={(point) => [
                  { color: "#3B82F6", label: "New", value: String(point.newCount ?? 0) },
                  { color: "#F97316", label: "Changed", value: String(point.changedCount ?? 0) },
                  { color: "#22C55E", label: "Gone", value: String(point.goneCount ?? 0) },
                  { color: "#EAB308", label: "Back again", value: String(point.backAgainCount ?? 0) },
                ]}
              />
            </BarChart>
          </div>

          {/* Exact Plot-Area Selection Band aligned edge-to-edge with full bars */}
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

          {/* Floating Summary Tooltip Positioned ABOVE the chart so selected bars stay 100% visible */}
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
                  <span className="font-semibold tabular-nums text-foreground">
                    {totals.newCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-[2px] bg-[#F97316]" />
                    Changed
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {totals.changedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-[2px] bg-[#22C55E]" />
                    Gone
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {totals.goneCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-[2px] bg-[#EAB308]" />
                    Back again
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {totals.backAgainCount}
                  </span>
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

      {/* Bottom X-axis: start date and end date */}
      <div className="mt-1.5 flex shrink-0 items-center justify-between pl-7 text-[10.5px] tabular-nums text-muted-foreground">
        <span>{data[0]?.dateLabel}</span>
        <span>{data[data.length - 1]?.dateLabel}</span>
      </div>
    </div>
  )
}

/* Top Technologies — Bklit Horizontal Progress Bars */
function TopTechnologiesCard() {
  const max = Math.max(...TOP_TECHNOLOGIES.map((t) => t.count), 1)
  return (
    <div className="flex min-w-0 flex-col justify-between rounded-[8px] border border-border bg-card p-3">
      <h2 className="text-[13px] font-semibold text-foreground">Top technologies</h2>
      <div className="mt-2 flex-1 space-y-1.5">
        {TOP_TECHNOLOGIES.map((tech) => {
          const pct = Math.max(4, Math.round((tech.count / max) * 100))
          return (
            <div key={tech.name} className="grid grid-cols-[96px_1fr_20px] items-center gap-2 text-[10.5px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <TechIcon name={tech.name} className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tech.name}</span>
              </span>
              <div className="h-[6px] w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${pct}%` }}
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

/* Main Dashboard Overview — Single Non-Scrollable Tightly Packed Bento Layout */
export function AsmDashboardOverview({
  onNavigate,
}: {
  onNavigate: (id: string) => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 xl:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="flex min-h-0 min-w-0 flex-col gap-2.5 xl:col-span-5">
          <RiskScoreCard />
          <AttackSurfaceTimelineCard onNavigate={onNavigate} />
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-h-0 min-w-0 flex-col gap-2.5 xl:col-span-7">
          {/* Top KPI Row: Targets + Assets (Interactive Bklit KPI Sparklines) */}
          <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
            <KpiSparklineCard
              label="Targets"
              data={TARGETS_SPARKLINE}
              delta="+2"
              onClick={() => onNavigate("targets")}
            />
            <KpiSparklineCard
              label="Assets"
              data={ASSETS_SPARKLINE}
              delta="+48"
              onClick={() => onNavigate("assets")}
            />
          </div>

          {/* Locations Choropleth World Map + Markers */}
          <LocationsMapCard onNavigate={onNavigate} />

          {/* Bottom Row: Top technologies + TLS certificates */}
          <div className="grid shrink-0 grid-cols-1 gap-2.5 md:grid-cols-2">
            <TopTechnologiesCard />
            <TlsCertificatesCard onNavigate={onNavigate} />
          </div>
        </div>
      </div>
    </div>
  )
}
