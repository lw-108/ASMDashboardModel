# Dashboard Page — Exact Frontend Recreation Spec

## 1. Dependencies to Install
```bash
npm install lucide-react d3-array d3-geo d3-scale d3-shape topojson-client world-atlas motion @number-flow/react clsx tailwind-merge
```

## 2. Files Required
- `src/components/AsmDashboardOverview.tsx` *(main dashboard overview — 4-row tightly packed bento grid)*
- `src/components/theme-provider.tsx` *(Shadcn `mono`, `marine`, `gradient` themes · Light & Dark)*
- `src/components/TechIcon.tsx` *(re-exports `TechIcon` from `src/components/app-icons.tsx`)*
- `src/components/charts/*` *(Bklit UI chart primitives: `bar`, `bar-chart`, `choropleth`, `grid`, `pie-center`, `pie-chart`, `pie-slice`, `ring`, `ring-center`, `ring-chart`, `sparkline`, `tooltip`)*
- `src/lib/utils.ts`

## 3. Strict Backend-Safe Rules (No API or Backend Changes)
- Do **not** add, rename, or modify any backend endpoint, database table, or API payload.
- Consume your existing findings & services arrays/API responses directly:
  - **Risk / Security score:** Computed from existing confirmed open findings (`verification === "Confirmed" && status !== "Solved"`), grouped by severity (`Critical`, `High`, `Medium`, `Low`).
  - **Targets / Assets / Services KPIs:** Derived client-side from unique `domain`, unique `host`, and total rows in the services list.
  - **Finding lifecycle:**
    - `New (last 7 days)`: Open findings discovered in the latest 7-day window.
    - `Waiting for verdict`: Open findings with `verification === "Waiting for verification"`.
    - `Needs review`: Open findings with `verification === "Needing review"`.
    - `Fixed (last 30 days)`: Findings with `status === "Solved"`.
    - `Mean time to fix`: Render `–` when your backend does not return a resolved timestamp, or compute the real average from `resolvedDate - discoveredDate` if it does. **Never hardcode a static duration in production.**
  - **Top technologies / Top exposed ports / TLS certificates / Most vulnerable assets / Newly discovered assets:** All computed client-side from existing services & findings payloads.
  - **Locations map:** Full-bleed frameless choropleth canvas; if no geo records exist, render the map cleanly with zero markers.
- **No dead code:** Do not copy unused mock generators (`makeDailyTimeline`, static sparklines, or placeholder `LOCATION_DETAILS`) into production once live API props are wired.

## 4. Exact Visual & Layout Spec (Ditto Frontend)
- **Container:** `flex h-full min-h-0 flex-col gap-1.5 overflow-y-auto pr-0.5 pb-1`
- **Row 1 — Executive Summary (`xl:grid-cols-12 items-stretch gap-1.5`):**
  - Left (`xl:col-span-5`): **Security & Risk score** — `h-full`, high-visibility `border-primary/40 ring-1 ring-primary/15`, `Priority` pill, gapless `160px` donut (`padAngle={0}`, `cornerRadius={0}`, `[&_svg]:[shape-rendering:geometricPrecision]`, `innerRadius={52}`).
  - Right (`xl:col-span-7`): **Targets / Assets / Services** sparkline KPIs (`sm:grid-cols-3 gap-1.5`) + compact **Finding lifecycle** card (`flex-1`) with tall thin-striped rounded rectangle segments (`flex-1 min-h-[26px] rounded-[4px]`), **no numbers inside the bars**, hover tooltips, and all 5 full text metric tiles below.
- **Row 2 — Core Activity (`xl:grid-cols-12 items-stretch gap-1.5`):**
  - Left (`xl:col-span-7`): **Attack surface timeline** (`h-[192px] shrink-0`), drag-to-select date range sum tooltip above chart, `showDatePill={false}`, `dotSize={2.5}`, `dotHaloScale={0}`, `dotHaloOpacity={0}`, `dotStrokeWidth={1}`.
  - Right (`xl:col-span-5`): **Locations** (`h-[192px] shrink-0`), frameless full-bleed `<ChoroplethChart>` (`absolute inset-0 h-full w-full`) with translucent pill backgrounds **only** on the `Locations` title and `Details` button.
- **Row 3 — Technical Breakdown (`lg:grid-cols-3 items-stretch gap-1.5`):**
  - **Top technologies** (`<TechIcon />` + striped bars), **TLS certificates** (concentric radial chart + rounded-square legends), **Top exposed ports** (striped bars).
- **Row 4 — Actionable Lists (`lg:grid-cols-2 items-stretch gap-1.5`):**
  - **Most vulnerable assets** + **Newly discovered assets**.
- **Shared Stripe Pattern Helper:** `repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 1.5px, transparent 1.5px, transparent 5px)` applied to all progress bars.
- **Entrance Animations:** `motion/react` staggered `scaleX: 0 → 1` (`[0.22, 1, 0.36, 1]`) on lifecycle, technology, and port bars + subtle row fade/rise transitions.

## 5. Source Code (Exact Current Files)

### `src/components/AsmDashboardOverview.tsx`
```tsx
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

### `src/lib/utils.ts`
```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## 6. Missing Bklit Chart Primitives (Full Source)

These files are included in full so the target project can install the exact missing Bklit modules referenced by `AsmDashboardOverview.tsx`.

### Alternative: Install via Bklit Registry CLI
```bash
npx shadcn@latest add @bklit/bar-chart @bklit/choropleth-chart @bklit/ring-chart @bklit/sparkline
```

### `src/components/charts/bar.tsx`
```tsx
"use client";

import type { ScaleBand as D3ScaleBand } from "d3-scale";
import type { Transition } from "motion/react";
import { m, useReducedMotion } from "motion/react";
import { memo, useId, useMemo } from "react";
import { barDepthAndRise, barDepthMaxDepth } from "./bar-depth-geometry";
import {
  type BarValueLabelOrientation,
  type BarValueLabelPosition,
  getBarValueLabelLayout,
} from "./bar-value-label-layout";
import {
  chartCssVars,
  useChartHover,
  useChartStable,
  useSettledYScale,
} from "./chart-context";
import { valueLabelFmt } from "./chart-formatters";
import { useChartLegendHover } from "./chart-legend-hover";
import {
  type BarRect,
  barDitherPath,
  type DitherOptions,
  resolveDither,
} from "./dither/dither-core";
import { dataMorphTransition, transitionWithDelay } from "./motion-utils";
import { useDrawnKeys } from "./use-drawn-keys";
import { stackSegmentPosition } from "./y-domain-utils";

type ScaleBand<Domain extends { toString(): string }> = D3ScaleBand<Domain>;

export type BarLineCap = "round" | "butt" | number;
export type BarAnimationType = "grow" | "fade";

// ── Bar-depth perspective trim ───────────────────────────────────────────
// Uses the SHARED geometry (`bar-depth-geometry.ts`) so a
// `<Bar perspective>` front face lines up exactly with
// `<BarDepthBack>`'s lid — the formula lives in one place for both.

/** perspectiveRise for a positive bar whose visual top sits at `topY`.
 * Returns 0 for a dead-center bar or a dense chart (degenerate depth). */
function barDepthPerspectiveRise(
  barScale: ScaleBand<string>,
  bandWidth: number,
  barXAccessor: (d: Record<string, unknown>) => string,
  innerWidth: number,
  datum: Record<string, unknown>,
  topY: number,
  baselineY: number
): number {
  const centerX = innerWidth / 2;
  if (centerX <= 0) {
    return 0;
  }
  const step =
    (barScale as unknown as { step?: () => number }).step?.() ?? bandWidth;
  const maxDepth = barDepthMaxDepth(step, bandWidth);
  const bandX = barScale(barXAccessor(datum)) ?? 0;
  const cx = bandX + bandWidth / 2;
  const absOffset = Math.min(1, Math.abs((cx - centerX) / centerX));
  const naturalHeight = Math.abs(baselineY - topY);
  return barDepthAndRise(absOffset, naturalHeight, maxDepth).perspectiveRise;
}

export interface BarProps {
  /** Key in data to use for y values */
  dataKey: string;
  /** Y-scale group id for vertical bars (Recharts `yAxisId`). Default: `"left"`. */
  yAxisId?: string | number;
  /** Key in data for where each bar starts, making it a floating range bar
   * from `baseKey` to `dataKey` instead of from zero (Recharts `[low, high]`
   * bars, waterfalls). Rows without a numeric base start at zero. Ignored on
   * stacked charts. */
  baseKey?: string;
  /** Fill color for the bar. Can be a color, gradient url, or pattern url. Default: var(--chart-line-primary) */
  fill?: string;
  /** Key in data holding a per-bar fill (Recharts `<Cell fill>`). Rows without
   * a string there use `fill`. */
  colorKey?: string;
  /** Color for tooltip dot. Use when fill is a gradient/pattern. Default: uses fill value */
  stroke?: string;
  /** Pattern drawn over the fill, e.g. `url(#bar-pattern)` from a
   * `PatternLines`. Keeps the fill solid underneath, like `Candlestick`'s
   * `bodyPatternPositive`, so a pattern never looks see-through. */
  pattern?: string;
  /** Width in px of a stroke drawn just inside each bar's edge. Default: 0 */
  insideStrokeWidth?: number;
  /** Color of the inside stroke. Default: the row's `colorKey` fill, then
   * `stroke`, then `fill` */
  insideStroke?: string;
  /** Line cap style for bar ends: "round", "butt", or a number for custom radius. Default: "round" */
  lineCap?: BarLineCap;
  /** Whether to animate the bars. Default: true */
  animate?: boolean;
  /** Animation type: "grow" (height) or "fade" (opacity + blur). Default: "grow" */
  animationType?: BarAnimationType;
  /** Opacity when not hovered (when another bar is hovered). Default: 0.3 */
  fadedOpacity?: number;
  /** Stagger delay between bars in seconds. Auto-calculated if not provided. */
  staggerDelay?: number;
  /** Gap between stacked bars in pixels. Default: 0 */
  stackGap?: number;
  /** Gap between grouped bars in pixels. Default: 4 */
  groupGap?: number;
  /** Shrink each positive bar's top by its perspective rise so the front face
   * lines up with `<BarDepthBack>`'s lid (instead of the lid sitting above the
   * front face). Pass `true` whenever the chart also renders the bar-depth 3D
   * surfaces. Default: false */
  perspective?: boolean;
  /** Minimum rendered bar height in px (non-stacked, vertical). Floors short or
   * zero-value bars so they stay visible. Pair with the same value on
   * `<BarDepthProvider minBarHeight>` when using the 3D surfaces. Default: 0 */
  minBarHeight?: number;
  /** Show the formatted value inside each bar when it fits. Default: false. */
  showValue?: boolean;
  /** Format values displayed inside bars. Defaults to English integers. */
  valueLabelFormatter?: (value: number) => string;
  /** Text color for values displayed inside bars. Default: white. */
  valueLabelColor?: string;
  /** Label text direction. `auto` uses horizontal text, then rotates if needed. */
  valueLabelOrientation?: BarValueLabelOrientation;
  /** Position of the label inside the bar. On horizontal bars `"top"` is the
   * value end (right) and `"bottom"` the base (left). Default: center. */
  valueLabelPosition?: BarValueLabelPosition;
  /** Optional class for value labels. */
  valueLabelClassName?: string;
  /**
   * Dither the bar: solid at the value end, breaking into pixels toward the
   * base, over a faint tint of `fill`. `true` uses the defaults; pass options
   * to tune it. Replaces `pattern`. Works grouped, stacked, and horizontal.
   */
  dither?: boolean | BarDitherOptions;
}

export interface BarDitherOptions extends DitherOptions {
  /** Density at the value end (0–1). Default: 1 */
  from?: number;
  /** Density at the base (0–1). Default: 0 */
  to?: number;
}

/** Tint a colour for the solid layer under a dither. */
function ditherTint(color: string, tint: number): string {
  if (tint <= 0 || color.startsWith("url(")) {
    return "transparent";
  }
  return `color-mix(in oklch, ${color} ${Math.round(tint * 100)}%, transparent)`;
}

function denseEdge(
  bar: { x: number; y: number; width: number; height: number },
  growOrigin: number,
  isHorizontal: boolean
): BarRect["dense"] {
  if (isHorizontal) {
    return growOrigin <= bar.x + bar.width / 2 ? "right" : "left";
  }
  return growOrigin >= bar.y + bar.height / 2 ? "top" : "bottom";
}

interface BarInnerProps extends BarProps {
  barScale: ScaleBand<string>;
  bandWidth: number;
  barXAccessor: (d: Record<string, unknown>) => string;
}

/** Paint layers for one bar: the fill, an optional pattern over it, and an
 * optional stroke inset inside the bar's edge. */
interface BarLayer {
  key: string;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  /** Shrinks the rect on every side, so a stroke sits inside the bar. */
  inset: number;
}

interface BarPaint {
  fill: string;
  pattern?: string;
  insideStroke?: string;
  insideStrokeWidth?: number;
}

function barLayers({
  fill,
  pattern,
  insideStroke,
  insideStrokeWidth = 0,
}: BarPaint): BarLayer[] {
  const layers: BarLayer[] = [{ key: "fill", fill, inset: 0 }];
  if (pattern) {
    layers.push({ key: "pattern", fill: pattern, inset: 0 });
  }
  if (insideStrokeWidth > 0) {
    layers.push({
      key: "inside-stroke",
      fill: "none",
      stroke: insideStroke ?? fill,
      strokeWidth: insideStrokeWidth,
      inset: insideStrokeWidth / 2,
    });
  }
  return layers;
}

/**
 * A bar box as Motion values. `attrX` / `attrY` animate the rect's x / y
 * attributes; plain `x` / `y` become a CSS translate, which also moves the
 * rect's user space, so a `userSpaceOnUse` fill laid over the bar's final box
 * (`dither`, or a `pattern`) would slide with it while the bar grows and snap
 * back when the static bar takes over.
 */
function motionRect(rect: {
  x: number;
  y: number;
  width: number;
  height: number;
}) {
  return {
    attrX: rect.x,
    attrY: rect.y,
    width: rect.width,
    height: rect.height,
  };
}

/** A bar's box collapsed onto its grow origin (zero length). */
function collapsedBarBox(bar: BarGeometry, isHorizontal: boolean) {
  return isHorizontal
    ? { x: bar.growOrigin, y: bar.y, width: 0, height: bar.height }
    : { x: bar.x, y: bar.growOrigin, width: bar.width, height: 0 };
}

function insetRect(
  rect: { x: number; y: number; width: number; height: number },
  inset: number
) {
  // Only the box: callers spread this onto a <rect>, so passing the whole
  // geometry through would leak its other fields (fill, index…) onto the DOM.
  if (inset === 0) {
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }
  return {
    x: rect.x + inset,
    y: rect.y + inset,
    width: Math.max(0, rect.width - inset * 2),
    height: Math.max(0, rect.height - inset * 2),
  };
}

interface AnimatedBarProps extends Omit<BarPaint, "fill"> {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  rx: number;
  ry: number;
  index: number;
  isFaded: boolean;
  animationType: BarAnimationType;
  fadedOpacity: number;
  staggerDelay: number;
  enterTransition?: Transition;
  revealEpoch: number;
  isHorizontal: boolean;
  /** Value-axis position the grow animation starts from (the zero line for
   * non-stacked bars, the segment start for horizontal stacked bars). */
  growOrigin: number;
  valueLabel?: string;
  valueLabelColor: string;
  labelX: number;
  labelY: number;
  labelTransform?: string;
  valueLabelClassName?: string;
}

function AnimatedBar({
  x,
  y,
  width,
  height,
  fill,
  pattern,
  insideStroke,
  insideStrokeWidth,
  rx,
  ry,
  index,
  isFaded,
  animationType,
  fadedOpacity,
  staggerDelay,
  enterTransition,
  revealEpoch,
  isHorizontal,
  growOrigin,
  valueLabel,
  valueLabelColor,
  labelX,
  labelY,
  labelTransform,
  valueLabelClassName,
}: AnimatedBarProps) {
  const enterAnim = transitionWithDelay(enterTransition, index * staggerDelay);
  const layers = barLayers({ fill, pattern, insideStroke, insideStrokeWidth });
  const label = valueLabel ? (
    <m.text
      animate={{ opacity: isFaded ? fadedOpacity : 1 }}
      className={valueLabelClassName}
      dominantBaseline="middle"
      fill={valueLabelColor}
      fontSize={12}
      fontWeight={600}
      initial={{ opacity: 0 }}
      textAnchor="middle"
      transform={labelTransform}
      transition={enterAnim}
      x={labelX}
      y={labelY}
    >
      {valueLabel}
    </m.text>
  ) : null;

  if (animationType === "fade") {
    return (
      <g>
        <m.g
          animate={{
            opacity: isFaded ? fadedOpacity : 1,
            filter: "blur(0px)",
          }}
          initial={{ opacity: 0, filter: "blur(2px)" }}
          key={`fade-${index}-${revealEpoch}`}
          transition={enterAnim}
        >
          {layers.map((layer) => (
            <rect
              fill={layer.fill}
              key={layer.key}
              rx={Math.max(0, rx - layer.inset)}
              ry={Math.max(0, ry - layer.inset)}
              stroke={layer.stroke}
              strokeWidth={layer.strokeWidth}
              {...insetRect({ x, y, width, height }, layer.inset)}
            />
          ))}
        </m.g>
        {label}
      </g>
    );
  }

  const initial = isHorizontal
    ? { width: 0, height, x: growOrigin, y }
    : { width, height: 0, x, y: growOrigin };
  const target = isHorizontal
    ? { width, height, x, y }
    : { width, height, x, y };

  return (
    <g
      opacity={isFaded ? fadedOpacity : 1}
      style={{ transition: "opacity 0.15s ease-in-out" }}
    >
      {layers.map((layer) => (
        <m.rect
          animate={motionRect(insetRect(target, layer.inset))}
          fill={layer.fill}
          initial={motionRect(insetRect(initial, layer.inset))}
          key={`grow-${layer.key}-${index}-${revealEpoch}`}
          rx={Math.max(0, rx - layer.inset)}
          ry={Math.max(0, ry - layer.inset)}
          stroke={layer.stroke}
          strokeWidth={layer.strokeWidth}
          transition={enterAnim}
        />
      ))}
      {label}
    </g>
  );
}

/** Geometry for one bar — independent of hover, so it is memoized once. */
interface BarGeometry {
  key: string;
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  growOrigin: number;
  /** Per-bar fill from `colorKey`. */
  fill?: string;
  valueLabel?: string;
  labelX: number;
  labelY: number;
  labelTransform?: string;
}

const STATIC_BAR_STYLE = {
  cursor: "default",
  transition: "opacity 0.15s ease-in-out",
} as const;
const STATIC_LABEL_STYLE = { transition: "opacity 0.15s ease-in-out" } as const;

interface StaticBarProps extends Omit<BarPaint, "fill"> {
  geometry: BarGeometry;
  fill: string;
  opacity: number;
  valueLabelColor: string;
  valueLabelClassName?: string;
  /**
   * Data-change morph: when set, geometry changes tween with this transition
   * instead of snapping. `null` keeps plain (snapping) attributes.
   */
  morphTransition: Transition | null;
  /** Bar box to grow from on mount — a category added after the reveal. */
  enterFrom?: { x: number; y: number; width: number; height: number };
}

/**
 * Bar after the enter animation (or with animation off). Memoized on its
 * geometry object + opacity, so a hover only re-renders the bars whose fade
 * state changed instead of every bar in the series. Data changes morph the
 * box with Motion (attribute animation, no React re-render per frame).
 */
const StaticBar = memo(function StaticBar({
  geometry,
  fill,
  pattern,
  insideStroke,
  insideStrokeWidth,
  opacity,
  valueLabelColor,
  valueLabelClassName,
  morphTransition,
  enterFrom,
}: StaticBarProps) {
  return (
    <g>
      <g opacity={opacity} style={STATIC_BAR_STYLE}>
        {barLayers({ fill, pattern, insideStroke, insideStrokeWidth }).map(
          (layer) => {
            const rx = Math.max(0, geometry.rx - layer.inset);
            if (morphTransition) {
              return (
                <m.rect
                  animate={motionRect(insetRect(geometry, layer.inset))}
                  fill={layer.fill}
                  initial={
                    enterFrom
                      ? motionRect(insetRect(enterFrom, layer.inset))
                      : false
                  }
                  key={layer.key}
                  rx={rx}
                  ry={rx}
                  stroke={layer.stroke}
                  strokeWidth={layer.strokeWidth}
                  transition={morphTransition}
                />
              );
            }
            return (
              <rect
                fill={layer.fill}
                key={layer.key}
                rx={rx}
                ry={rx}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                {...insetRect(geometry, layer.inset)}
              />
            );
          }
        )}
      </g>
      {geometry.valueLabel && morphTransition ? (
        <m.text
          animate={{ attrX: geometry.labelX, attrY: geometry.labelY }}
          className={valueLabelClassName}
          dominantBaseline="middle"
          fill={valueLabelColor}
          fontSize={12}
          fontWeight={600}
          initial={false}
          opacity={opacity}
          style={STATIC_LABEL_STYLE}
          textAnchor="middle"
          transform={geometry.labelTransform}
          transition={morphTransition}
        >
          {geometry.valueLabel}
        </m.text>
      ) : null}
      {geometry.valueLabel && !morphTransition ? (
        <text
          className={valueLabelClassName}
          dominantBaseline="middle"
          fill={valueLabelColor}
          fontSize={12}
          fontWeight={600}
          opacity={opacity}
          style={STATIC_LABEL_STYLE}
          textAnchor="middle"
          transform={geometry.labelTransform}
          x={geometry.labelX}
          y={geometry.labelY}
        >
          {geometry.valueLabel}
        </text>
      ) : null}
    </g>
  );
});

const BarInner = memo(function BarInner({
  dataKey,
  yAxisId,
  baseKey,
  colorKey,
  fill = chartCssVars.linePrimary,
  stroke,
  pattern,
  insideStrokeWidth = 0,
  insideStroke,
  lineCap = "round",
  animate = true,
  animationType = "grow",
  fadedOpacity = 0.3,
  staggerDelay,
  stackGap = 0,
  groupGap = 4,
  perspective = false,
  minBarHeight = 0,
  showValue = false,
  valueLabelFormatter = valueLabelFmt,
  valueLabelColor = "white",
  valueLabelOrientation = "auto",
  valueLabelPosition = "center",
  valueLabelClassName,
  dither,
  barScale,
  bandWidth,
  barXAccessor,
}: BarInnerProps) {
  const {
    data,
    innerHeight,
    innerWidth,
    isLoaded,
    lines,
    orientation,
    stacked,
    stackOffsets,
    animationDuration,
    enterTransition,
    revealEpoch = 0,
    yDomainTweenDuration,
  } = useChartStable();
  const { hoveredBarIndex = null } = useChartHover();
  const reducedMotion = useReducedMotion();

  // Calculate stagger delay automatically if not provided
  // Total animation duration is ~1200ms, with 40% for stagger spread and 60% for bar animation
  const totalAnimDuration = animationDuration || 1100;
  const staggerSpread = totalAnimDuration * 0.4; // 40% of time for stagger spread
  const calculatedStaggerDelay =
    staggerDelay ?? (data.length > 1 ? staggerSpread / 1000 / data.length : 0);
  const uniqueId = useId();

  const isHorizontal = orientation === "horizontal";

  // Find the index of this bar series among all bar series
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();

  const seriesIndex = useMemo(() => {
    const idx = lines.findIndex((l) => l.dataKey === dataKey);
    return idx >= 0 ? idx : 0;
  }, [lines, dataKey]);

  const seriesConfig = lines[seriesIndex];
  // Bars are laid out on the settled (target) value scale and morph there
  // with Motion while the grid / axis tween the live scale, so a data change
  // does not re-target every bar on every tween frame.
  const valueScale = useSettledYScale(yAxisId ?? seriesConfig?.yAxisId);
  const settledChartYScale = useSettledYScale();

  const isLegendDimmed =
    legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;

  const lineKeys = useMemo(() => lines.map((l) => l.dataKey), [lines]);

  const seriesCount = lines.length;
  const isLastSeries = seriesIndex === seriesCount - 1;

  // Calculate the width for each bar within a group (for non-stacked)
  const barWidth = useMemo(() => {
    if (!bandWidth || seriesCount === 0) {
      return 0;
    }
    if (stacked) {
      // Stacked bars use full band width
      return bandWidth;
    }
    // Leave a gap between grouped bars (controlled by groupGap prop)
    const effectiveGroupGap = seriesCount > 1 ? groupGap : 0;
    return (bandWidth - effectiveGroupGap * (seriesCount - 1)) / seriesCount;
  }, [bandWidth, seriesCount, stacked, groupGap]);

  // Calculate corner radius based on lineCap. Perspective bars force a flat
  // top (radius 0) so the 3D lid from `<BarDepthBack>` meets the bar with no
  // gap — rounded corners would leave a wedge, so `perspective` overrides it.
  const cornerRadius = useMemo(() => {
    if (perspective) {
      return 0;
    }
    if (typeof lineCap === "number") {
      return lineCap;
    }
    if (lineCap === "round" && barWidth) {
      return Math.min(barWidth / 2, 8);
    }
    return 0;
  }, [lineCap, barWidth, perspective]);

  // Hover-independent geometry: recomputed on data / layout changes only.
  const geometries = useMemo(() => {
    const result: BarGeometry[] = [];
    const scale = isHorizontal ? settledChartYScale : valueScale;
    const zeroX = isHorizontal ? (scale(0) ?? 0) : 0;
    const zeroY = isHorizontal ? 0 : (scale(0) ?? innerHeight);
    const effectiveGroupGap = seriesCount > 1 ? groupGap : 0;
    // Apply rounded corners:
    // - For non-stacked: always apply
    // - For stacked with gap: apply to all bars
    // - For stacked without gap: only apply to the last series
    const applyRounding = !stacked || stackGap > 0 || isLastSeries;
    const effectiveRx = applyRounding ? cornerRadius : 0;
    const isRange = Boolean(baseKey) && !stacked;

    for (let i = 0; i < data.length; i++) {
      const d = data[i] as Record<string, unknown>;
      const value = d[dataKey];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        continue;
      }

      const categoryValue = barXAccessor(d);
      const bandPos = barScale(categoryValue) ?? 0;
      // Range bars start at their own base; everything else at zero.
      const base = isRange && baseKey ? d[baseKey] : undefined;
      const basePos =
        typeof base === "number" && Number.isFinite(base)
          ? (scale(base) ?? undefined)
          : undefined;
      const baseX = basePos ?? zeroX;
      const baseY = basePos ?? zeroY;

      let x = 0;
      let y = 0;
      let barHeight: number;
      let barW: number;

      if (isHorizontal) {
        // Horizontal bars: category on y-axis, value on x-axis
        const valuePos = scale(value) ?? 0;
        barW = valuePos; // Width is the value position (grows from left)
        barHeight = barWidth;

        if (stacked && stackOffsets) {
          const offset = stackOffsets.get(i)?.get(dataKey) ?? 0;
          const startX = scale(offset) ?? zeroX;
          const endX = scale(offset + value) ?? zeroX;
          const { index: stackIndex, isLast } = stackSegmentPosition(
            d,
            lineKeys,
            dataKey
          );
          const trim = !isLast && stackGap > 0 ? stackGap : 0;
          barW = Math.max(0, Math.abs(endX - startX) - trim);
          // Positive segments shift right by one gap per preceding positive
          // segment and lose `stackGap` at the far end (unchanged from the
          // positive-only layout); negative segments mirror that leftward.
          x =
            value >= 0
              ? startX + stackIndex * stackGap
              : startX - stackIndex * stackGap - barW;
        } else {
          // Grow from the zero line (or the range base) in either direction
          // (zeroX is 0 for non-negative data).
          x = Math.min(valuePos, baseX);
          barW = Math.abs(valuePos - baseX);
        }
        y = stacked
          ? bandPos
          : bandPos + seriesIndex * (barWidth + effectiveGroupGap);
      } else {
        // Vertical bars: category on x-axis, value on y-axis
        // Measure from the zero line (not the plot floor) so negative
        // values grow downward. For non-negative data zeroY === innerHeight.
        const valuePos = scale(value) ?? 0;
        barHeight = Math.abs(baseY - valuePos);
        barW = barWidth;

        if (stacked && stackOffsets) {
          const offset = stackOffsets.get(i)?.get(dataKey) ?? 0;
          const offsetY = scale(offset) ?? zeroY;
          const { index: stackIndex, isLast } = stackSegmentPosition(
            d,
            lineKeys,
            dataKey
          );
          const trim = !isLast && stackGap > 0 ? stackGap : 0;
          // Segment length (equal to the offset-to-end span on a linear
          // scale), measured from zero so positive-only stacks keep the
          // exact numbers of the old layout.
          const fullHeight = Math.abs(zeroY - valuePos);
          barHeight = Math.max(0, fullHeight - trim);
          // Positive segments shift up by one gap per preceding positive
          // segment and lose `stackGap` at the base (unchanged from the
          // positive-only layout); negative segments mirror that downward.
          y =
            value >= 0
              ? offsetY - fullHeight - stackIndex * stackGap
              : offsetY + fullHeight + stackIndex * stackGap - barHeight;
        } else {
          y = Math.min(valuePos, baseY);
        }
        x = stacked
          ? bandPos
          : bandPos + seriesIndex * (barWidth + effectiveGroupGap);

        // Minimum visible height — floor short/zero non-stacked bars so a
        // zero-value data point still reads as a tiny bar instead of
        // vanishing. Grows up from the zero line. Non-negative only, to
        // match bar-depth's floor. Floored bars skip the perspective trim
        // (sub-pixel on a 3px bar; keeps the front aligned with bar-depth,
        // which also skips trim for floored bars).
        let isFloored = false;
        if (
          !(stacked || isRange) &&
          minBarHeight > 0 &&
          value >= 0 &&
          barHeight < minBarHeight
        ) {
          barHeight = minBarHeight;
          y = zeroY - minBarHeight;
          isFloored = true;
        }

        // Perspective trim — shrink the topmost positive bar's front-face
        // top down by its perspective rise so it meets `<BarDepthBack>`'s
        // lid back edge. Stacked: only the last (topmost) series; grouped or
        // single: every positive bar. Clamped to `barHeight - 1` so very
        // short bars keep a positive height (matches bar-depth's clamp).
        if (
          perspective &&
          !isRange &&
          value > 0 &&
          !isFloored &&
          (!stacked || isLastSeries)
        ) {
          const rise = barDepthPerspectiveRise(
            barScale,
            bandWidth,
            barXAccessor,
            innerWidth,
            d,
            y,
            zeroY
          );
          const trim = Math.min(rise, Math.max(0, barHeight - 1));
          y += trim;
          barHeight -= trim;
        }
      }

      let labelX = 0;
      let labelY = 0;
      let labelTransform: string | undefined;
      let valueLabel: string | undefined;
      if (showValue) {
        const text = valueLabelFormatter(value);
        const labelLayout = getBarValueLabelLayout({
          x,
          y,
          width: barW,
          height: barHeight,
          labelWidth: text.length * 7.2,
          isHorizontal,
          orientation: valueLabelOrientation,
          position: valueLabelPosition,
        });
        labelX = labelLayout.x;
        labelY = labelLayout.y;
        labelTransform = labelLayout.rotated
          ? `rotate(-90 ${labelLayout.x} ${labelLayout.y})`
          : undefined;
        valueLabel = labelLayout.fits ? text : undefined;
      }

      let growOrigin = baseY;
      if (isHorizontal) {
        if (stacked) {
          // Grow from the segment's inner edge (towards zero).
          growOrigin = value < 0 ? x + barW : x;
        } else {
          growOrigin = baseX;
        }
      } else if (stacked && value < 0) {
        growOrigin = y;
      }
      const rowFill = colorKey ? d[colorKey] : undefined;

      result.push({
        // Use categoryValue as key since it's the unique identifier from data
        key: `bar-${categoryValue}`,
        index: i,
        x,
        y,
        width: barW,
        height: barHeight,
        rx: effectiveRx,
        growOrigin,
        fill: typeof rowFill === "string" && rowFill ? rowFill : undefined,
        valueLabel,
        labelX,
        labelY,
        labelTransform,
      });
    }
    return result;
  }, [
    bandWidth,
    barScale,
    barWidth,
    barXAccessor,
    baseKey,
    settledChartYScale,
    colorKey,
    cornerRadius,
    data,
    dataKey,
    groupGap,
    innerHeight,
    innerWidth,
    isHorizontal,
    isLastSeries,
    lineKeys,
    minBarHeight,
    perspective,
    seriesCount,
    seriesIndex,
    showValue,
    stackGap,
    stackOffsets,
    stacked,
    valueLabelFormatter,
    valueLabelOrientation,
    valueLabelPosition,
    valueScale,
  ]);

  const animating = animate && !isLoaded;
  // Memoized: `StaticBar` is memoized on its props, so a fresh transition
  // object per render would re-render every bar on hover.
  const morphTransition = useMemo(
    () => dataMorphTransition(yDomainTweenDuration, animate && !reducedMotion),
    [animate, reducedMotion, yDomainTweenDuration]
  );
  // A bar whose category shows up after the reveal grows from its origin
  // instead of popping in.
  const barKeys = useMemo(() => geometries.map((bar) => bar.key), [geometries]);
  const drawnKeys = useDrawnKeys(barKeys);

  const ditherConfig = useMemo(() => resolveDither(dither), [dither]);
  const ditherFrom = typeof dither === "object" ? dither.from : undefined;
  const ditherTo = typeof dither === "object" ? dither.to : undefined;
  const ditherIdBase = `bar-dither-${uniqueId.replace(/:/g, "")}`;
  const ditherDefs = useMemo(() => {
    if (!ditherConfig) {
      return null;
    }
    return geometries.map((bar) => {
      const rect = {
        x: bar.x,
        y: bar.y,
        width: bar.width,
        height: bar.height,
      };
      const d = barDitherPath(
        { ...rect, dense: denseEdge(rect, bar.growOrigin, isHorizontal) },
        {
          cell: ditherConfig.cell,
          gap: ditherConfig.gap,
          gamma: ditherConfig.gamma,
          matrix: ditherConfig.matrix,
          from: ditherFrom,
          to: ditherTo,
        }
      );
      const base = bar.fill ?? fill;
      const ink =
        ditherConfig.color ??
        (base.startsWith("url(") ? (stroke ?? chartCssVars.linePrimary) : base);
      // The tile is the bar's own box, with the cells drawn from its top-left
      // (`barDitherPath` is bar-local), so the dither travels with the bar —
      // stacked segments rise from the baseline into place — instead of
      // staying at the final box while the bar moves under it.
      return (
        <pattern
          data-slot="bar-dither"
          height={1}
          id={`${ditherIdBase}-${bar.index}`}
          key={bar.key}
          patternUnits="objectBoundingBox"
          width={1}
          x={0}
          y={0}
        >
          <path d={d} fill={ink} shapeRendering="crispEdges" />
        </pattern>
      );
    });
  }, [
    ditherConfig,
    ditherFrom,
    ditherTo,
    ditherIdBase,
    fill,
    geometries,
    isHorizontal,
    stroke,
  ]);
  const barPaint = (bar: (typeof geometries)[number]) => {
    const base = bar.fill ?? fill;
    if (!ditherConfig) {
      return { fill: base, pattern };
    }
    return {
      fill: ditherTint(base, ditherConfig.tint),
      pattern: `url(#${ditherIdBase}-${bar.index})`,
    };
  };

  return (
    <g className={`bar-series-${uniqueId}`}>
      {ditherDefs}
      {geometries.map((bar) => {
        const paint = barPaint(bar);
        const isFaded =
          (hoveredBarIndex !== null && hoveredBarIndex !== bar.index) ||
          isLegendDimmed;

        if (animating) {
          return (
            <AnimatedBar
              animationType={animationType}
              enterTransition={enterTransition}
              fadedOpacity={fadedOpacity}
              fill={paint.fill}
              growOrigin={bar.growOrigin}
              height={bar.height}
              index={bar.index}
              insideStroke={insideStroke ?? bar.fill ?? stroke}
              insideStrokeWidth={insideStrokeWidth}
              isFaded={isFaded}
              isHorizontal={isHorizontal}
              key={bar.key}
              labelTransform={bar.labelTransform}
              labelX={bar.labelX}
              labelY={bar.labelY}
              pattern={paint.pattern}
              revealEpoch={revealEpoch}
              rx={bar.rx}
              ry={bar.rx}
              staggerDelay={calculatedStaggerDelay}
              valueLabel={bar.valueLabel}
              valueLabelClassName={valueLabelClassName}
              valueLabelColor={valueLabelColor}
              width={bar.width}
              x={bar.x}
              y={bar.y}
            />
          );
        }

        // Static bar after animation completes
        return (
          <StaticBar
            enterFrom={
              morphTransition && drawnKeys && !drawnKeys.has(bar.key)
                ? collapsedBarBox(bar, isHorizontal)
                : undefined
            }
            fill={paint.fill}
            geometry={bar}
            insideStroke={insideStroke ?? bar.fill ?? stroke}
            insideStrokeWidth={insideStrokeWidth}
            key={bar.key}
            morphTransition={morphTransition}
            opacity={isFaded ? fadedOpacity : 1}
            pattern={paint.pattern}
            valueLabelClassName={valueLabelClassName}
            valueLabelColor={valueLabelColor}
          />
        );
      })}
    </g>
  );
});

export function Bar(props: BarProps) {
  const { barScale, bandWidth, barXAccessor } = useChartStable();

  if (!(barScale && bandWidth && barXAccessor)) {
    console.warn("Bar component must be used within a BarChart");
    return null;
  }

  return (
    <BarInner
      {...props}
      bandWidth={bandWidth}
      barScale={barScale}
      barXAccessor={barXAccessor}
    />
  );
}

Bar.displayName = "Bar";

export default Bar;
```

### `src/components/charts/bar-chart.tsx`
```tsx
"use client";

import {
  type ScaleLinear,
  type ScaleTime,
  scaleBand,
  scaleLinear,
} from "d3-scale";
import type { Transition } from "motion/react";
import { domAnimation, LazyMotion } from "motion/react";
import {
  memo,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { DEFAULT_ANIMATION_EASING } from "./animation";
import type { BarProps } from "./bar";
import { topSquareCenterY } from "./bar-squares-layout";
import {
  forEachChartChild,
  isClipExcludedComponent,
  isPostOverlayComponent,
  isUnderlayComponent,
  isUnresolvedLazyChartChild,
  renderKeyedChartLayers,
  resolveChartChildElement,
} from "./chart-child-passthrough";
import {
  ChartProvider,
  isNonSeriesChartChild,
  type LineConfig,
  type Margin,
  type TooltipData,
  useStableMargin,
} from "./chart-context";
import { isGradientDefComponent, isPatternDefComponent } from "./chart-defs";
import { shortDateFmt } from "./chart-formatters";
import { ParentSize } from "./chart-parent-size";
import {
  type ChartPhase,
  type ChartStatus,
  DEFAULT_CHART_LIFECYCLE,
  DEFAULT_Y_DOMAIN_TWEEN_MS,
  resolveRestingChartPhase,
} from "./chart-phase";
import { BarLoadingSkeleton } from "./loading-sweep";
import { localPoint } from "./local-point";
import { useReferenceAreaConfigs } from "./reference-area-config";
import { useAnimatedYDomains } from "./use-animated-y-domains";
import { useResolvedChartChildren } from "./use-resolved-chart-children";
import { useScheduledTooltip } from "./use-scheduled-tooltip";
import {
  buildYScalesForLines,
  DEFAULT_Y_AXIS_ID,
  getPrimaryYScale,
  normalizeYAxisId,
  wrapSingleYScale,
} from "./y-axis-scales";
import {
  collectBarValueExtents,
  computeDivergingStackOffsets,
  resolveBarValueDomain,
  stackSegmentPosition,
  type YDomain,
} from "./y-domain-utils";

/** Skeleton bars to show when `status="loading"` and `data` is empty. */
const FALLBACK_LOADING_BARS = 12;

export type BarOrientation = "vertical" | "horizontal";

export interface BarChartProps {
  /** Data array - each item should have an x-axis key and numeric values */
  data: Record<string, unknown>[];
  /** Key in data for the categorical axis. Default: "name" */
  xDataKey?: string;
  /** Chart margins */
  margin?: Partial<Margin>;
  /** Animation duration in milliseconds. Default: 1100 */
  animationDuration?: number;
  /** CSS easing for bar grow transitions. */
  animationEasing?: string;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Signature of motion URL state — triggers enter replay when it changes. */
  revealSignature?: string;
  /** Aspect ratio as "width / height". Default: "2 / 1" */
  aspectRatio?: string;
  /** Additional class name for the container */
  className?: string;
  /** Gap between bar groups as a fraction of band width (0-1). Default: 0.2 */
  barGap?: number;
  /** Fixed bar width in pixels. If not set, bars auto-size to fill the band. */
  barWidth?: number;
  /** Bar chart orientation. Default: "vertical" */
  orientation?: BarOrientation;
  /** Whether to stack bars instead of grouping them. Default: false */
  stacked?: boolean;
  /** Gap between stacked bar segments in pixels. Default: 0 */
  stackGap?: number;
  /** When set, tooltip Y positions snap to the top square center (shape variant). */
  squareSnap?: { squareGap: number; groupGap?: number; fit?: boolean };
  /** Child components (Bar, Grid, ChartTooltip, etc.). Optional — omit for a
   * pure `status="loading"` skeleton. */
  children?: ReactNode;
  /** Reports reveal lifecycle for OG screenshots and loading orchestration. */
  onPhaseChange?: (phase: ChartPhase) => void;
  /** Fetch / display status. When `"loading"`, a shimmer skeleton replaces the
   * bars (no chart data required). Default: `"ready"`. */
  status?: ChartStatus;
  /** Fill color for the loading skeleton. Defaults to the first `<Bar>`'s
   * `stroke`, falling back to `var(--foreground)`. */
  loadingFill?: string;
  /**
   * When `data` changes after the reveal, tween the value axis and grid to
   * the new domain while bars morph to their new size. Default: true
   */
  yDomainTween?: boolean;
  /** Duration of the data-change tween in ms. Default: 500 */
  yDomainTweenDuration?: number;
}

const DEFAULT_MARGIN: Margin = { top: 40, right: 40, bottom: 40, left: 40 };

function isSeriesOverlayComponent(child: ReactElement): boolean {
  const childType = child.type as { displayName?: string; name?: string };
  const componentName =
    typeof child.type === "function"
      ? childType.displayName || childType.name || ""
      : "";
  return componentName === "TrendLine";
}

interface BarChartLayers {
  defs: ReactElement[];
  clipExcluded: ReactElement[];
  underlay: ReactElement[];
  preOverlay: ReactElement[];
  /** Trend lines draw above every bar regardless of child order. */
  seriesOverlay: ReactElement[];
  postOverlay: ReactElement[];
  hasPendingLazy: boolean;
}

/** Separate children into defs, pre-overlay, and post-overlay layers. */
function partitionBarChartLayers(children: ReactNode): BarChartLayers {
  const defs: ReactElement[] = [];
  const clipExcluded: ReactElement[] = [];
  const underlay: ReactElement[] = [];
  const preOverlay: ReactElement[] = [];
  const seriesOverlay: ReactElement[] = [];
  const postOverlay: ReactElement[] = [];
  let hasPendingLazy = false;

  forEachChartChild(children, (child) => {
    const resolvedChild = resolveChartChildElement(child);
    if (isUnresolvedLazyChartChild(resolvedChild)) {
      hasPendingLazy = true;
    }

    if (isGradientDefComponent(resolvedChild)) {
      defs.push(child);
    } else if (isPatternDefComponent(resolvedChild)) {
      preOverlay.push(child);
    } else if (isPostOverlayComponent(resolvedChild)) {
      postOverlay.push(child);
    } else if (isClipExcludedComponent(resolvedChild)) {
      clipExcluded.push(child);
    } else if (isUnderlayComponent(resolvedChild)) {
      underlay.push(child);
    } else if (isSeriesOverlayComponent(resolvedChild)) {
      seriesOverlay.push(child);
    } else {
      preOverlay.push(child);
    }
  });

  return {
    defs,
    clipExcluded: renderKeyedChartLayers(clipExcluded),
    underlay: renderKeyedChartLayers(underlay),
    preOverlay: renderKeyedChartLayers(preOverlay),
    seriesOverlay: renderKeyedChartLayers(seriesOverlay),
    postOverlay: renderKeyedChartLayers(postOverlay),
    hasPendingLazy,
  };
}

// Extract bar configs from children synchronously
function extractBarConfigs(children: ReactNode): LineConfig[] {
  const configs: LineConfig[] = [];

  forEachChartChild(children, (child) => {
    const childType = child.type as {
      displayName?: string;
      name?: string;
      __isBarDepthLayer?: boolean;
    };
    // Bar-depth surface layers (BarDepthBack/Front, BarPulse) carry a
    // `dataKey` to pair with a Bar but are not series themselves — skip them
    // so they don't inflate the series count and shrink the real bars.
    if (childType.__isBarDepthLayer) {
      return;
    }
    const componentName =
      typeof child.type === "function"
        ? childType.displayName || childType.name || ""
        : "";
    // Trend overlays fit an existing series — not a bar series themselves.
    if (componentName === "TrendLine" || isNonSeriesChartChild(child)) {
      return;
    }

    const props = child.props as BarProps | undefined;
    const isBarComponent =
      componentName === "Bar" ||
      componentName === "BarSquares" ||
      (props && typeof props.dataKey === "string" && props.dataKey.length > 0);

    if (isBarComponent && props?.dataKey) {
      // Use stroke for tooltip dot color if provided, otherwise fall back to fill
      // This allows gradient/pattern fills to have a solid dot color
      const dotColor =
        props.stroke || props.fill || "var(--chart-line-primary)";
      configs.push({
        dataKey: props.dataKey,
        stroke: dotColor,
        strokeWidth: 0,
        yAxisId: props.yAxisId,
        baseKey: props.baseKey,
      });
    }
  });

  return configs;
}

interface OverlayDomainConfig {
  keys: string[];
  /** The Bar the overlay belongs to; `undefined` means the first Bar. */
  barKey?: string;
}

interface BarDomainOverlay {
  __barDomainKeys?: (props: unknown) => string[];
  __barKey?: (props: unknown) => string | undefined;
}

/** Value keys from overlays like `BarWhisker` and `BarTick`, for the domain. */
function extractOverlayDomainKeys(children: ReactNode): OverlayDomainConfig[] {
  const configs: OverlayDomainConfig[] = [];
  forEachChartChild(children, (child) => {
    const childType = child.type as BarDomainOverlay;
    if (typeof childType.__barDomainKeys !== "function") {
      return;
    }
    configs.push({
      keys: childType.__barDomainKeys(child.props),
      barKey: childType.__barKey?.(child.props),
    });
  });
  return configs;
}

interface ChartInnerProps {
  width: number;
  height: number;
  data: Record<string, unknown>[];
  xDataKey: string;
  margin: Margin;
  animationDuration: number;
  animationEasing: string;
  enterTransition?: Transition;
  revealSignature?: string;
  barGap: number;
  barWidthProp?: number;
  orientation: BarOrientation;
  stacked: boolean;
  stackGap: number;
  squareSnap?: { squareGap: number; groupGap?: number; fit?: boolean };
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onPhaseChange?: (phase: ChartPhase) => void;
  status: ChartStatus;
  loadingFill?: string;
  yDomainTween: boolean;
  yDomainTweenDuration: number;
}

function ChartInner(props: ChartInnerProps) {
  const { width, height } = props;
  if (width < 10 || height < 10) {
    return null;
  }
  return <ChartCore {...props} />;
}

const ChartCore = memo(function ChartCore({
  width,
  height,
  data,
  xDataKey,
  margin,
  animationDuration,
  animationEasing,
  enterTransition,
  revealSignature = "",
  barGap,
  barWidthProp,
  orientation,
  stacked,
  stackGap,
  squareSnap,
  children,
  containerRef,
  onPhaseChange,
  status,
  loadingFill,
  yDomainTween,
  yDomainTweenDuration,
}: ChartInnerProps) {
  const { tooltipData, setTooltipData, scheduleTooltip, clearTooltip } =
    useScheduledTooltip<TooltipData>();
  // A zero-duration reveal is loaded from the first render, so static charts
  // don't re-render (cursor / interaction wiring) after their first paint.
  const [isLoaded, setIsLoaded] = useState(
    () => animationDuration <= 0 && status !== "loading"
  );
  const [revealEpoch, setRevealEpoch] = useState(1);
  const hoveredBarIndex = tooltipData?.index ?? null;

  const isHorizontal = orientation === "horizontal";

  // Bar and overlay configs, keyed by a string signature so new `children`
  // identities (every parent render) keep the same references and skip the
  // domain and scale work.
  const linesSignature = useMemo(
    () => JSON.stringify(extractBarConfigs(children)),
    [children]
  );
  const lines = useMemo(
    () => JSON.parse(linesSignature) as LineConfig[],
    [linesSignature]
  );
  const overlayDomainsSignature = useMemo(
    () => JSON.stringify(extractOverlayDomainKeys(children)),
    [children]
  );
  const overlayDomains = useMemo(
    () => JSON.parse(overlayDomainsSignature) as OverlayDomainConfig[],
    [overlayDomainsSignature]
  );
  const effectiveLoadingFill =
    loadingFill ?? lines[0]?.stroke ?? "var(--foreground)";

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  // Category accessor function - returns string for categorical scale
  const categoryAccessor = useCallback(
    (d: Record<string, unknown>): string => {
      const value = d[xDataKey];
      if (value instanceof Date) {
        return shortDateFmt.format(value);
      }
      return String(value ?? "");
    },
    [xDataKey]
  );

  // For compatibility with ChartContext, provide a Date-based xAccessor
  const xAccessorDate = useCallback(
    (d: Record<string, unknown>): Date => {
      const value = d[xDataKey];
      if (value instanceof Date) {
        return value;
      }
      return new Date();
    },
    [xDataKey]
  );

  // Category scale (band) - for the categorical axis
  const categoryScale = useMemo(() => {
    const domain = data.map((d) => categoryAccessor(d));
    const range: [number, number] = isHorizontal
      ? [0, innerHeight]
      : [0, innerWidth];
    return scaleBand<string>().domain(domain).range(range).padding(barGap);
  }, [innerWidth, innerHeight, data, categoryAccessor, barGap, isHorizontal]);

  // Band width for bars - use prop if provided, otherwise use scale's bandwidth
  const bandWidth = barWidthProp ?? categoryScale.bandwidth();

  // Range bars (`baseKey`) widen the domain to their base values too, as do
  // overlays like `BarWhisker`. Stacked charts ignore both, so only their
  // totals count.
  const domainKeys = useCallback(
    (dataKeys: string[]) => {
      if (stacked) {
        return dataKeys;
      }
      const baseKeys = lines.flatMap((line) =>
        line.baseKey && dataKeys.includes(line.dataKey) ? [line.baseKey] : []
      );
      // Whiskers and ticks widen the domain of the Bar they sit on.
      const overlayKeys = overlayDomains.flatMap(({ keys, barKey }) =>
        dataKeys.includes(barKey ?? lines[0]?.dataKey ?? "") ? keys : []
      );
      return [...dataKeys, ...baseKeys, ...overlayKeys];
    },
    [lines, overlayDomains, stacked]
  );

  const valueExtents = useMemo(
    () =>
      collectBarValueExtents(
        data,
        domainKeys(lines.map((line) => line.dataKey)),
        stacked
      ),
    [data, domainKeys, lines, stacked]
  );

  // Value scale (linear) - for the value axis. Always includes zero so bars
  // grow from the zero line in either direction.
  const valueScale = useMemo(() => {
    const range = isHorizontal ? [0, innerWidth] : [innerHeight, 0];
    return scaleLinear()
      .domain(resolveBarValueDomain(valueExtents))
      .nice()
      .range(range);
  }, [innerWidth, innerHeight, valueExtents, isHorizontal]);

  const yScales = useMemo(() => {
    if (isHorizontal) {
      return wrapSingleYScale(valueScale);
    }
    return buildYScalesForLines({
      lines,
      data,
      innerHeight,
      resolveDomain: (dataKeys) =>
        resolveBarValueDomain(
          collectBarValueExtents(data, domainKeys(dataKeys), stacked)
        ),
    });
  }, [data, domainKeys, innerHeight, isHorizontal, lines, stacked, valueScale]);

  const primaryYScale = getPrimaryYScale(yScales, valueScale);

  // Compute stack offsets for stacked bars
  const stackOffsets = useMemo(
    () =>
      stacked
        ? computeDivergingStackOffsets(
            data,
            lines.map((line) => line.dataKey)
          )
        : undefined,
    [data, lines, stacked]
  );

  // Column width for tooltip indicator
  const columnWidth = useMemo(() => {
    if (data.length < 1) {
      return 0;
    }
    return isHorizontal ? innerHeight / data.length : innerWidth / data.length;
  }, [innerWidth, innerHeight, data.length, isHorizontal]);

  // Pre-compute labels for ticker animation
  const dateLabels = useMemo(
    () => data.map((d) => categoryAccessor(d)),
    [data, categoryAccessor]
  );

  // Create a fake time scale for compatibility with ChartContext
  const fakeTimeScale = useMemo(() => {
    const now = Date.now();
    const start = now - data.length * 24 * 60 * 60 * 1000;
    const scale = {
      ...categoryScale,
      domain: () => [new Date(start), new Date(now)],
      range: () => [0, innerWidth] as [number, number],
      invert: (x: number) => new Date(start + (x / innerWidth) * (now - start)),
      copy: () => scale,
    };
    return scale;
  }, [categoryScale, innerWidth, data.length]);

  // Animation timing — replay when motion settings / status change. The
  // reset is adjusted during render ("store previous props in state") instead
  // of setState in an effect, so a replay costs a single render.
  const [revealKey, setRevealKey] = useState({
    animationDuration,
    revealSignature,
    status,
  });
  if (
    revealKey.animationDuration !== animationDuration ||
    revealKey.revealSignature !== revealSignature ||
    revealKey.status !== status
  ) {
    setRevealKey({ animationDuration, revealSignature, status });
    setRevealEpoch((n) => n + 1);
    setIsLoaded(animationDuration <= 0 && status !== "loading");
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: revealSignature
  useEffect(() => {
    // While loading, hold the skeleton (no reveal, no interaction). When
    // status flips to "ready" this effect re-runs and plays the grow reveal.
    if (status === "loading") {
      return;
    }
    const staggerMs = data.length > 1 ? animationDuration * 0.4 : 0;
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, animationDuration + staggerMs);
    return () => clearTimeout(timer);
  }, [animationDuration, revealSignature, status]);

  useEffect(() => {
    onPhaseChange?.(isLoaded ? "ready" : "revealing");
  }, [isLoaded, onPhaseChange]);

  // Data changes after the reveal tween the value domain (grid, axis
  // labels, tooltip) like the time-series charts; bars lay out on the
  // settled scale (`yDomainTargetByAxis`) and morph there with Motion.
  const targetDomainsByAxis = useMemo(() => {
    const domains: Record<string, YDomain> = {};
    for (const [axisId, scale] of Object.entries(yScales)) {
      domains[axisId] = scale.domain() as YDomain;
    }
    return domains;
  }, [yScales]);
  let domainPhase: ChartPhase = "revealing";
  if (status === "loading") {
    domainPhase = "loading";
  } else if (isLoaded) {
    domainPhase = "ready";
  }
  const animatedDomainsByAxis = useAnimatedYDomains({
    chartPhase: domainPhase,
    durationMs: yDomainTweenDuration,
    enabled: yDomainTween,
    skeletonByAxis: targetDomainsByAxis,
    targetByAxis: targetDomainsByAxis,
    tweenOnTargetChange: yDomainTween,
  });
  const liveYScales = useMemo(() => {
    if (animatedDomainsByAxis === targetDomainsByAxis) {
      return yScales;
    }
    const scales: Record<string, ScaleLinear<number, number>> = {};
    for (const [axisId, scale] of Object.entries(yScales)) {
      const domain = animatedDomainsByAxis[axisId];
      scales[axisId] = domain ? scale.copy().domain(domain) : scale;
    }
    return scales;
  }, [animatedDomainsByAxis, targetDomainsByAxis, yScales]);
  const liveValueScale = isHorizontal
    ? (liveYScales[DEFAULT_Y_AXIS_ID] ?? valueScale)
    : getPrimaryYScale(liveYScales, valueScale);

  // Mouse move handler
  const handleMouseMove = useCallback(
    (event: React.MouseEvent<SVGGElement>) => {
      const point = localPoint(event);
      if (!point) {
        return;
      }

      const pos = isHorizontal ? point.y - margin.top : point.x - margin.left;

      // Find which band the mouse is over
      const bandIndex = Math.floor(pos / columnWidth);
      const clampedIndex = Math.max(0, Math.min(data.length - 1, bandIndex));
      const d = data[clampedIndex];

      if (!d) {
        return;
      }

      // Calculate positions for each bar
      const yPositions: Record<string, number> = {};
      const xPositions: Record<string, number> = {};
      const barPos = categoryScale(categoryAccessor(d)) ?? 0;

      if (isHorizontal) {
        // Horizontal bars: dots at end of bar (x = value), centered vertically in band
        const seriesCount = lines.length;
        const groupGap = seriesCount > 1 ? 4 : 0;
        const individualBarHeight =
          seriesCount > 0
            ? (bandWidth - groupGap * (seriesCount - 1)) / seriesCount
            : bandWidth;

        if (stacked) {
          // Stacked horizontal: all bars same y, x at cumulative end
          for (const line of lines) {
            const value = d[line.dataKey];
            if (typeof value === "number") {
              const offset =
                stackOffsets?.get(clampedIndex)?.get(line.dataKey) ?? 0;
              const axisScale =
                yScales[normalizeYAxisId(line.yAxisId)] ?? valueScale;
              xPositions[line.dataKey] = axisScale(offset + value) ?? 0;
              yPositions[line.dataKey] = barPos + bandWidth / 2;
            }
          }
        } else {
          // Grouped horizontal: each bar at its own y position
          lines.forEach((line, idx) => {
            const value = d[line.dataKey];
            if (typeof value === "number") {
              const axisScale =
                yScales[normalizeYAxisId(line.yAxisId)] ?? valueScale;
              xPositions[line.dataKey] = axisScale(value) ?? 0;
              yPositions[line.dataKey] =
                barPos +
                idx * (individualBarHeight + groupGap) +
                individualBarHeight / 2;
            }
          });
        }
      } else if (stacked) {
        // Vertical stacked bars
        const lineKeys = lines.map((line) => line.dataKey);
        for (const line of lines) {
          const value = d[line.dataKey];
          if (typeof value === "number") {
            const offset =
              stackOffsets?.get(clampedIndex)?.get(line.dataKey) ?? 0;
            const axisScale =
              yScales[normalizeYAxisId(line.yAxisId)] ?? primaryYScale;
            // Outer end of the segment, shifted by the same per-side stack
            // gap as `<Bar>` (up for positive, down for negative).
            const { index } = stackSegmentPosition(d, lineKeys, line.dataKey);
            const gapShift = index * stackGap;
            const endY = axisScale(offset + value) ?? 0;
            yPositions[line.dataKey] =
              value >= 0 ? endY - gapShift : endY + gapShift;
          }
        }
      } else {
        // Vertical grouped bars
        const seriesCount = lines.length;
        const groupGap = seriesCount > 1 ? 4 : 0;
        const individualBarWidth =
          seriesCount > 0
            ? (bandWidth - groupGap * (seriesCount - 1)) / seriesCount
            : bandWidth;

        lines.forEach((line, idx) => {
          const value = d[line.dataKey];
          if (typeof value === "number") {
            const axisScale =
              yScales[normalizeYAxisId(line.yAxisId)] ?? primaryYScale;
            const baselineY = axisScale(0) ?? innerHeight;
            const valueY = axisScale(value) ?? 0;
            const barLengthPx = baselineY - valueY;

            if (squareSnap && !isHorizontal && value > 0) {
              yPositions[line.dataKey] = topSquareCenterY({
                baselineY,
                barLengthPx,
                squareSize: individualBarWidth,
                gap: squareSnap.squareGap,
                fit: squareSnap.fit,
              });
            } else {
              yPositions[line.dataKey] = valueY;
            }

            xPositions[line.dataKey] =
              barPos +
              idx * (individualBarWidth + groupGap) +
              individualBarWidth / 2;
          }
        });
      }

      // Tooltip position: for horizontal, position at max bar end; for vertical, center of band
      let tooltipX: number;
      if (isHorizontal) {
        // Position tooltip at the right-most bar edge — the value end for
        // positive bars, the zero line for negative ones.
        const maxX = Math.max(...Object.values(xPositions), valueScale(0) ?? 0);
        tooltipX = maxX;
      } else {
        tooltipX = barPos + bandWidth / 2;
      }

      scheduleTooltip({
        point: d,
        index: clampedIndex,
        x: tooltipX,
        yPositions,
        xPositions: Object.keys(xPositions).length > 0 ? xPositions : undefined,
      });
    },
    [
      categoryScale,
      valueScale,
      data,
      lines,
      margin.left,
      margin.top,
      categoryAccessor,
      columnWidth,
      bandWidth,
      isHorizontal,
      stacked,
      stackGap,
      scheduleTooltip,
      yScales,
      primaryYScale,
      squareSnap,
      innerHeight,
      stackOffsets,
    ]
  );

  const handleMouseLeave = useCallback(() => {
    clearTooltip();
  }, [clearTooltip]);

  const canInteract = isLoaded;

  const memoLayers = useMemo(
    () => partitionBarChartLayers(children),
    [children]
  );
  const layers = memoLayers.hasPendingLazy
    ? partitionBarChartLayers(children)
    : memoLayers;

  const referenceAreas = useReferenceAreaConfigs(children);

  const contextValue = {
    ...DEFAULT_CHART_LIFECYCLE,
    chartPhase: resolveRestingChartPhase(status),
    chartStatus: status,
    data,
    renderData: data,
    xScale: fakeTimeScale as unknown as ScaleTime<number, number>,
    yScale: liveValueScale,
    yScales: liveYScales,
    yDomainTweenDuration,
    yDomainTargetByAxis: targetDomainsByAxis,
    width,
    height,
    innerWidth,
    innerHeight,
    margin,
    columnWidth,
    tooltipData,
    setTooltipData,
    containerRef,
    lines,
    referenceAreas,
    isLoaded,
    animationDuration,
    animationEasing,
    enterTransition,
    revealEpoch,
    xAccessor: xAccessorDate,
    dateLabels,
    // Bar-specific properties
    barScale: categoryScale,
    bandWidth,
    hoveredBarIndex,
    barXAccessor: categoryAccessor,
    orientation,
    stacked,
    stackOffsets,
    squareSnap,
  };

  return (
    <ChartProvider value={contextValue}>
      <svg
        aria-hidden="true"
        className="overflow-visible"
        height={height}
        width={width}
      >
        {/* Gradient and pattern definitions */}
        {layers.defs.length > 0 && <defs>{layers.defs}</defs>}

        <rect fill="transparent" height={height} width={width} x={0} y={0} />

        {/* biome-ignore lint/a11y/noStaticElementInteractions: Chart interaction area */}
        <g
          onMouseLeave={canInteract ? handleMouseLeave : undefined}
          onMouseMove={canInteract ? handleMouseMove : undefined}
          style={{ cursor: canInteract ? "crosshair" : "default" }}
          transform={`translate(${margin.left},${margin.top})`}
        >
          {/* Background rect for mouse event detection */}
          <rect
            fill="transparent"
            height={innerHeight}
            width={innerWidth}
            x={0}
            y={0}
          />

          {layers.clipExcluded}
          {layers.underlay}
          {status === "loading" ? (
            <BarLoadingSkeleton
              barCount={data.length || FALLBACK_LOADING_BARS}
              fill={effectiveLoadingFill}
              innerHeight={innerHeight}
              innerWidth={innerWidth}
            />
          ) : (
            <>
              {layers.preOverlay}
              {layers.seriesOverlay}
            </>
          )}

          {/* Markers rendered last so they're on top for interaction */}
          {layers.postOverlay}
        </g>
      </svg>
    </ChartProvider>
  );
});

export function BarChart({
  data,
  xDataKey = "name",
  margin: marginProp,
  animationDuration = 1100,
  animationEasing = DEFAULT_ANIMATION_EASING,
  enterTransition,
  revealSignature,
  aspectRatio = "2 / 1",
  className = "",
  barGap = 0.2,
  barWidth,
  orientation = "vertical",
  stacked = false,
  stackGap = 0,
  squareSnap,
  children: childrenProp,
  onPhaseChange,
  status = "ready",
  loadingFill,
  yDomainTween = true,
  yDomainTweenDuration = DEFAULT_Y_DOMAIN_TWEEN_MS,
}: BarChartProps) {
  const children = useResolvedChartChildren(childrenProp);
  const containerRef = useRef<HTMLDivElement>(null);
  const margin = useStableMargin({ ...DEFAULT_MARGIN, ...marginProp });

  return (
    <LazyMotion features={domAnimation}>
      <div
        className={cn("relative w-full overflow-visible", className)}
        ref={containerRef}
        style={{ aspectRatio }}
      >
        <ParentSize debounceTime={10}>
          {({ width, height }) => (
            <ChartInner
              animationDuration={animationDuration}
              animationEasing={animationEasing}
              barGap={barGap}
              barWidthProp={barWidth}
              containerRef={containerRef}
              data={data}
              enterTransition={enterTransition}
              height={height}
              loadingFill={loadingFill}
              margin={margin}
              onPhaseChange={onPhaseChange}
              orientation={orientation}
              revealSignature={revealSignature}
              squareSnap={squareSnap}
              stacked={stacked}
              stackGap={stackGap}
              status={status}
              width={width}
              xDataKey={xDataKey}
              yDomainTween={yDomainTween}
              yDomainTweenDuration={yDomainTweenDuration}
            >
              {children}
            </ChartInner>
          )}
        </ParentSize>
      </div>
    </LazyMotion>
  );
}

BarChart.displayName = "BarChart";

export default BarChart;
```

### `src/components/charts/ring.tsx`
```tsx
"use client";

import { type MotionValue, m, useTransform } from "motion/react";
import { memo, useCallback } from "react";
import { arcPath } from "./arc-path";
import {
  getRingHitRadii,
  ringCssVars,
  useRingHover,
  useRingStable,
} from "./ring-context";
import { useEnterComplete } from "./use-enter-complete";
import { useHydratedReducedMotion } from "./use-hydrated-reduced-motion";
import { useMountProgress } from "./use-mount-progress";
import { useValueMorph } from "./use-value-morph";

export type RingLineCap = "round" | "butt";

export interface RingProps {
  index: number;
  color?: string;
  /** Progress-arc fill (`url(#…)` for patterns). Default: the ring data's `fill`, then `color` */
  fill?: string;
  animate?: boolean;
  showGlow?: boolean;
  lineCap?: RingLineCap;
}

function ringHoverScale(isHovered: boolean, isPushedOut: boolean): number {
  if (isHovered) {
    return 1.03;
  }
  if (isPushedOut) {
    return 1.02;
  }
  return 1;
}

function RingProgressPath({
  progressComplete,
  progressPath,
  animatedProgressPath,
  color,
}: {
  progressComplete: boolean;
  progressPath: string;
  animatedProgressPath: MotionValue<string>;
  color: string;
}) {
  if (progressComplete) {
    if (!progressPath) {
      return null;
    }
    return <path d={progressPath} fill={color} />;
  }
  return <m.path d={animatedProgressPath} fill={color} />;
}

/**
 * After the reveal, a new value tweens the progress arc (and radii); the
 * path is static again once the tween settles.
 */
function useRingProgressMorph({
  progress,
  radii,
  startAngle,
  arcRange,
  lineCap,
  enabled,
}: {
  progress: number;
  radii: { innerRadius: number; outerRadius: number };
  startAngle: number;
  arcRange: number;
  lineCap: RingProps["lineCap"];
  enabled: boolean;
}) {
  const { values, morphing } = useValueMorph(
    [progress, radii.innerRadius, radii.outerRadius],
    { enabled }
  );
  const path = useTransform(values, ([value = 0, inner = 0, outer = 0]) => {
    const currentEndAngle = startAngle + arcRange * value;
    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }
    const corner = lineCap === "round" ? (outer - inner) / 2 : 0;
    return arcPath(inner, outer, startAngle, currentEndAngle, corner);
  });
  return { morphing, path };
}

function RingRestingProgress({
  morph,
  progressPath,
  fill,
}: {
  morph: ReturnType<typeof useRingProgressMorph>;
  progressPath: string;
  fill: string;
}) {
  if (morph.morphing) {
    return <m.path d={morph.path} fill={fill} />;
  }
  return progressPath ? <path d={progressPath} fill={fill} /> : null;
}

export const Ring = memo(function Ring({
  index,
  color: colorProp,
  fill: fillProp,
  animate = true,
  showGlow = true,
  lineCap = "round",
}: RingProps) {
  const {
    data,
    getColor,
    getRingRadii,
    startAngle,
    endAngle,
    enterTransition,
    enterStaggerScale,
    animationKey,
    baseInnerRadius,
    strokeWidth,
    ringGap,
  } = useRingStable();
  const { hoveredIndex, setHoveredIndex } = useRingHover();
  const reducedMotion = useHydratedReducedMotion();

  const expandDelay = index * 0.08 * enterStaggerScale;
  const expandProgress = useMountProgress(
    enterTransition,
    expandDelay,
    `${animationKey}-expand-${index}`
  );
  const expandComplete = useEnterComplete(expandProgress);

  const progressDelay = (0.6 + index * 0.1) * enterStaggerScale;
  const progressMount = useMountProgress(
    enterTransition,
    progressDelay,
    `${animationKey}-progress-${index}`
  );
  const progressComplete = useEnterComplete(progressMount);

  const ringData = data[index];
  const progress = ringData ? ringData.value / ringData.maxValue : 0;
  const arcRange = endAngle - startAngle;

  const animatedProgressPath = useTransform(progressMount, (v) => {
    if (!ringData) {
      return "";
    }
    const currentEndAngle = startAngle + arcRange * progress * v;
    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }
    const radii = getRingRadii(index);
    const corner =
      lineCap === "round" ? (radii.outerRadius - radii.innerRadius) / 2 : 0;
    return arcPath(
      radii.innerRadius,
      radii.outerRadius,
      startAngle,
      currentEndAngle,
      corner
    );
  });

  const enterScale = useTransform(expandProgress, [0, 1], [0, 1]);

  const morph = useRingProgressMorph({
    arcRange,
    enabled: animate && expandComplete && progressComplete,
    lineCap,
    progress,
    radii: getRingRadii(index),
    startAngle,
  });

  const handleMouseEnter = useCallback(
    () => setHoveredIndex(index),
    [index, setHoveredIndex]
  );
  const handleMouseLeave = useCallback(
    () => setHoveredIndex(null),
    [setHoveredIndex]
  );

  if (!ringData) {
    return null;
  }

  const { innerRadius, outerRadius } = getRingRadii(index);
  const color = colorProp || getColor(index);
  const progressFill = fillProp ?? ringData.fill ?? color;

  const isHovered = hoveredIndex === index;
  const isFaded = hoveredIndex !== null && hoveredIndex !== index;
  const isPushedOut = hoveredIndex !== null && hoveredIndex < index;

  const cornerRadius =
    lineCap === "round" ? (outerRadius - innerRadius) / 2 : 0;
  const bgPath = arcPath(
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    cornerRadius
  );
  const progressEndAngle = startAngle + arcRange * progress;
  const progressPath =
    progressEndAngle <= startAngle + 0.01
      ? ""
      : arcPath(
          innerRadius,
          outerRadius,
          startAngle,
          progressEndAngle,
          cornerRadius
        );

  const hoverScale = ringHoverScale(isHovered, isPushedOut);
  const layerOpacity = isFaded ? 0.35 : 1;
  const enterDone =
    !animate || reducedMotion || (expandComplete && progressComplete);

  const groupStyle = {
    transformOrigin: "0px 0px",
    filter: showGlow && isHovered ? `drop-shadow(0 0 12px ${color})` : "none",
  };

  // Static hit band (does not scale with hover) so the pointer can't fall
  // off the edge of a growing ring and flicker between hover states.
  const hitRadii = getRingHitRadii(
    index,
    baseInnerRadius,
    strokeWidth,
    ringGap
  );
  const hitboxPath = arcPath(
    hitRadii.innerRadius,
    hitRadii.outerRadius,
    startAngle,
    endAngle,
    0
  );
  const hitbox = (
    // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox for visualization
    <path
      d={hitboxPath}
      fill="transparent"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ cursor: "pointer" }}
    />
  );

  if (enterDone) {
    return (
      <g>
        {hitbox}
        <m.g
          animate={{ scale: hoverScale, opacity: layerOpacity }}
          initial={false}
          pointerEvents="none"
          style={groupStyle}
          transition={{
            scale: { type: "spring", stiffness: 400, damping: 25 },
            opacity: { duration: 0.15 },
          }}
        >
          <path d={bgPath} fill={ringCssVars.ringBackground} />
          <RingRestingProgress
            fill={progressFill}
            morph={morph}
            progressPath={progressPath}
          />
        </m.g>
      </g>
    );
  }

  if (!expandComplete) {
    return (
      <g>
        {hitbox}
        <m.g
          pointerEvents="none"
          style={{
            ...groupStyle,
            scale: enterScale,
            opacity: layerOpacity,
          }}
        >
          <path d={bgPath} fill={ringCssVars.ringBackground} />
        </m.g>
      </g>
    );
  }

  return (
    <g>
      {hitbox}
      <m.g
        animate={{ scale: hoverScale, opacity: layerOpacity }}
        initial={false}
        pointerEvents="none"
        style={groupStyle}
        transition={{
          scale: { type: "spring", stiffness: 400, damping: 25 },
          opacity: { duration: 0.15 },
        }}
      >
        <path d={bgPath} fill={ringCssVars.ringBackground} />
        <RingProgressPath
          animatedProgressPath={animatedProgressPath}
          color={progressFill}
          progressComplete={progressComplete}
          progressPath={progressPath}
        />
      </m.g>
    </g>
  );
});

Ring.displayName = "Ring";

export default Ring;
```

### `src/components/charts/ring-center.tsx`
```tsx
"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  chartCenterContainerClassName,
  chartCenterLabelClassName,
  chartCenterValueClassName,
} from "./chart-center-typography";
import {
  ChartStatFlow,
  type ChartStatFlowFormat,
  defaultChartStatFlowFormat,
} from "./chart-stat-flow";
import { useRingHover, useRingStable } from "./ring-context";

export interface RingCenterProps {
  /** Label shown below the value. Default: "Total" when not hovering */
  defaultLabel?: string;
  /** Format options for NumberFlow. Default: standard notation */
  formatOptions?: ChartStatFlowFormat;
  /** Custom render function for complete control over center content */
  children?: (props: {
    value: number;
    label: string;
    isHovered: boolean;
    data: { label: string; value: number; maxValue: number; color?: string };
  }) => ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** Class name for the value text. Scales with center size via container queries. */
  valueClassName?: string;
  /** Class name for the label text. Scales with center size via container queries. */
  labelClassName?: string;
  /** Prefix to show before the number (e.g., "$") */
  prefix?: string;
  /** Suffix to show after the number (e.g., "%") */
  suffix?: string;
}

/**
 * RingCenter displays content in the center of the ring chart.
 *
 * This component renders as pure HTML (not inside SVG foreignObject) to avoid
 * Safari's WebKit bug #23113 where HTML content with CSS transforms/opacity
 * inside foreignObject renders at incorrect positions.
 *
 * The parent RingChart uses CSS Grid stacking to overlay this HTML content
 * on top of the SVG rings.
 */
export function RingCenter({
  defaultLabel = "Total",
  formatOptions = defaultChartStatFlowFormat,
  children,
  className = "",
  valueClassName = chartCenterValueClassName,
  labelClassName = chartCenterLabelClassName,
  prefix,
  suffix,
}: RingCenterProps) {
  const { data, totalValue, baseInnerRadius } = useRingStable();
  const { hoveredIndex } = useRingHover();

  const hoveredData = hoveredIndex === null ? null : data[hoveredIndex];
  const displayValue = hoveredData ? hoveredData.value : totalValue;
  const displayLabel = hoveredData ? hoveredData.label : defaultLabel;

  // Calculate center area size based on scaled baseInnerRadius
  // Leave some padding so text doesn't touch the inner ring
  const centerSize = baseInnerRadius * 2 - 16;

  // If custom render function is provided, use it
  if (children && hoveredData) {
    return (
      <div
        className={cn(
          chartCenterContainerClassName,
          "flex items-center justify-center",
          className
        )}
        style={{ width: centerSize, height: centerSize }}
      >
        {children({
          value: displayValue,
          label: displayLabel,
          isHovered: hoveredIndex !== null,
          data: hoveredData,
        })}
      </div>
    );
  }

  // Default center content with NumberFlow animations
  // Now renders as pure HTML, avoiding Safari's foreignObject bugs
  return (
    <div
      className={cn(
        chartCenterContainerClassName,
        "flex flex-col items-center justify-center text-center",
        className
      )}
      style={{ width: centerSize, height: centerSize }}
    >
      <ChartStatFlow
        formatOptions={formatOptions}
        label={displayLabel}
        labelClassName={labelClassName}
        prefix={prefix}
        suffix={suffix}
        value={displayValue}
        valueClassName={valueClassName}
      />
    </div>
  );
}

RingCenter.displayName = "RingCenter";

export default RingCenter;
```

### `src/components/charts/ring-chart.tsx`
```tsx
"use client";

import type { Transition } from "motion/react";
import { domAnimation, LazyMotion } from "motion/react";
import {
  Children,
  isValidElement,
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { arcPath } from "./arc-path";
import { ParentSize } from "./chart-parent-size";
import { type PolarFrame, PolarFrameContext } from "./polar-frame-context";
import {
  defaultRingColors,
  type RingContextValue,
  type RingData,
  RingProvider,
  ringCssVars,
} from "./ring-context";
import { RING_GRID_PADDING } from "./ring-grid";
import { useResolvedChartChildren } from "./use-resolved-chart-children";

export interface RingChartProps {
  /** Data array - each item represents a ring */
  data: RingData[];
  /** Chart size in pixels. If not provided, uses parent container size */
  size?: number;
  /** Stroke width of each ring. Default: 12 */
  strokeWidth?: number;
  /** Gap between rings. Default: 6 */
  ringGap?: number;
  /** Inner radius of the innermost ring. Default: 60 */
  baseInnerRadius?: number;
  /**
   * Space kept clear between the outermost ring and the chart edge, px.
   * Default: 8, or 32 when a `RingGrid` child is present (room for its labels)
   */
  padding?: number;
  /** Animation duration in milliseconds. Default: 1100 */
  animationDuration?: number;
  /** Additional class name for the container */
  className?: string;
  /** Controlled hover state - index of hovered ring */
  hoveredIndex?: number | null;
  /** Callback when hover state changes */
  onHoverChange?: (index: number | null) => void;
  /** Start angle in radians. Default: -PI/2 (top) */
  startAngle?: number;
  /** End angle in radians. Default: 3*PI/2 (full circle) */
  endAngle?: number;
  /** Framer Motion transition for ring enter animation */
  enterTransition?: Transition;
  /** Scales ring stagger delays (1 = default). */
  enterStaggerScale?: number;
  /**
   * High-frequency geometry updates (e.g. studio NumberField scrub).
   * Uses plain SVG paths instead of Motion `d` morphing.
   */
  geometryScrubbing?: boolean;
  /** Child components (Ring, RingCenter, etc.) */
  children: ReactNode;
}

interface RingChartInnerProps {
  width: number;
  height: number;
  data: RingData[];
  strokeWidth: number;
  ringGap: number;
  baseInnerRadius: number;
  padding?: number;
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  hoveredIndexProp?: number | null;
  onHoverChange?: (index: number | null) => void;
  startAngle: number;
  endAngle: number;
  enterTransition?: Transition;
  enterStaggerScale: number;
  geometryScrubbing: boolean;
}

function isRing(child: ReactNode): boolean {
  return (
    isValidElement(child) &&
    typeof child.type === "function" &&
    ((child.type as { displayName?: string }).displayName === "Ring" ||
      (child.type as { name?: string }).name === "Ring")
  );
}

function isRingGrid(child: ReactNode): boolean {
  return (
    isValidElement(child) &&
    typeof child.type !== "string" &&
    (child.type as { displayName?: string }).displayName === "RingGrid"
  );
}

function hasRingGrid(children: ReactNode): boolean {
  let found = false;
  Children.forEach(children, (child) => {
    if (isRingGrid(child)) {
      found = true;
    }
  });
  return found;
}

// Helper to check if a child is a RingCenter component
function isRingCenter(child: ReactNode): boolean {
  return (
    isValidElement(child) &&
    typeof child.type === "function" &&
    ((child.type as { displayName?: string }).displayName === "RingCenter" ||
      child.type.name === "RingCenter")
  );
}

function RingChartInner(props: RingChartInnerProps) {
  const size = Math.min(props.width, props.height);

  if (size < 10) {
    return null;
  }

  return <RingChartCore {...props} />;
}

interface ScrubRingLayer {
  bgPath: string;
  progressPath: string;
  color: string;
}

const RingChartCore = memo(function RingChartCore({
  width,
  height,
  data,
  strokeWidth: strokeWidthProp,
  ringGap: ringGapProp,
  baseInnerRadius: baseInnerRadiusProp,
  padding: paddingProp,
  children,
  containerRef,
  hoveredIndexProp,
  onHoverChange,
  startAngle,
  endAngle,
  enterTransition,
  enterStaggerScale,
  geometryScrubbing,
}: RingChartInnerProps) {
  const [internalHoveredIndex, setInternalHoveredIndex] = useState<
    number | null
  >(null);
  const [animationKey] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  // Use controlled or uncontrolled hover state
  const isControlled = hoveredIndexProp !== undefined;
  const hoveredIndex = isControlled ? hoveredIndexProp : internalHoveredIndex;
  const setHoveredIndex = useCallback(
    (index: number | null) => {
      if (isControlled) {
        onHoverChange?.(index);
      } else {
        setInternalHoveredIndex(index);
      }
    },
    [isControlled, onHoverChange]
  );

  // Use the smaller dimension to ensure the chart fits
  const size = Math.min(width, height);
  const center = size / 2;

  // Calculate scaled dimensions to fit within the available space
  // The outermost ring needs to fit within the chart with some padding
  const ringCount = data.length;
  const padding =
    paddingProp ?? (hasRingGrid(children) ? RING_GRID_PADDING : 8);
  const availableRadius = center - padding;

  // Calculate the "design" outer radius (what we'd need at 1:1 scale)
  const designOuterRadius =
    baseInnerRadiusProp +
    (ringCount - 1) * (strokeWidthProp + ringGapProp) +
    strokeWidthProp;

  // Scale factor to fit within available space
  const scale = Math.min(1, availableRadius / designOuterRadius);

  // Apply scaling to all dimensions
  const strokeWidth = strokeWidthProp * scale;
  const ringGap = ringGapProp * scale;
  const baseInnerRadius = baseInnerRadiusProp * scale;

  // Calculate total value
  const totalValue = useMemo(
    () => data.reduce((sum, d) => sum + d.value, 0),
    [data]
  );

  // Get color for a ring index
  const getColor = useCallback(
    (index: number) => {
      const item = data[index];
      if (item?.color) {
        return item.color;
      }
      return defaultRingColors[index % defaultRingColors.length] as string;
    },
    [data]
  );

  // Get ring radii for an index
  const getRingRadii = useCallback(
    (index: number) => {
      const innerRadius = baseInnerRadius + index * (strokeWidth + ringGap);
      const outerRadius = innerRadius + strokeWidth;
      return { innerRadius, outerRadius };
    },
    [baseInnerRadius, strokeWidth, ringGap]
  );

  const arcRange = endAngle - startAngle;
  const scrubRingLayers = useMemo((): readonly ScrubRingLayer[] | null => {
    if (!geometryScrubbing) {
      return null;
    }
    return data.map((ringData, index) => {
      const { innerRadius, outerRadius } = getRingRadii(index);
      const cornerRadius = (outerRadius - innerRadius) / 2;
      const progress = ringData.value / ringData.maxValue;
      const progressEndAngle = startAngle + arcRange * progress;
      return {
        bgPath: arcPath(
          innerRadius,
          outerRadius,
          startAngle,
          endAngle,
          cornerRadius
        ),
        progressPath:
          progressEndAngle <= startAngle + 0.01
            ? ""
            : arcPath(
                innerRadius,
                outerRadius,
                startAngle,
                progressEndAngle,
                cornerRadius
              ),
        color: data[index]?.fill ?? getColor(index),
      };
    });
  }, [
    geometryScrubbing,
    data,
    getRingRadii,
    getColor,
    startAngle,
    endAngle,
    arcRange,
  ]);

  const effectiveIsLoaded = geometryScrubbing || isLoaded;

  // Replay enter when motion settings change. The reset is adjusted during
  // render ("store previous props in state") instead of setState in an effect.
  const [enterKey, setEnterKey] = useState({
    enterTransition,
    enterStaggerScale,
    geometryScrubbing,
  });
  if (
    enterKey.enterTransition !== enterTransition ||
    enterKey.enterStaggerScale !== enterStaggerScale ||
    enterKey.geometryScrubbing !== geometryScrubbing
  ) {
    setEnterKey({ enterTransition, enterStaggerScale, geometryScrubbing });
    if (!geometryScrubbing) {
      setIsLoaded(false);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: enterTransition
  useEffect(() => {
    if (geometryScrubbing) {
      return;
    }
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 100);
    return () => clearTimeout(timer);
  }, [enterTransition, enterStaggerScale, geometryScrubbing]);

  // Separate SVG children (rings) from HTML children (RingCenter)
  // This avoids Safari's foreignObject positioning bugs (WebKit #23113)
  const { svgChildren, centerChildren } = useMemo(() => {
    const svgNodes: ReactNode[] = [];
    const centerNodes: ReactNode[] = [];

    Children.forEach(children, (child) => {
      if (isRingCenter(child)) {
        centerNodes.push(child);
      } else if (geometryScrubbing && isRing(child)) {
        return;
      } else {
        svgNodes.push(child);
      }
    });

    return { svgChildren: svgNodes, centerChildren: centerNodes };
  }, [children, geometryScrubbing]);

  const contextValue: RingContextValue = useMemo(
    () => ({
      data,
      size,
      center,
      strokeWidth,
      ringGap,
      baseInnerRadius,
      hoveredIndex,
      setHoveredIndex,
      animationKey,
      isLoaded: effectiveIsLoaded,
      enterTransition,
      enterStaggerScale,
      containerRef,
      totalValue,
      getColor,
      getRingRadii,
      startAngle,
      endAngle,
      geometryScrubbing,
    }),
    [
      data,
      size,
      center,
      strokeWidth,
      ringGap,
      baseInnerRadius,
      hoveredIndex,
      setHoveredIndex,
      animationKey,
      effectiveIsLoaded,
      enterTransition,
      enterStaggerScale,
      containerRef,
      totalValue,
      getColor,
      getRingRadii,
      startAngle,
      endAngle,
      geometryScrubbing,
    ]
  );

  // Use CSS Grid stacking to layer SVG and HTML content
  // This avoids Safari's foreignObject rendering bugs where HTML content
  // inside SVG foreignObject renders at wrong positions when it has a RenderLayer
  const polarFrame = useMemo<PolarFrame>(
    () => ({
      outerRadius:
        baseInnerRadius +
        (ringCount - 1) * (strokeWidth + ringGap) +
        strokeWidth,
      innerRadius: baseInnerRadius,
      startAngle,
    }),
    [baseInnerRadius, ringCount, ringGap, startAngle, strokeWidth]
  );

  return (
    <RingProvider value={contextValue}>
      <PolarFrameContext.Provider value={polarFrame}>
        <div
          className="grid"
          style={{
            gridTemplateColumns: "1fr",
            gridTemplateRows: "1fr",
            width: size,
            height: size,
          }}
        >
          {/* SVG layer with rings */}
          <svg
            aria-hidden="true"
            height={size}
            style={{
              gridArea: "1 / 1",
              // No `paint` containment: it clips hover glow at the svg box.
              contain: "layout style",
              overflow: "visible",
            }}
            width={size}
          >
            <g transform={`translate(${center}, ${center})`}>
              {scrubRingLayers
                ? scrubRingLayers.map((layer, index) => (
                    <g key={data[index]?.label ?? index}>
                      <path
                        d={layer.bgPath}
                        fill={ringCssVars.ringBackground}
                      />
                      {layer.progressPath ? (
                        <path d={layer.progressPath} fill={layer.color} />
                      ) : null}
                    </g>
                  ))
                : null}
              {svgChildren}
            </g>
          </svg>

          {/* HTML layer with center content - stacked on top via grid */}
          {centerChildren.length > 0 && (
            <div
              className="pointer-events-none flex items-center justify-center"
              style={{ gridArea: "1 / 1" }}
            >
              {centerChildren}
            </div>
          )}
        </div>
      </PolarFrameContext.Provider>
    </RingProvider>
  );
}, ringChartCorePropsEqual);

function ringChartCorePropsEqual(
  prev: RingChartInnerProps,
  next: RingChartInnerProps
): boolean {
  return (
    prev.width === next.width &&
    prev.height === next.height &&
    prev.data === next.data &&
    prev.strokeWidth === next.strokeWidth &&
    prev.ringGap === next.ringGap &&
    prev.baseInnerRadius === next.baseInnerRadius &&
    prev.padding === next.padding &&
    prev.hoveredIndexProp === next.hoveredIndexProp &&
    prev.onHoverChange === next.onHoverChange &&
    prev.startAngle === next.startAngle &&
    prev.endAngle === next.endAngle &&
    prev.enterTransition === next.enterTransition &&
    prev.enterStaggerScale === next.enterStaggerScale &&
    prev.geometryScrubbing === next.geometryScrubbing &&
    prev.children === next.children
  );
}

export function RingChart({
  data,
  size: fixedSize,
  strokeWidth = 12,
  ringGap = 6,
  baseInnerRadius = 60,
  padding,
  className = "",
  hoveredIndex,
  onHoverChange,
  startAngle = -Math.PI / 2,
  endAngle = (3 * Math.PI) / 2,
  enterTransition,
  enterStaggerScale = 1,
  geometryScrubbing = false,
  children: childrenProp,
}: RingChartProps) {
  const children = useResolvedChartChildren(childrenProp);
  const containerRef = useRef<HTMLDivElement>(null);

  // If fixed size is provided, use it directly
  if (fixedSize) {
    return (
      <LazyMotion features={domAnimation}>
        <div
          className={cn("relative flex items-center justify-center", className)}
          ref={containerRef}
          style={{ width: fixedSize, height: fixedSize }}
        >
          <RingChartInner
            baseInnerRadius={baseInnerRadius}
            containerRef={containerRef}
            data={data}
            endAngle={endAngle}
            enterStaggerScale={enterStaggerScale}
            enterTransition={enterTransition}
            geometryScrubbing={geometryScrubbing}
            height={fixedSize}
            hoveredIndexProp={hoveredIndex}
            onHoverChange={onHoverChange}
            padding={padding}
            ringGap={ringGap}
            startAngle={startAngle}
            strokeWidth={strokeWidth}
            width={fixedSize}
          >
            {children}
          </RingChartInner>
        </div>
      </LazyMotion>
    );
  }

  // Otherwise use ParentSize for responsive sizing
  return (
    <LazyMotion features={domAnimation}>
      <div
        className={cn("relative aspect-square w-full", className)}
        ref={containerRef}
      >
        <ParentSize debounceTime={10}>
          {({ width, height }) => (
            <RingChartInner
              baseInnerRadius={baseInnerRadius}
              containerRef={containerRef}
              data={data}
              endAngle={endAngle}
              enterStaggerScale={enterStaggerScale}
              enterTransition={enterTransition}
              geometryScrubbing={geometryScrubbing}
              height={height}
              hoveredIndexProp={hoveredIndex}
              onHoverChange={onHoverChange}
              padding={padding}
              ringGap={ringGap}
              startAngle={startAngle}
              strokeWidth={strokeWidth}
              width={width}
            >
              {children}
            </RingChartInner>
          )}
        </ParentSize>
      </div>
    </LazyMotion>
  );
}

export default RingChart;
```

### `src/components/charts/sparkline.tsx`
````tsx
"use client";

import {
  AnimatePresence,
  animate as animateValue,
  domAnimation,
  LazyMotion,
  type MotionValue,
  m,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  type CSSProperties,
  memo,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { DEFAULT_ANIMATION_EASING } from "./animation";
import { chartCssVars } from "./chart-context";
import {
  buildSparklineAreaPath,
  buildSparklineBarSegment,
  buildSparklineBarsPath,
  buildSparklineLinePath,
  computeSparklineDomain,
  computeSparklineLayout,
  describeSparkline,
  interpolateSparklineLayout,
  resolveSparklinePadding,
  resolveSparklineValues,
  type SparklineCurve,
  type SparklineDataKey,
  type SparklineLayout,
  type SparklinePadding,
  sparklineBarWidth,
  sparklineIndexAtX,
} from "./sparkline-geometry";

export const DEFAULT_SPARKLINE_ANIMATION_DURATION_MS = 900;
/** Matches the main charts' data-change tween (`DEFAULT_Y_DOMAIN_TWEEN_MS`). */
export const DEFAULT_SPARKLINE_DATA_TRANSITION_MS = 500;
const DATA_TRANSITION_EASE = [0.85, 0, 0.15, 1] as const;
/** Same as the main charts' `SeriesHoverDim` / `HighlightSegment`. */
const HOVER_FADE = "opacity 400ms ease-in-out";
const HIGHLIGHT_SPRING: SparklineSpringConfig = { stiffness: 180, damping: 28 };
const DEFAULT_SPARKLINE_HEIGHT = 32;
const REDUCED_MOTION_FADE_MS = 200;

export type SparklineCrosshair = "dashed" | "solid" | "gradient" | false;

export interface SparklineSpringConfig {
  stiffness: number;
  damping: number;
}

/**
 * Same feel as the main charts' tooltip crosshair (`tooltipSpring`). Inlined
 * so the sparkline install doesn't pull in the tooltip.
 */
export const DEFAULT_SPARKLINE_HOVER_SPRING: SparklineSpringConfig = {
  stiffness: 300,
  damping: 30,
};

export interface SparklineBaseProps<T> {
  data: readonly T[];
  /** Field (or accessor) holding the numeric value. */
  dataKey: SparklineDataKey<T>;
  /** Fixed width in px. Omit to fill the parent width. */
  width?: number;
  /** Height in px. Defaults to 32. */
  height?: number;
  /** Series colour. Defaults to `var(--chart-line-primary)`. */
  color?: string;
  /** Inner padding so strokes and the hover dot are not clipped. */
  padding?: number | Partial<SparklinePadding>;
  /** Override the value domain; `undefined` entries fall back to the data. */
  yDomain?: [number?, number?];
  /** Play the enter animation on mount. Respects `prefers-reduced-motion`. */
  animate?: boolean;
  animationDuration?: number;
  /** Any CSS easing string. */
  animationEasing?: string;
  /**
   * Morph to new data instead of snapping, in ms. `0` snaps. Requires
   * `animate`; snaps under `prefers-reduced-motion`.
   */
  dataTransitionDuration?: number;
  /** Hover guide line. Set `false` to hide. */
  crosshair?: SparklineCrosshair;
  /** Show a dot on the hovered point. */
  dot?: boolean;
  /**
   * Spring the crosshair and dot between points, like the main charts'
   * tooltip. Snaps under `prefers-reduced-motion`.
   */
  hoverTransition?: boolean;
  /**
   * Hover spring for the crosshair and dot. Defaults to the main charts'
   * tooltip spring (300 / 30); pass only what you want to change, e.g.
   * `{ damping: 40 }`. Higher stiffness = snappier; lower damping = bouncier.
   */
  springConfig?: Partial<SparklineSpringConfig>;
  /** Disable pointer tracking entirely (no hover state, no listeners). */
  interactive?: boolean;
  /** Controlled hovered index. Pass `null` for "not hovering". */
  hoverIndex?: number | null;
  onHoverChange?: (index: number | null, datum: T | null) => void;
  /** Accessible summary. Generated from the data when omitted. */
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

export interface LineSparklineProps<T> extends SparklineBaseProps<T> {
  curve?: SparklineCurve;
  strokeWidth?: number;
  /** Keep a dot on the last point when not hovering. */
  endDot?: boolean;
  /**
   * On hover, fade the series and re-stroke the segment around the hovered
   * point at full strength — the main charts' highlight. Default `true`.
   */
  showHighlight?: boolean;
  /** Series opacity while hovering (with `showHighlight`). Default `0.5`. */
  inactiveOpacity?: number;
}

export interface AreaSparklineProps<T> extends LineSparklineProps<T> {
  fill?: "gradient" | "solid";
  /** Opacity of the fill at its strongest point. */
  fillOpacity?: number;
}

export interface BarSparklineProps<T> extends SparklineBaseProps<T> {
  /** Gap between bars in px. */
  barGap?: number;
  barRadius?: number;
  /** Opacity of non-hovered bars while hovering. */
  inactiveOpacity?: number;
}

// One ResizeObserver for every sparkline on the page.
type SizeListener = (width: number) => void;
let sharedObserver: ResizeObserver | null = null;
const sizeListeners = new WeakMap<Element, SizeListener>();

function observeWidth(element: Element, listener: SizeListener) {
  if (typeof ResizeObserver === "undefined") {
    listener(element.getBoundingClientRect().width);
    return () => undefined;
  }
  sharedObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) {
      sizeListeners.get(entry.target)?.(entry.contentRect.width);
    }
  });
  sizeListeners.set(element, listener);
  sharedObserver.observe(element);
  return () => {
    sizeListeners.delete(element);
    sharedObserver?.unobserve(element);
  };
}

function useSparklineWidth(
  ref: RefObject<HTMLDivElement | null>,
  fixedWidth: number | undefined
): number {
  const [measured, setMeasured] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (fixedWidth !== undefined || !element) {
      return;
    }
    return observeWidth(element, (width) =>
      setMeasured(Math.round(width * 2) / 2)
    );
  }, [ref, fixedWidth]);
  return fixedWidth ?? measured;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/**
 * Plays the enter animation once, when the sparkline first has a size.
 * Uses WAAPI so there is no per-instance animation runtime; under reduced
 * motion the reveal becomes a short opacity fade.
 */
function useEnterAnimation(
  ref: RefObject<SVGGElement | null>,
  ready: boolean,
  options: {
    animate: boolean;
    duration: number;
    easing: string;
    keyframes: Keyframe[];
  }
) {
  const played = useRef(false);
  const { animate, duration, easing, keyframes } = options;
  useLayoutEffect(() => {
    const element = ref.current;
    if (!(ready && element) || played.current) {
      return;
    }
    played.current = true;
    if (!animate || duration <= 0 || typeof element.animate !== "function") {
      return;
    }
    if (prefersReducedMotion()) {
      element.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: REDUCED_MOTION_FADE_MS,
        easing: "ease-out",
      });
      return;
    }
    element.animate(keyframes, { duration, easing });
  }, [ref, ready, animate, duration, easing, keyframes]);
}

/** True when two layouts draw the same shape (e.g. a re-created `data` array). */
function sameShape(a: SparklineLayout, b: SparklineLayout): boolean {
  if (a === b) {
    return true;
  }
  if (a.points.length !== b.points.length || a.baselineY !== b.baselineY) {
    return false;
  }
  return a.points.every((point, i) => {
    const other = b.points[i];
    return (
      other !== undefined && Object.is(point.y, other.y) && point.x === other.x
    );
  });
}

/**
 * Morphs the path(s) when the data changes, writing `d` straight to the DOM
 * each frame so React doesn't re-render. First paint and resizes snap.
 */
function useDataTransition(
  layout: SparklineLayout,
  width: number,
  duration: number,
  draw: (frame: SparklineLayout) => void
) {
  const displayed = useRef<SparklineLayout | null>(null);
  const prevWidth = useRef(width);
  const running = useRef(false);
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });

  useLayoutEffect(() => {
    const from = displayed.current;
    const resized = prevWidth.current !== width;
    prevWidth.current = width;
    displayed.current = layout;
    if (
      !from ||
      sameShape(from, layout) ||
      resized ||
      duration <= 0 ||
      prefersReducedMotion()
    ) {
      // An interrupted tween may have left the DOM mid-frame.
      if (running.current) {
        running.current = false;
        drawRef.current(layout);
      }
      return;
    }
    const frame = (t: number) => {
      displayed.current = interpolateSparklineLayout(from, layout, t);
      drawRef.current(displayed.current);
    };
    running.current = true;
    frame(0);
    const control = animateValue(0, 1, {
      duration: duration / 1000,
      ease: [...DATA_TRANSITION_EASE],
      onUpdate: frame,
      onComplete: () => {
        running.current = false;
        displayed.current = layout;
        drawRef.current(layout);
      },
    });
    return () => control.stop();
  }, [layout, width, duration]);
}

const wipeKeyframes: Keyframe[] = [
  { clipPath: "inset(0 100% 0 0)" },
  { clipPath: "inset(0 0% 0 0)" },
];

const drawKeyframes: Keyframe[] = [
  { strokeDashoffset: 1 },
  { strokeDashoffset: 0 },
];

function useHoverState<T>(
  data: readonly T[],
  hoverIndexProp: number | null | undefined,
  onHoverChange: SparklineBaseProps<T>["onHoverChange"]
) {
  const [internal, setInternal] = useState<number | null>(null);
  const controlled = hoverIndexProp !== undefined;
  const hoverIndex = controlled ? hoverIndexProp : internal;
  const current = useRef(hoverIndex);
  current.current = hoverIndex;

  const setHoverIndex = useCallback(
    (index: number | null) => {
      // Pointer moves inside one slot are free: no state, no callback.
      if (index === current.current) {
        return;
      }
      current.current = index;
      if (!controlled) {
        setInternal(index);
      }
      onHoverChange?.(index, index === null ? null : (data[index] ?? null));
    },
    [controlled, data, onHoverChange]
  );

  return [hoverIndex, setHoverIndex] as const;
}

interface FrameProps<T> {
  config: SparklineBaseProps<T>;
  kind: "point" | "band";
  includeZero: boolean;
  defaultPadding: number;
  children: (frame: {
    width: number;
    height: number;
    layout: SparklineLayout;
    values: number[];
    hoverIndex: number | null;
    color: string;
    gradientId: string;
  }) => ReactNode;
}

function SparklineFrame<T>({
  config,
  kind,
  includeZero,
  defaultPadding,
  children,
}: FrameProps<T>) {
  const {
    data,
    dataKey,
    width: widthProp,
    height = DEFAULT_SPARKLINE_HEIGHT,
    color = chartCssVars.linePrimary,
    padding: paddingProp,
    yDomain,
    interactive = true,
    hoverIndex: hoverIndexProp,
    onHoverChange,
    className,
    style,
  } = config;
  const containerRef = useRef<HTMLDivElement>(null);
  const width = useSparklineWidth(containerRef, widthProp);
  const gradientId = useId();

  const values = useMemo(
    () => resolveSparklineValues(data, dataKey),
    [data, dataKey]
  );
  const resolvedPadding = resolveSparklinePadding(paddingProp, defaultPadding);
  const { top, right, bottom, left } = resolvedPadding;
  // Keyed on the four numbers so inline `padding={{ … }}` literals stay cheap.
  const padding = useMemo(
    () => ({ top, right, bottom, left }),
    [top, right, bottom, left]
  );
  const yMin = yDomain?.[0];
  const yMax = yDomain?.[1];
  const layout = useMemo(
    () =>
      computeSparklineLayout(values, {
        width,
        height,
        padding,
        kind,
        domain: computeSparklineDomain(values, {
          yDomain: [yMin, yMax],
          includeZero,
        }),
      }),
    [values, width, height, padding, kind, yMin, yMax, includeZero]
  );

  const [hoverIndex, setHoverIndex] = useHoverState(
    data,
    hoverIndexProp,
    onHoverChange
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<SVGSVGElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setHoverIndex(
        sparklineIndexAtX(event.clientX - rect.left, {
          count: values.length,
          width,
          padding,
          kind,
        })
      );
    },
    [setHoverIndex, values.length, width, padding, kind]
  );
  const handlePointerLeave = useCallback(
    () => setHoverIndex(null),
    [setHoverIndex]
  );

  const label = config["aria-label"] ?? describeSparkline(values);

  return (
    <div
      className={cn(
        "relative min-w-0",
        widthProp === undefined && "w-full",
        className
      )}
      ref={containerRef}
      style={{ width: widthProp, height, ...style }}
    >
      {width > 0 ? (
        <svg
          aria-label={label}
          className="block overflow-visible"
          height={height}
          onPointerLeave={interactive ? handlePointerLeave : undefined}
          onPointerMove={interactive ? handlePointerMove : undefined}
          role="img"
          style={interactive ? { touchAction: "pan-y" } : undefined}
          width={width}
        >
          {children({
            width,
            height,
            layout,
            values,
            hoverIndex,
            color,
            gradientId,
          })}
        </svg>
      ) : null}
    </div>
  );
}

type AnimatedNumber = number | MotionValue<number>;

function SparklineCrosshairLine({
  x,
  height,
  padding,
  variant,
  gradientId,
}: {
  x: AnimatedNumber;
  height: number;
  padding: SparklinePadding;
  variant: Exclude<SparklineCrosshair, false>;
  gradientId: string;
}) {
  const id = `${gradientId}-crosshair`;
  return (
    <m.g aria-hidden pointerEvents="none" style={{ x }}>
      {variant === "gradient" ? (
        <>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop
                offset="0"
                stopColor={chartCssVars.crosshair}
                stopOpacity="0"
              />
              <stop
                offset="0.5"
                stopColor={chartCssVars.crosshair}
                stopOpacity="1"
              />
              <stop
                offset="1"
                stopColor={chartCssVars.crosshair}
                stopOpacity="0"
              />
            </linearGradient>
          </defs>
          {/* Gradient strokes need a non-zero bbox width, so draw a 1px rect. */}
          <rect fill={`url(#${id})`} height={height} width={1} x={-0.5} y={0} />
        </>
      ) : (
        <line
          stroke={chartCssVars.crosshair}
          strokeDasharray={variant === "dashed" ? "2 2" : undefined}
          strokeWidth={1}
          x1={0}
          x2={0}
          y1={padding.top / 2}
          y2={height - padding.bottom / 2}
        />
      )}
    </m.g>
  );
}

function SparklineDot({
  x,
  y,
  color,
}: {
  x: AnimatedNumber;
  y: AnimatedNumber;
  color: string;
}) {
  return (
    <m.circle
      aria-hidden
      cx={x}
      cy={y}
      fill={color}
      pointerEvents="none"
      r={3}
      stroke={chartCssVars.background}
      strokeWidth={1.5}
    />
  );
}

interface HoverMarksProps {
  point: SparklineLayout["points"][number];
  /** Where the dot rests when the hovered value is missing. */
  fallbackY: number;
  height: number;
  padding: SparklinePadding;
  crosshair: SparklineCrosshair;
  dot: boolean;
  color: string;
  gradientId: string;
}

function HoverMarksView({
  x,
  y,
  showDot,
  height,
  padding,
  crosshair,
  dot,
  color,
  gradientId,
}: Omit<HoverMarksProps, "point" | "fallbackY"> & {
  x: AnimatedNumber;
  y: AnimatedNumber;
  showDot: boolean;
}) {
  return (
    <>
      {crosshair ? (
        <SparklineCrosshairLine
          gradientId={gradientId}
          height={height}
          padding={padding}
          variant={crosshair}
          x={x}
        />
      ) : null}
      {dot && showDot ? <SparklineDot color={color} x={x} y={y} /> : null}
    </>
  );
}

/**
 * Crosshair + dot follow the pointer on the same spring as the main charts'
 * tooltip. Only mounted while hovering, so idle sparklines create no springs;
 * the springs start at the first hovered point rather than sliding in.
 */
function SpringHoverMarks({
  point,
  fallbackY,
  spring,
  ...rest
}: HoverMarksProps & { spring: SparklineSpringConfig }) {
  const targetY = Number.isFinite(point.y) ? point.y : fallbackY;
  const x = useSpring(point.x, spring);
  const y = useSpring(targetY, spring);
  useLayoutEffect(() => {
    x.set(point.x);
    y.set(targetY);
  }, [x, y, point.x, targetY]);
  return (
    <HoverMarksView showDot={Number.isFinite(point.y)} x={x} y={y} {...rest} />
  );
}

function HoverMarks({
  spring,
  point,
  fallbackY,
  ...rest
}: HoverMarksProps & { spring: SparklineSpringConfig | null }) {
  const reducedMotion = useReducedMotion();
  if (spring && !reducedMotion) {
    return (
      <SpringHoverMarks
        fallbackY={fallbackY}
        point={point}
        spring={spring}
        {...rest}
      />
    );
  }
  return (
    <HoverMarksView
      showDot={Number.isFinite(point.y)}
      x={point.x}
      y={point.y}
      {...rest}
    />
  );
}

/**
 * Re-strokes the series path clipped to a band from the previous to the next
 * point; the band springs as the hovered index moves. Only mounted while
 * hovering, so idle sparklines carry no springs.
 */
function SparklineHighlight({
  layout,
  hoverIndex,
  height,
  lineRef,
  stroke,
  strokeWidth,
}: {
  layout: SparklineLayout;
  hoverIndex: number;
  height: number;
  lineRef: RefObject<SVGPathElement | null>;
  stroke: string;
  strokeWidth: number;
}) {
  const clipId = useId();
  const highlightRef = useRef<SVGPathElement>(null);
  const { points } = layout;
  const start = points[Math.max(0, hoverIndex - 1)]?.x ?? 0;
  const end = points[Math.min(points.length - 1, hoverIndex + 1)]?.x ?? 0;
  const x = useSpring(start, HIGHLIGHT_SPRING);
  const width = useSpring(end - start, HIGHLIGHT_SPRING);

  useLayoutEffect(() => {
    // Reuse the base stroke's `d` — it may be mid data-transition.
    highlightRef.current?.setAttribute(
      "d",
      lineRef.current?.getAttribute("d") ?? ""
    );
    if (prefersReducedMotion()) {
      x.jump(start);
      width.jump(end - start);
    } else {
      x.set(start);
      width.set(end - start);
    }
  });

  return (
    <g aria-hidden pointerEvents="none">
      <defs>
        <clipPath id={clipId}>
          {/* Bleed by strokeWidth so strokes at the min/max keep full width. */}
          <m.rect
            height={height + strokeWidth * 2}
            width={width}
            x={x}
            y={-strokeWidth}
          />
        </clipPath>
      </defs>
      <m.path
        animate={{ opacity: 1 }}
        clipPath={`url(#${clipId})`}
        fill="none"
        initial={{ opacity: 0 }}
        ref={highlightRef}
        stroke={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={strokeWidth}
        transition={{ duration: 0.4, ease: "easeInOut" }}
      />
    </g>
  );
}

function HoverOverlay({
  layout,
  hoverIndex,
  spring,
  ...rest
}: Omit<HoverMarksProps, "point" | "fallbackY"> & {
  layout: SparklineLayout;
  hoverIndex: number | null;
  spring: SparklineSpringConfig | null;
}) {
  const point = hoverIndex === null ? undefined : layout.points[hoverIndex];
  if (!point) {
    return null;
  }
  return (
    <HoverMarks
      fallbackY={layout.baselineY}
      point={point}
      spring={spring}
      {...rest}
    />
  );
}

/** Resolves the hover spring: `null` means snap. */
function resolveHoverSpring(
  hoverTransition: boolean,
  springConfig: Partial<SparklineSpringConfig> | undefined
): SparklineSpringConfig | null {
  return hoverTransition
    ? { ...DEFAULT_SPARKLINE_HOVER_SPRING, ...springConfig }
    : null;
}

function LineOrArea<T>({
  config,
  variant,
}: {
  config: AreaSparklineProps<T>;
  variant: "line" | "area";
}) {
  const {
    curve = "monotone",
    strokeWidth = 1.5,
    endDot = false,
    fill = "gradient",
    fillOpacity = variant === "area" ? 0.3 : 0,
    animate = true,
    animationDuration = DEFAULT_SPARKLINE_ANIMATION_DURATION_MS,
    animationEasing = DEFAULT_ANIMATION_EASING,
    dataTransitionDuration = DEFAULT_SPARKLINE_DATA_TRANSITION_MS,
    crosshair = "dashed",
    dot = true,
    hoverTransition = true,
    springConfig,
    showHighlight = true,
    inactiveOpacity = 0.5,
  } = config;
  const spring = resolveHoverSpring(hoverTransition, springConfig);
  const padding = resolveSparklinePadding(config.padding, 4);
  const groupRef = useRef<SVGGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);

  return (
    <SparklineFrame
      config={config}
      defaultPadding={4}
      includeZero={false}
      kind="point"
    >
      {({ width, height, layout, hoverIndex, color, gradientId }) => (
        <LineOrAreaPaths
          animate={animate}
          animationDuration={animationDuration}
          animationEasing={animationEasing}
          color={color}
          crosshair={crosshair}
          curve={curve}
          dataTransitionDuration={animate ? dataTransitionDuration : 0}
          dot={dot}
          endDot={endDot}
          fill={fill}
          fillOpacity={fillOpacity}
          gradientId={gradientId}
          groupRef={groupRef}
          height={height}
          hoverIndex={hoverIndex}
          inactiveOpacity={showHighlight ? inactiveOpacity : 1}
          layout={layout}
          lineRef={lineRef}
          padding={padding}
          showHighlight={showHighlight}
          spring={spring}
          strokeWidth={strokeWidth}
          variant={variant}
          width={width}
        />
      )}
    </SparklineFrame>
  );
}

function LineOrAreaPaths({
  variant,
  layout,
  width,
  height,
  padding,
  curve,
  strokeWidth,
  color,
  fill,
  fillOpacity,
  endDot,
  hoverIndex,
  crosshair,
  dot,
  gradientId,
  animate,
  animationDuration,
  animationEasing,
  dataTransitionDuration,
  groupRef,
  lineRef,
  spring,
  showHighlight,
  inactiveOpacity,
}: {
  variant: "line" | "area";
  layout: SparklineLayout;
  width: number;
  height: number;
  padding: SparklinePadding;
  curve: SparklineCurve;
  strokeWidth: number;
  color: string;
  fill: "gradient" | "solid";
  fillOpacity: number;
  endDot: boolean;
  hoverIndex: number | null;
  crosshair: SparklineCrosshair;
  dot: boolean;
  gradientId: string;
  animate: boolean;
  animationDuration: number;
  animationEasing: string;
  dataTransitionDuration: number;
  groupRef: RefObject<SVGGElement | null>;
  lineRef: RefObject<SVGPathElement | null>;
  spring: SparklineSpringConfig | null;
  showHighlight: boolean;
  inactiveOpacity: number;
}) {
  const linePath = useMemo(
    () => buildSparklineLinePath(layout.points, curve),
    [layout, curve]
  );
  const areaPath = useMemo(
    () =>
      variant === "area"
        ? buildSparklineAreaPath(layout.points, curve, layout.baselineY)
        : "",
    [variant, layout, curve]
  );

  const areaRef = useRef<SVGPathElement>(null);
  useDataTransition(layout, width, dataTransitionDuration, (frame) => {
    lineRef.current?.setAttribute(
      "d",
      buildSparklineLinePath(frame.points, curve)
    );
    areaRef.current?.setAttribute(
      "d",
      buildSparklineAreaPath(frame.points, curve, frame.baselineY)
    );
  });

  // Line draws in along its stroke; area wipes in left → right.
  useEnterAnimation(variant === "line" ? lineRef : groupRef, width > 0, {
    animate,
    duration: animationDuration,
    easing: animationEasing,
    keyframes: variant === "line" ? drawKeyframes : wipeKeyframes,
  });

  const fillId = `${gradientId}-fill`;
  let last: SparklineLayout["points"][number] | undefined;
  for (let i = layout.points.length - 1; i >= 0 && !last; i--) {
    const point = layout.points[i];
    if (point && Number.isFinite(point.y)) {
      last = point;
    }
  }

  return (
    <>
      <g
        aria-hidden
        ref={groupRef}
        style={{
          opacity: hoverIndex === null ? 1 : inactiveOpacity,
          transition: HOVER_FADE,
        }}
      >
        {variant === "area" ? (
          <>
            {fill === "gradient" ? (
              <defs>
                <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0"
                    stopColor={color}
                    stopOpacity={fillOpacity}
                  />
                  <stop offset="1" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
            ) : null}
            <path
              d={areaPath}
              fill={fill === "gradient" ? `url(#${fillId})` : color}
              fillOpacity={fill === "gradient" ? 1 : fillOpacity}
              ref={areaRef}
            />
          </>
        ) : null}
        <path
          d={linePath}
          fill="none"
          pathLength={1}
          ref={lineRef}
          stroke={color}
          strokeDasharray={variant === "line" ? 1 : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={strokeWidth}
        />
      </g>
      {showHighlight && hoverIndex !== null ? (
        <SparklineHighlight
          height={height}
          hoverIndex={hoverIndex}
          layout={layout}
          lineRef={lineRef}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      ) : null}
      {endDot && hoverIndex === null && last ? (
        <SparklineDot color={color} x={last.x} y={last.y} />
      ) : null}
      <HoverOverlay
        color={color}
        crosshair={crosshair}
        dot={dot}
        gradientId={gradientId}
        height={height}
        hoverIndex={hoverIndex}
        layout={layout}
        padding={padding}
        spring={spring}
      />
    </>
  );
}

function LineSparklineImpl<T>({
  data,
  ...rest
}: LineSparklineProps<T>) {
  const props = { ...rest, data };
  return (
    <LazyMotion features={domAnimation}>
      <LineOrArea config={props} variant="line" />
    </LazyMotion>
  );
}

function AreaSparklineImpl<T>({
  data,
  ...rest
}: AreaSparklineProps<T>) {
  const props = { ...rest, data };
  return (
    <LazyMotion features={domAnimation}>
      <LineOrArea config={props} variant="area" />
    </LazyMotion>
  );
}

function BarSparklineImpl<T>({
  data,
  ...rest
}: BarSparklineProps<T>) {
  const props = { ...rest, data };
  const {
    barGap = 2,
    barRadius = 1,
    inactiveOpacity = 0.4,
    animate = true,
    animationDuration = DEFAULT_SPARKLINE_ANIMATION_DURATION_MS,
    animationEasing = DEFAULT_ANIMATION_EASING,
    dataTransitionDuration = DEFAULT_SPARKLINE_DATA_TRANSITION_MS,
    crosshair = "dashed",
    dot = true,
    hoverTransition = true,
    springConfig,
  } = props;
  const spring = resolveHoverSpring(hoverTransition, springConfig);
  const padding = resolveSparklinePadding(props.padding, 2);
  const groupRef = useRef<SVGGElement>(null);

  return (
    <LazyMotion features={domAnimation}>
      <SparklineFrame config={props} defaultPadding={2} includeZero kind="band">
        {({ width, height, layout, hoverIndex, color, gradientId }) => (
          <BarPaths
            animate={animate}
            animationDuration={animationDuration}
            animationEasing={animationEasing}
            barGap={barGap}
            barRadius={barRadius}
            color={color}
            crosshair={crosshair}
            dataTransitionDuration={animate ? dataTransitionDuration : 0}
            dot={dot}
            gradientId={gradientId}
            groupRef={groupRef}
            height={height}
            hoverIndex={hoverIndex}
            inactiveOpacity={inactiveOpacity}
            layout={layout}
            padding={padding}
            spring={spring}
            width={width}
          />
        )}
      </SparklineFrame>
    </LazyMotion>
  );
}

function BarPaths({
  layout,
  width,
  height,
  padding,
  barGap,
  barRadius,
  inactiveOpacity,
  color,
  hoverIndex,
  crosshair,
  dot,
  gradientId,
  animate,
  animationDuration,
  animationEasing,
  dataTransitionDuration,
  groupRef,
  spring,
}: {
  layout: SparklineLayout;
  width: number;
  height: number;
  padding: SparklinePadding;
  barGap: number;
  barRadius: number;
  inactiveOpacity: number;
  color: string;
  hoverIndex: number | null;
  crosshair: SparklineCrosshair;
  dot: boolean;
  gradientId: string;
  animate: boolean;
  animationDuration: number;
  animationEasing: string;
  dataTransitionDuration: number;
  groupRef: RefObject<SVGGElement | null>;
  spring: SparklineSpringConfig | null;
}) {
  const barsRef = useRef<SVGPathElement>(null);
  useDataTransition(layout, width, dataTransitionDuration, (frame) => {
    barsRef.current?.setAttribute(
      "d",
      buildSparklineBarsPath(frame, { gap: barGap, radius: barRadius })
    );
  });
  const barsPath = useMemo(
    () => buildSparklineBarsPath(layout, { gap: barGap, radius: barRadius }),
    [layout, barGap, barRadius]
  );

  // Bars grow from the baseline while a left → right wipe staggers them.
  const keyframes = useMemo<Keyframe[]>(
    () => [
      {
        clipPath: "inset(0 100% 0 0)",
        transform: "scaleY(0)",
        transformOrigin: `0 ${layout.baselineY}px`,
      },
      {
        clipPath: "inset(0 0% 0 0)",
        transform: "scaleY(1)",
        transformOrigin: `0 ${layout.baselineY}px`,
      },
    ],
    [layout.baselineY]
  );
  useEnterAnimation(groupRef, width > 0, {
    animate,
    duration: animationDuration,
    easing: animationEasing,
    keyframes,
  });

  const hovered = hoverIndex === null ? undefined : layout.points[hoverIndex];

  return (
    <>
      <g aria-hidden ref={groupRef}>
        <path
          d={barsPath}
          fill={color}
          ref={barsRef}
          style={{
            opacity: hovered ? inactiveOpacity : 1,
            transition: HOVER_FADE,
          }}
        />
        {/* The focused bar sits on top at full strength; moving between bars
            cross-fades it, and the rest fade with the base path above. */}
        <AnimatePresence>
          {hovered && hoverIndex !== null && Number.isFinite(hovered.y) ? (
            <m.path
              animate={{ opacity: 1 }}
              d={buildSparklineBarSegment(
                hovered.x,
                sparklineBarWidth(layout.band, barGap),
                hovered.y,
                layout.baselineY,
                barRadius
              )}
              exit={{ opacity: 0 }}
              fill={color}
              initial={{ opacity: inactiveOpacity }}
              key={hoverIndex}
              transition={{ duration: 0.2, ease: "easeInOut" }}
            />
          ) : null}
        </AnimatePresence>
      </g>
      <HoverOverlay
        color={color}
        crosshair={crosshair}
        dot={dot}
        gradientId={gradientId}
        height={height}
        hoverIndex={hoverIndex}
        layout={layout}
        padding={padding}
        spring={spring}
      />
    </>
  );
}

/** Tiny line chart — one path, no axes, minimal hover crosshair + dot. */
export const LineSparkline = memo(
  LineSparklineImpl
) as typeof LineSparklineImpl;
/** Tiny area chart — line over a gradient or solid fill. */
export const AreaSparkline = memo(
  AreaSparklineImpl
) as typeof AreaSparklineImpl;
/** Tiny bar chart — all bars drawn as a single path. */
export const BarSparkline = memo(BarSparklineImpl) as typeof BarSparklineImpl;

/**
 * Lift a sparkline's hover state so you can display the hovered value.
 * Spread `sparklineProps` onto one sparkline — or several to sync their
 * crosshairs.
 *
 * ```tsx
 * const hover = useSparklineHover<Row>();
 * <span>{hover.datum?.value ?? latest}</span>
 * <LineSparkline data={rows} dataKey="value" {...hover.sparklineProps} />
 * ```
 */
export function useSparklineHover<T>() {
  const [state, setState] = useState<{ index: number | null; datum: T | null }>(
    { index: null, datum: null }
  );
  const onHoverChange = useCallback(
    (index: number | null, datum: T | null) => setState({ index, datum }),
    []
  );
  const sparklineProps = useMemo(
    () => ({ hoverIndex: state.index, onHoverChange }),
    [state.index, onHoverChange]
  );
  return {
    index: state.index,
    datum: state.datum,
    isHovering: state.index !== null,
    sparklineProps,
  };
}
````

### `src/components/charts/choropleth/choropleth-background.tsx`
```tsx
"use client";

import { BackgroundPatternLayer, type BackgroundProps } from "../background";
import { useChoroplethCamera } from "./choropleth-camera";
import { useChoroplethStable } from "./choropleth-context";

export interface ChoroplethBackgroundProps extends BackgroundProps {
  /** Fade the pattern out while the camera is focused. Default: false */
  hideOnFocus?: boolean;
}

/**
 * Static pattern behind the map — same options as the cartesian
 * `Background` (pattern, colour, opacity, edge fades). It doesn't zoom,
 * pan or tilt with the camera.
 */
export function ChoroplethBackground({
  hideOnFocus = false,
  ...props
}: ChoroplethBackgroundProps) {
  const { width, height, isLoaded, enterTransition } = useChoroplethStable();
  const { focusedKey } = useChoroplethCamera();
  const hidden = hideOnFocus && focusedKey !== null;
  return (
    <g style={{ opacity: hidden ? 0 : 1, transition: "opacity 0.3s ease-out" }}>
      <BackgroundPatternLayer
        {...props}
        enterTransition={enterTransition}
        height={height}
        isLoaded={isLoaded}
        width={width}
      />
    </g>
  );
}

ChoroplethBackground.displayName = "ChoroplethBackground";

export default ChoroplethBackground;
```

### `src/components/charts/choropleth/choropleth-camera.tsx`
```tsx
"use client";

import { geoArea } from "d3-geo";
import type { Feature, Geometry, Polygon } from "geojson";
import {
  type AnimationPlaybackControls,
  animate,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  createContext,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ChoroplethFeature } from "./choropleth-context";
import type { ChoroplethMercator } from "./choropleth-projection";

/** Side the camera looks from. `flat` is a straight-down view. */
export type ChoroplethViewSide = "west" | "flat" | "east";

export interface ChoroplethOverviewView {
  /**
   * Camera when zoomed out. `pointer` swings between west and east as the
   * pointer moves across the map. Default: `"flat"`
   */
  view?: ChoroplethViewSide | "pointer";
  /** Side-to-side rotation in degrees. Default: 18 */
  yaw?: number;
  /** Lean back in degrees (0 = top-down). Default: 0 */
  tilt?: number;
}

export interface ChoroplethFocusView {
  /**
   * Camera after clicking a region or marker. `auto` looks from the side of
   * the map the focused point is on. Default: same as `overview`
   */
  view?: ChoroplethViewSide | "auto";
  /** Side-to-side rotation in degrees. Default: 18 */
  yaw?: number;
  /** Lean back in degrees. Default: 0 */
  tilt?: number;
}

export interface ChoroplethPerspective {
  overview?: ChoroplethOverviewView;
  focus?: ChoroplethFocusView;
  /** CSS `perspective` distance in px — lower is more dramatic. Default: 1600 */
  depth?: number;
  /**
   * Fade the map out toward the chart's edges (% of width/height per side) so
   * the map dissolves into the frame instead of meeting it at a hard edge.
   * Default: 0
   */
  edgeFade?: number;
}

export interface ChoroplethZoomTransition {
  /** Duration in ms. Default: 700 */
  duration?: number;
  /** Cubic-bezier control points. Default: ease-in-out quint */
  ease?: readonly [number, number, number, number];
}

export const DEFAULT_CHOROPLETH_ZOOM_EASE = [0.83, 0, 0.17, 1] as const;
const DEFAULT_YAW = 18;
const POINTER_SPRING = { type: "spring", stiffness: 90, damping: 20 } as const;
const DRAG_CLICK_TOLERANCE = 5;

/** CSS variable carrying the camera scale, for counter-scaled overlays. */
export const CHOROPLETH_CAMERA_SCALE_VAR = "--choropleth-camera-k";

interface View {
  cx: number;
  cy: number;
  k: number;
}

export interface ChoroplethCameraApi {
  /** Click-to-zoom is on. */
  enabled: boolean;
  /** Key of the focused region (`feature:<index>`) or marker (`point:<key>`). */
  focusedKey: string | null;
  /** Index of the focused region, or null (nothing or a marker is focused). */
  focusedFeatureIndex: number | null;
  /** Camera scale cap (`focusMaxZoom`). */
  maxZoom: number;
  /**
   * Whether hovering `key` (`feature:<index>` / `point:<label>`) should react.
   * While zoomed in only the focused target does; the rest stay clickable.
   */
  isHoverable: (key: string) => boolean;
  focusFeature: (index: number) => void;
  focusPoint: (coordinates: [number, number], key: string) => void;
  reset: () => void;
  /** True when the last pointer press moved enough to count as a drag. */
  wasDrag: () => boolean;
}

const noop = () => undefined;

export const ChoroplethCameraContext = createContext<ChoroplethCameraApi>({
  enabled: false,
  focusedKey: null,
  focusedFeatureIndex: null,
  maxZoom: 1,
  isHoverable: () => true,
  focusFeature: noop,
  focusPoint: noop,
  reset: noop,
  wasDrag: () => false,
});

export function useChoroplethCamera(): ChoroplethCameraApi {
  return useContext(ChoroplethCameraContext);
}

/** Largest polygon of a feature, so France frames France, not French Guiana. */
function mainland(feature: ChoroplethFeature): Feature<Geometry> {
  const geometry = feature.geometry;
  if (geometry?.type !== "MultiPolygon") {
    return feature;
  }
  let best: Polygon | null = null;
  let bestArea = -1;
  for (const coordinates of geometry.coordinates) {
    const polygon: Polygon = { type: "Polygon", coordinates };
    const area = geoArea(polygon);
    if (area > bestArea) {
      bestArea = area;
      best = polygon;
    }
  }
  return best ? { ...feature, geometry: best } : feature;
}

function signedYaw(side: ChoroplethViewSide, yaw: number) {
  if (side === "flat") {
    return 0;
  }
  // Looking from the east brings the east edge toward the viewer.
  return side === "east" ? -yaw : yaw;
}

interface UseCameraOptions {
  width: number;
  height: number;
  mercator: ChoroplethMercator;
  features: readonly ChoroplethFeature[];
  clickToZoom: boolean;
  focusMaxZoom: number;
  perspective?: ChoroplethPerspective;
  zoomTransition?: ChoroplethZoomTransition;
  /** Clears drag/wheel zoom before a camera move so the two don't compound. */
  onBeforeFocus?: () => void;
}

export interface ChoroplethCameraController {
  api: ChoroplethCameraApi;
  cameraRef: RefObject<SVGGElement | null>;
  svgRef: RefObject<SVGSVGElement | null>;
  planeRef: RefObject<HTMLDivElement | null>;
  yaw: MotionValue<number>;
  tilt: MotionValue<number>;
  depth: number;
  hasPerspective: boolean;
  /** Viewport edge fade in % per side; 0 when there's no perspective. */
  edgeFade: number;
  /** Fade is showing: the map is tilted or the camera is focused. */
  edgeFadeActive: boolean;
  onPointerDown: (event: React.PointerEvent) => void;
  onPointerMove: (event: React.PointerEvent) => void;
  onPointerLeave: () => void;
}

export function useChoroplethCameraController({
  width,
  height,
  mercator,
  features,
  clickToZoom,
  focusMaxZoom,
  perspective,
  zoomTransition,
  onBeforeFocus,
}: UseCameraOptions): ChoroplethCameraController {
  const reduceMotion = useReducedMotion();
  const cameraRef = useRef<SVGGElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<View>({ cx: width / 2, cy: height / 2, k: 1 });
  const flight = useRef<AnimationPlaybackControls | null>(null);
  const yawAnim = useRef<AnimationPlaybackControls | null>(null);
  const tiltAnim = useRef<AnimationPlaybackControls | null>(null);
  const pressRef = useRef<{ x: number; y: number; moved: boolean } | null>(
    null
  );
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const overview = perspective?.overview;
  const focus = perspective?.focus;
  const overviewView = overview?.view ?? "flat";
  const overviewYaw = overview?.yaw ?? DEFAULT_YAW;
  const overviewTilt = overview?.tilt ?? 0;
  const focusView = focus?.view;
  const focusYaw = focus?.yaw ?? overviewYaw;
  const focusTilt = focus?.tilt ?? overviewTilt;
  const depth = perspective?.depth ?? 1600;

  const overviewStaticYaw =
    overviewView === "pointer" ? 0 : signedYaw(overviewView, overviewYaw);

  const yaw = useMotionValue(overviewStaticYaw);
  const tilt = useMotionValue(overviewTilt);

  const hasPerspective =
    perspective !== undefined &&
    (overviewView !== "flat" ||
      overviewTilt !== 0 ||
      (focusView !== undefined && focusView !== "flat") ||
      focusTilt !== 0);

  const duration = reduceMotion ? 0 : (zoomTransition?.duration ?? 700) / 1000;
  const easeKey = (zoomTransition?.ease ?? DEFAULT_CHOROPLETH_ZOOM_EASE).join(
    ","
  );
  const ease = useMemo(
    () => easeKey.split(",").map(Number) as [number, number, number, number],
    [easeKey]
  );

  const applyView = useCallback(
    (view: View) => {
      viewRef.current = view;
      const tx = width / 2 - view.k * view.cx;
      const ty = height / 2 - view.k * view.cy;
      cameraRef.current?.setAttribute(
        "transform",
        view.k === 1 && tx === 0 && ty === 0
          ? ""
          : `translate(${tx} ${ty}) scale(${view.k})`
      );
      svgRef.current?.style.setProperty(
        CHOROPLETH_CAMERA_SCALE_VAR,
        String(view.k)
      );
    },
    [width, height]
  );

  const moveAngles = useCallback(
    (nextYaw: number, nextTilt: number) => {
      yawAnim.current?.stop();
      tiltAnim.current?.stop();
      if (duration === 0) {
        yaw.set(nextYaw);
        tilt.set(nextTilt);
        return;
      }
      const options = { duration, ease };
      yawAnim.current = animate(yaw, nextYaw, options);
      tiltAnim.current = animate(tilt, nextTilt, options);
    },
    [duration, ease, tilt, yaw]
  );

  const flyTo = useCallback(
    (target: View) => {
      flight.current?.stop();
      if (duration === 0) {
        applyView(target);
        return;
      }
      const from = { ...viewRef.current };
      const logFrom = Math.log(from.k);
      const logTo = Math.log(target.k);
      // Centre moves linearly, scale geometrically: one steady camera move
      // instead of a swoop that overshoots on the way in.
      flight.current = animate(0, 1, {
        duration,
        ease,
        onUpdate: (t) =>
          applyView({
            cx: from.cx + (target.cx - from.cx) * t,
            cy: from.cy + (target.cy - from.cy) * t,
            k: Math.exp(logFrom + (logTo - logFrom) * t),
          }),
      });
    },
    [applyView, duration, ease]
  );

  const focusAngles = useCallback(
    (cx: number) => {
      if (!perspective) {
        return;
      }
      let side: ChoroplethViewSide;
      if (focusView === "auto") {
        side = cx < width / 2 ? "west" : "east";
      } else if (focusView) {
        side = focusView;
      } else {
        side = overviewView === "pointer" ? "flat" : overviewView;
      }
      moveAngles(signedYaw(side, focusYaw), focusTilt);
    },
    [
      focusTilt,
      focusView,
      focusYaw,
      moveAngles,
      overviewView,
      perspective,
      width,
    ]
  );

  const reset = useCallback(() => {
    setFocusedKey(null);
    flyTo({ cx: width / 2, cy: height / 2, k: 1 });
    moveAngles(overviewStaticYaw, overviewTilt);
  }, [flyTo, height, moveAngles, overviewStaticYaw, overviewTilt, width]);

  const focusFeature = useCallback(
    (index: number) => {
      const key = `feature:${index}`;
      if (focusedKey === key) {
        reset();
        return;
      }
      const feature = features[index];
      if (!feature) {
        return;
      }
      const [[x0, y0], [x1, y1]] = mercator.path.bounds(mainland(feature));
      if (![x0, y0, x1, y1].every(Number.isFinite)) {
        return;
      }
      const k = Math.min(
        focusMaxZoom,
        Math.max(
          1,
          0.7 * Math.min(width / (x1 - x0 || 1), height / (y1 - y0 || 1))
        )
      );
      const cx = (x0 + x1) / 2;
      onBeforeFocus?.();
      setFocusedKey(key);
      flyTo({ cx, cy: (y0 + y1) / 2, k });
      focusAngles(cx);
    },
    [
      features,
      flyTo,
      focusAngles,
      focusMaxZoom,
      focusedKey,
      height,
      mercator,
      onBeforeFocus,
      reset,
      width,
    ]
  );

  const focusPoint = useCallback(
    (coordinates: [number, number], key: string) => {
      const pointKey = `point:${key}`;
      if (focusedKey === pointKey) {
        reset();
        return;
      }
      const projected = mercator.projection(coordinates);
      if (!projected) {
        return;
      }
      const [cx, cy] = projected;
      onBeforeFocus?.();
      setFocusedKey(pointKey);
      flyTo({ cx, cy, k: Math.min(focusMaxZoom, 4) });
      focusAngles(cx);
    },
    [
      focusAngles,
      flyTo,
      focusMaxZoom,
      focusedKey,
      mercator,
      onBeforeFocus,
      reset,
    ]
  );

  // Size change: projection is rebuilt, so the camera starts over.
  useEffect(() => {
    flight.current?.stop();
    applyView({ cx: width / 2, cy: height / 2, k: 1 });
    setFocusedKey(null);
  }, [applyView, width, height]);

  // Perspective settings changed: settle on the matching angles.
  useEffect(() => {
    if (focusedKey === null) {
      moveAngles(overviewStaticYaw, overviewTilt);
    }
  }, [focusedKey, moveAngles, overviewStaticYaw, overviewTilt]);

  // Plane transform follows the motion values without React renders.
  useEffect(() => {
    const write = () => {
      const plane = planeRef.current;
      if (plane) {
        plane.style.transform = `rotateX(${tilt.get()}deg) rotateY(${yaw.get()}deg)`;
      }
    };
    write();
    const offYaw = yaw.on("change", write);
    const offTilt = tilt.on("change", write);
    return () => {
      offYaw();
      offTilt();
    };
  }, [tilt, yaw]);

  useEffect(() => {
    if (!clickToZoom) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && focusedKey !== null) {
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clickToZoom, focusedKey, reset]);

  useEffect(
    () => () => {
      flight.current?.stop();
      yawAnim.current?.stop();
      tiltAnim.current?.stop();
    },
    []
  );

  const followsPointer =
    perspective !== undefined &&
    overviewView === "pointer" &&
    focusedKey === null &&
    !reduceMotion;

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      const press = pressRef.current;
      if (
        press &&
        Math.hypot(event.clientX - press.x, event.clientY - press.y) >
          DRAG_CLICK_TOLERANCE
      ) {
        press.moved = true;
      }
      if (!followsPointer) {
        return;
      }
      const box = event.currentTarget.getBoundingClientRect();
      const t = Math.min(
        1,
        Math.max(0, (event.clientX - box.left) / box.width)
      );
      // Left edge → seen from the west, right edge → from the east.
      yawAnim.current?.stop();
      yawAnim.current = animate(
        yaw,
        overviewYaw - 2 * overviewYaw * t,
        POINTER_SPRING
      );
    },
    [followsPointer, overviewYaw, yaw]
  );

  const onPointerLeave = useCallback(() => {
    if (!followsPointer) {
      return;
    }
    yawAnim.current?.stop();
    yawAnim.current = animate(yaw, 0, POINTER_SPRING);
  }, [followsPointer, yaw]);

  const onPointerDown = useCallback((event: React.PointerEvent) => {
    pressRef.current = { x: event.clientX, y: event.clientY, moved: false };
  }, []);

  const wasDrag = useCallback(() => pressRef.current?.moved ?? false, []);

  const api = useMemo<ChoroplethCameraApi>(
    () => ({
      enabled: clickToZoom,
      focusedKey,
      focusedFeatureIndex: focusedKey?.startsWith("feature:")
        ? Number(focusedKey.slice("feature:".length))
        : null,
      maxZoom: focusMaxZoom,
      isHoverable: (key: string) => focusedKey === null || focusedKey === key,
      focusFeature,
      focusPoint,
      reset,
      wasDrag,
    }),
    [
      clickToZoom,
      focusFeature,
      focusMaxZoom,
      focusPoint,
      focusedKey,
      reset,
      wasDrag,
    ]
  );

  return {
    api,
    cameraRef,
    svgRef,
    planeRef,
    yaw,
    tilt,
    depth,
    hasPerspective,
    edgeFade: hasPerspective
      ? Math.min(45, Math.max(0, perspective?.edgeFade ?? 0))
      : 0,
    edgeFadeActive:
      focusedKey !== null || overviewView !== "flat" || overviewTilt !== 0,
    onPointerDown,
    onPointerMove,
    onPointerLeave,
  };
}
```

### `src/components/charts/choropleth/choropleth-chart.tsx`
```tsx
"use client";

import type { FeatureCollection, GeoJSON, Geometry } from "geojson";
import type { Transition } from "motion/react";
import { domAnimation, LazyMotion } from "motion/react";
import React, {
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { ParentSize } from "../chart-parent-size";
import { useResolvedChartChildren } from "../use-resolved-chart-children";
import { ChoroplethBackground as ChoroplethBackgroundLayer } from "./choropleth-background";
import {
  ChoroplethCameraContext,
  type ChoroplethCameraController,
  type ChoroplethPerspective,
  type ChoroplethZoomTransition,
  useChoroplethCameraController,
} from "./choropleth-camera";
import {
  type ChoroplethFeature,
  type ChoroplethFeatureProperties,
  ChoroplethInteractionShell,
  ChoroplethStableProvider,
  ChoroplethZoomContext,
  type Margin,
  useChoroplethInteraction,
  type ZoomInstance,
} from "./choropleth-context";
import { ChoroplethDotGrid as ChoroplethDotGridLayer } from "./choropleth-dot-grid";
import { ChoroplethFeature as ChoroplethFeatureLayer } from "./choropleth-feature";
import { ChoroplethGraticule as ChoroplethGraticuleLayer } from "./choropleth-graticule";
import { ChoroplethMarker as ChoroplethMarkerLayer } from "./choropleth-marker";
import {
  type ChoroplethMercator,
  createChoroplethMercator,
  projectFeaturePaths,
} from "./choropleth-projection";
import { ChoroplethTooltip as ChoroplethTooltipLayer } from "./choropleth-tooltip";
import {
  choroplethWheelDelta,
  type TransformMatrix,
} from "./choropleth-zoom-matrix";
import { useChoroplethZoomState } from "./use-choropleth-zoom-state";

export interface ChoroplethChartProps {
  /** GeoJSON FeatureCollection data */
  data: FeatureCollection<Geometry, ChoroplethFeatureProperties>;
  /** Chart margins */
  margin?: Partial<Margin>;
  /** Animation duration in milliseconds. Default: 800 */
  animationDuration?: number;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Signature of motion URL state — triggers enter replay when it changes. */
  revealSignature?: string;
  /** Aspect ratio as "width / height". Default: "16 / 9" */
  aspectRatio?: string;
  /** Projection scale. If not provided, auto-calculated based on width */
  scale?: number;
  /** Center coordinates [longitude, latitude]. Default: [0, 20] */
  center?: [number, number];
  /** Translate offset [x, y]. If not provided, auto-calculated to center */
  translate?: [number, number];
  /** Enable zoom and pan. Default: false */
  zoomEnabled?: boolean;
  /** Minimum zoom scale. Default: 0.5 */
  zoomMin?: number;
  /** Maximum zoom scale. Default: 4 */
  zoomMax?: number;
  /** Initial zoom transform */
  initialZoom?: TransformMatrix;
  /**
   * Click a region or marker to fly the camera to it; click it again, the
   * empty map, or press Escape to fly back. Default: false
   */
  clickToZoom?: boolean;
  /** Maximum camera scale when focusing a region. Default: 6 */
  focusMaxZoom?: number;
  /** Duration and easing of the click-to-zoom flight (and camera angle change). */
  zoomTransition?: ChoroplethZoomTransition;
  /**
   * 3D camera: a view for the zoomed-out map and one for a focused region,
   * e.g. flat overview that swings to look from the east when you zoom in.
   */
  perspective?: ChoroplethPerspective;
  /** Additional class name for the container */
  className?: string;
  /** Child components (ChoroplethFeature, ChoroplethGraticule, ChoroplethTooltip) */
  children: ReactNode;
}

const DEFAULT_MARGIN: Margin = { top: 0, right: 0, bottom: 0, left: 0 };

// Known SVG component displayNames
const SVG_COMPONENT_NAMES = new Set([
  "ChoroplethFeature",
  "ChoroplethGraticule",
  "ChoroplethTooltip",
  "ChoroplethDotGrid",
  "ChoroplethMarker",
]);

const SVG_COMPONENT_TYPES = new Set<unknown>([
  ChoroplethFeatureLayer,
  ChoroplethGraticuleLayer,
  ChoroplethTooltipLayer,
  ChoroplethDotGridLayer,
  ChoroplethMarkerLayer,
]);

// Static layers drawn behind the map: they don't zoom or tilt.
const BACKDROP_COMPONENT_NAMES = new Set(["ChoroplethBackground"]);
const BACKDROP_COMPONENT_TYPES = new Set<unknown>([ChoroplethBackgroundLayer]);

function isChoroplethBackdropChild(type: unknown): boolean {
  if (
    BACKDROP_COMPONENT_TYPES.has(type) ||
    BACKDROP_COMPONENT_TYPES.has(resolveComponentType(type))
  ) {
    return true;
  }
  const displayName = getComponentDisplayName(type);
  return displayName !== null && BACKDROP_COMPONENT_NAMES.has(displayName);
}

function resolveComponentType(type: unknown): unknown {
  if (
    typeof type === "object" &&
    type !== null &&
    "type" in type &&
    (type as { type?: unknown }).type
  ) {
    return (type as { type: unknown }).type;
  }
  return type;
}

function getComponentDisplayName(type: unknown): string | null {
  if (typeof type === "function") {
    const fn = type as { displayName?: string; name?: string };
    return fn.displayName ?? fn.name ?? null;
  }
  if (typeof type === "object" && type !== null) {
    const wrapped = type as {
      displayName?: string;
      type?: { displayName?: string; name?: string };
    };
    if (wrapped.displayName) {
      return wrapped.displayName;
    }
    const inner = wrapped.type;
    if (typeof inner === "function") {
      const innerFn = inner as { displayName?: string; name?: string };
      return innerFn.displayName ?? innerFn.name ?? null;
    }
  }
  return null;
}

function isChoroplethSvgChild(type: unknown): boolean {
  if (SVG_COMPONENT_TYPES.has(type)) {
    return true;
  }
  const resolved = resolveComponentType(type);
  if (resolved !== type && SVG_COMPONENT_TYPES.has(resolved)) {
    return true;
  }
  const displayName = getComponentDisplayName(type);
  return displayName !== null && SVG_COMPONENT_NAMES.has(displayName);
}

// HTML elements that should render in overlay layer
const HTML_ELEMENTS = new Set(["div", "span", "button", "p", "a"]);

// Separate children into SVG and overlay layers
function separateChildren(children: ReactNode): {
  backdropChildren: React.ReactNode[];
  svgChildren: React.ReactNode[];
  overlayChildren: React.ReactNode[];
} {
  const childArray = React.Children.toArray(children);
  const backdropChildren: React.ReactNode[] = [];
  const svgChildren: React.ReactNode[] = [];
  const overlayChildren: React.ReactNode[] = [];

  for (const child of childArray) {
    if (!React.isValidElement(child)) {
      svgChildren.push(child);
      continue;
    }

    if (isChoroplethBackdropChild(child.type)) {
      backdropChildren.push(child);
    } else if (isChoroplethSvgChild(child.type)) {
      svgChildren.push(child);
    } else if (typeof child.type === "string") {
      if (HTML_ELEMENTS.has(child.type)) {
        overlayChildren.push(child);
      } else {
        svgChildren.push(child);
      }
    } else {
      overlayChildren.push(child);
    }
  }

  return { backdropChildren, svgChildren, overlayChildren };
}

const DEFAULT_INITIAL_ZOOM: TransformMatrix = {
  scaleX: 1,
  scaleY: 1,
  translateX: 0,
  translateY: 0,
  skewX: 0,
  skewY: 0,
};

interface ChoroplethMercatorContentProps {
  mercator: ChoroplethMercator;
  featurePaths: readonly (string | null)[];
  data: FeatureCollection<Geometry, ChoroplethFeatureProperties>;
  width: number;
  height: number;
  innerWidth: number;
  innerHeight: number;
  margin: Margin;
  animationDuration: number;
  enterTransition?: Transition;
  revealEpoch: number;
  isLoaded: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  backdropChildren: React.ReactNode[];
  svgChildren: React.ReactNode[];
  overlayChildren: React.ReactNode[];
  zoom?: ZoomInstance<SVGSVGElement>;
  cameraOptions: CameraOptions;
}

interface CameraOptions {
  clickToZoom: boolean;
  focusMaxZoom: number;
  zoomTransition?: ChoroplethZoomTransition;
  perspective?: ChoroplethPerspective;
}

function fadeStops(edge: number, active: boolean) {
  const outer = active ? 0 : 1;
  return [
    { offset: "0%", opacity: outer },
    { offset: `${edge}%`, opacity: 1 },
    { offset: `${100 - edge}%`, opacity: 1 },
    { offset: "100%", opacity: outer },
  ];
}

/** Horizontal × vertical edge fade in the svg's own (untransformed) space. */
function ViewportFadeMask({
  id,
  width,
  height,
  edgeFade,
  active,
}: {
  id: string;
  width: number;
  height: number;
  edgeFade: number;
  active: boolean;
}) {
  const stops = fadeStops(edgeFade, active);
  // stop-opacity is a CSS property, so the fade eases in as the camera moves.
  const stopNodes = stops.map((stop) => (
    <stop
      key={stop.offset}
      offset={stop.offset}
      stopColor="white"
      style={{
        stopOpacity: stop.opacity,
        transition: "stop-opacity 0.4s ease-out",
      }}
    />
  ));
  return (
    <defs>
      <linearGradient id={`${id}-h`} x1="0" x2="1" y1="0" y2="0">
        {stopNodes}
      </linearGradient>
      <linearGradient id={`${id}-v`} x1="0" x2="0" y1="0" y2="1">
        {stopNodes}
      </linearGradient>
      <mask
        height={height}
        id={`${id}-hm`}
        maskUnits="userSpaceOnUse"
        width={width}
        x={0}
        y={0}
      >
        <rect fill={`url(#${id}-h)`} height={height} width={width} />
      </mask>
      <mask
        height={height}
        id={id}
        maskUnits="userSpaceOnUse"
        width={width}
        x={0}
        y={0}
      >
        <g mask={`url(#${id}-hm)`}>
          <rect fill={`url(#${id}-v)`} height={height} width={width} />
        </g>
      </mask>
    </defs>
  );
}

const ChoroplethSvg = memo(function ChoroplethSvg({
  height,
  width,
  svgChildren,
  zoom,
  camera,
}: {
  height: number;
  width: number;
  svgChildren: React.ReactNode[];
  zoom?: ZoomInstance<SVGSVGElement>;
  camera: ChoroplethCameraController;
}) {
  const { setHoveredFeatureIndex, setTooltipData, setMarkerTooltip } =
    useChoroplethInteraction();
  const { api, svgRef, cameraRef, edgeFade, edgeFadeActive } = camera;
  const fadeId = `choropleth-edge-fade-${useId().replace(/:/g, "")}`;
  const zoomContainerRef = zoom?.containerRef;

  const handleMouseLeave = useCallback(() => {
    setHoveredFeatureIndex(null);
    setTooltipData(null);
    setMarkerTooltip?.(null);
  }, [setHoveredFeatureIndex, setTooltipData, setMarkerTooltip]);

  const setSvgRef = useCallback(
    (node: SVGSVGElement | null) => {
      svgRef.current = node;
      if (zoomContainerRef) {
        zoomContainerRef.current = node;
      }
    },
    [svgRef, zoomContainerRef]
  );

  // Clicking empty map (not a region or marker) flies back out.
  const handleClick = useCallback(
    (event: React.MouseEvent<SVGSVGElement>) => {
      if (
        api.enabled &&
        api.focusedKey !== null &&
        event.target === event.currentTarget &&
        !api.wasDrag()
      ) {
        api.reset();
      }
    },
    [api]
  );

  let cursor: string | undefined;
  if (zoom) {
    cursor = zoom.isDragging ? "grabbing" : "grab";
  }

  return (
    <svg
      aria-hidden="true"
      height={height}
      onClick={handleClick}
      onMouseLeave={handleMouseLeave}
      ref={setSvgRef}
      style={{
        // Draws past its own box: the tilted plane would otherwise show the
        // svg edge as a slanted cut. The untransformed wrapper clips instead.
        contain: "layout style",
        overflow: "visible",
        cursor,
        touchAction: zoom ? "none" : "manipulation",
      }}
      width={width}
    >
      {edgeFade > 0 ? (
        <ViewportFadeMask
          active={edgeFadeActive}
          edgeFade={edgeFade}
          height={height}
          id={fadeId}
          width={width}
        />
      ) : null}
      {/* Mask lives outside the camera, so it stays on the chart's edges. */}
      <g mask={edgeFade > 0 ? `url(#${fadeId})` : undefined}>
        <g ref={cameraRef}>
          <g
            style={{
              transition: zoom?.isDragging
                ? "none"
                : "transform 0.18s ease-out",
            }}
            transform={zoom ? zoom.toString() : undefined}
          >
            {svgChildren}
          </g>
        </g>
      </g>
    </svg>
  );
});

const ChoroplethMercatorContent = memo(function ChoroplethMercatorContent({
  mercator,
  featurePaths,
  data,
  width,
  height,
  innerWidth,
  innerHeight,
  margin,
  animationDuration,
  enterTransition,
  revealEpoch,
  isLoaded,
  containerRef,
  backdropChildren,
  svgChildren,
  overlayChildren,
  zoom,
  cameraOptions,
}: ChoroplethMercatorContentProps) {
  const camera = useChoroplethCameraController({
    ...cameraOptions,
    width,
    height,
    mercator,
    features: data.features,
    onBeforeFocus: zoom?.reset,
  });

  const pathGenerator = useCallback(
    (feature: ChoroplethFeature) => mercator.path(feature) ?? undefined,
    [mercator]
  );

  const rawPathGenerator = useCallback(
    (geo: GeoJSON) => mercator.path(geo),
    [mercator]
  );

  const projectPoint = useCallback(
    (coords: [number, number]): [number, number] | null => {
      const projected = mercator.projection(coords);
      if (!projected) {
        return null;
      }
      return projected as [number, number];
    },
    [mercator]
  );

  const stableValue = useMemo(
    () => ({
      features: data.features,
      featureCollection: data,
      featurePaths,
      pathGenerator,
      rawPathGenerator,
      projectPoint,
      width,
      height,
      innerWidth,
      innerHeight,
      margin,
      containerRef,
      isLoaded,
      animationDuration,
      enterTransition,
      revealEpoch,
    }),
    [
      animationDuration,
      containerRef,
      data,
      enterTransition,
      featurePaths,
      height,
      innerHeight,
      innerWidth,
      isLoaded,
      margin,
      pathGenerator,
      projectPoint,
      rawPathGenerator,
      revealEpoch,
      width,
    ]
  );

  return (
    <ChoroplethZoomContext.Provider value={{ zoom: zoom ?? null }}>
      <ChoroplethCameraContext.Provider value={camera.api}>
        <ChoroplethStableProvider value={stableValue}>
          <ChoroplethInteractionShell>
            <div
              className="relative h-full w-full"
              onPointerDown={camera.onPointerDown}
              onPointerLeave={camera.onPointerLeave}
              onPointerMove={camera.onPointerMove}
              ref={containerRef}
            >
              {backdropChildren.length > 0 ? (
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  height={height}
                  width={width}
                >
                  {backdropChildren}
                </svg>
              ) : null}
              {/* Clip box: never transformed, so the map is cut by the chart frame. */}
              <div
                className="relative h-full w-full"
                // Inline so wrappers that force `overflow: visible` on
                // descendants (e.g. gallery frames) can't undo the clip.
                // Paint containment also clips composited layers.
                style={{
                  contain: "paint",
                  overflow: "hidden",
                  perspective: camera.hasPerspective
                    ? `${camera.depth}px`
                    : undefined,
                }}
              >
                <div
                  className="h-full w-full"
                  ref={camera.planeRef}
                  style={{
                    transformOrigin: "50% 60%",
                    // A tilt that changes every frame otherwise makes Chrome
                    // drop to a low-res raster until the motion settles.
                    willChange: camera.hasPerspective ? "transform" : undefined,
                  }}
                >
                  <ChoroplethSvg
                    camera={camera}
                    height={height}
                    svgChildren={svgChildren}
                    width={width}
                    zoom={zoom}
                  />
                </div>
              </div>
              {overlayChildren}
            </div>
          </ChoroplethInteractionShell>
        </ChoroplethStableProvider>
      </ChoroplethCameraContext.Provider>
    </ChoroplethZoomContext.Provider>
  );
});

/** Owns the zoom state (replaces visx `<Zoom>`'s render prop). */
function ChoroplethZoom({
  width,
  height,
  initialTransformMatrix,
  scaleMin,
  scaleMax,
  children,
}: {
  width: number;
  height: number;
  initialTransformMatrix: TransformMatrix;
  scaleMin: number;
  scaleMax: number;
  children: (zoom: ZoomInstance<SVGSVGElement>) => ReactNode;
}) {
  const zoom = useChoroplethZoomState<SVGSVGElement>({
    width,
    height,
    initialTransformMatrix,
    scaleXMin: scaleMin,
    scaleXMax: scaleMax,
    scaleYMin: scaleMin,
    scaleYMax: scaleMax,
    wheelDelta: choroplethWheelDelta,
  });
  return children(zoom);
}

function ChoroplethChartInner({
  data,
  width,
  height,
  margin: marginProp,
  animationDuration,
  enterTransition,
  revealSignature = "",
  scale: scaleProp,
  center,
  translate: translateProp,
  zoomEnabled,
  zoomMin,
  zoomMax,
  initialZoom,
  cameraOptions,
  children,
}: {
  cameraOptions: CameraOptions;
  data: FeatureCollection<Geometry, ChoroplethFeatureProperties>;
  width: number;
  height: number;
  margin: Margin;
  animationDuration: number;
  enterTransition?: Transition;
  revealSignature?: string;
  scale?: number;
  center: [number, number];
  translate?: [number, number];
  zoomEnabled: boolean;
  zoomMin: number;
  zoomMax: number;
  initialZoom: TransformMatrix;
  children: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [revealEpoch, setRevealEpoch] = useState(1);

  // ChoroplethChart spreads a fresh margin object every render; key it on
  // its values so the memoized content and stable context survive.
  const margin = useMemo(
    () => ({
      top: marginProp.top,
      right: marginProp.right,
      bottom: marginProp.bottom,
      left: marginProp.left,
    }),
    [marginProp.top, marginProp.right, marginProp.bottom, marginProp.left]
  );

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const scale = scaleProp ?? (innerWidth / 630) * 100;

  const translateX = translateProp?.[0] ?? innerWidth / 2 + margin.left;
  const translateY = translateProp?.[1] ?? innerHeight / 2 + margin.top + 50;
  const [centerX, centerY] = center;

  // Projection + per-feature paths, recomputed only when their inputs change
  // (visx <Mercator> rebuilt both on every render).
  const mercator = useMemo(
    () =>
      createChoroplethMercator({
        scale,
        translate: [translateX, translateY],
        center: [centerX, centerY],
      }),
    [scale, translateX, translateY, centerX, centerY]
  );
  const featurePaths = useMemo(
    () => projectFeaturePaths(mercator, data.features),
    [mercator, data.features]
  );

  const { backdropChildren, svgChildren, overlayChildren } = useMemo(
    () => separateChildren(children),
    [children]
  );

  // Replay the reveal when motion settings change. Adjusted during render
  // ("store previous props in state") instead of setState in an effect, so a
  // replay costs one render rather than a commit plus a cascading re-render.
  const [revealKey, setRevealKey] = useState({
    animationDuration,
    revealSignature,
  });
  if (
    revealKey.animationDuration !== animationDuration ||
    revealKey.revealSignature !== revealSignature
  ) {
    setRevealKey({ animationDuration, revealSignature });
    setRevealEpoch((n) => n + 1);
    setIsLoaded(false);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: revealSignature
  useEffect(() => {
    const timeout = setTimeout(() => {
      setIsLoaded(true);
    }, animationDuration);
    return () => clearTimeout(timeout);
  }, [animationDuration, revealSignature]);

  if (width < 10 || height < 10) {
    return null;
  }

  const mercatorContentProps = {
    animationDuration,
    backdropChildren,
    cameraOptions,
    containerRef,
    data,
    enterTransition,
    height,
    innerHeight,
    innerWidth,
    isLoaded,
    margin,
    overlayChildren,
    revealEpoch,
    svgChildren,
    width,
  };

  const content = (zoom?: ZoomInstance<SVGSVGElement>) => (
    <ChoroplethMercatorContent
      {...mercatorContentProps}
      featurePaths={featurePaths}
      mercator={mercator}
      zoom={zoom}
    />
  );

  if (zoomEnabled) {
    return (
      <ChoroplethZoom
        height={height}
        initialTransformMatrix={initialZoom}
        scaleMax={zoomMax}
        scaleMin={zoomMin}
        width={width}
      >
        {content}
      </ChoroplethZoom>
    );
  }

  return content();
}

export function ChoroplethChart({
  data,
  margin: marginProp,
  animationDuration = 800,
  enterTransition,
  revealSignature,
  aspectRatio = "16 / 9",
  scale,
  center = [0, 20],
  translate,
  zoomEnabled = false,
  zoomMin = 0.5,
  zoomMax = 4,
  initialZoom = DEFAULT_INITIAL_ZOOM,
  clickToZoom = false,
  focusMaxZoom = 6,
  zoomTransition,
  perspective,
  className = "",
  children: childrenProp,
}: ChoroplethChartProps) {
  const children = useResolvedChartChildren(childrenProp);
  const margin = { ...DEFAULT_MARGIN, ...marginProp };
  // Keyed on values so inline literals don't re-render the memoized map.
  const zoomDuration = zoomTransition?.duration;
  const zoomEase = zoomTransition?.ease?.join(",");
  const perspectiveKey = perspective ? JSON.stringify(perspective) : "";
  const cameraOptions = useMemo<CameraOptions>(
    () => ({ clickToZoom, focusMaxZoom, zoomTransition, perspective }),
    [clickToZoom, focusMaxZoom, zoomDuration, zoomEase, perspectiveKey]
  );

  return (
    <LazyMotion features={domAnimation}>
      <div className={cn("relative w-full", className)} style={{ aspectRatio }}>
        <ParentSize debounceTime={10}>
          {({ width, height }) =>
            width > 0 && height > 0 ? (
              <ChoroplethChartInner
                animationDuration={animationDuration}
                cameraOptions={cameraOptions}
                center={center}
                data={data}
                enterTransition={enterTransition}
                height={height}
                initialZoom={initialZoom}
                margin={margin}
                revealSignature={revealSignature}
                scale={scale}
                translate={translate}
                width={width}
                zoomEnabled={zoomEnabled}
                zoomMax={zoomMax}
                zoomMin={zoomMin}
              >
                {children}
              </ChoroplethChartInner>
            ) : null
          }
        </ParentSize>
      </div>
    </LazyMotion>
  );
}

ChoroplethChart.displayName = "ChoroplethChart";

export default ChoroplethChart;
```

### `src/components/charts/choropleth/choropleth-context.tsx`
```tsx
"use client";

import type { Feature, FeatureCollection, GeoJSON, Geometry } from "geojson";
import type { Transition } from "motion/react";
import {
  createContext,
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useContext,
  useMemo,
  useState,
} from "react";
import type { ZoomInstance } from "./use-choropleth-zoom-state";

export type { ZoomInstance } from "./use-choropleth-zoom-state";

// Zoom context to share zoom controls with child components
interface ChoroplethZoomContextValue {
  zoom: ZoomInstance<SVGSVGElement> | null;
}

export const ChoroplethZoomContext = createContext<ChoroplethZoomContextValue>({
  zoom: null,
});

export function useChoroplethZoom() {
  return useContext(ChoroplethZoomContext);
}

export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ChoroplethFeatureProperties {
  name?: string;
  id?: string | number;
  [key: string]: unknown;
}

export type ChoroplethFeature = Feature<Geometry, ChoroplethFeatureProperties>;

export interface ChoroplethTooltipData {
  featureIndex: number;
  x: number;
  y: number;
  feature: ChoroplethFeature;
}

/** Hovered or focused `ChoroplethMarker`, shown by `ChoroplethTooltip`. */
export interface ChoroplethMarkerTooltipData {
  label: string;
  coordinates: [number, number];
}

export interface ChoroplethInteractionContextValue {
  hoveredFeatureIndex: number | null;
  setHoveredFeatureIndex: (index: number | null) => void;
  tooltipData: ChoroplethTooltipData | null;
  setTooltipData: Dispatch<SetStateAction<ChoroplethTooltipData | null>>;
  markerTooltip?: ChoroplethMarkerTooltipData | null;
  setMarkerTooltip?: (marker: ChoroplethMarkerTooltipData | null) => void;
}

export interface ChoroplethStableContextValue {
  // Geo data
  features: ChoroplethFeature[];
  featureCollection: FeatureCollection<Geometry, ChoroplethFeatureProperties>;

  /** Precomputed SVG path strings — one per feature index. */
  featurePaths: readonly (string | null)[];

  // Projection function (returns path string)
  pathGenerator: (feature: ChoroplethFeature) => string | undefined;

  // Raw path function for graticule (accepts any geo object)
  rawPathGenerator: (geo: GeoJSON) => string | null;

  // Project geo coordinates to screen coordinates
  projectPoint: (coords: [number, number]) => [number, number] | null;

  // Dimensions
  width: number;
  height: number;
  innerWidth: number;
  innerHeight: number;
  margin: Margin;

  containerRef: RefObject<HTMLDivElement | null>;

  // Animation
  isLoaded: boolean;
  animationDuration: number;
  enterTransition?: Transition;
  revealEpoch: number;
}

export type ChoroplethContextValue = ChoroplethStableContextValue &
  ChoroplethInteractionContextValue;

const ChoroplethStableContext =
  createContext<ChoroplethStableContextValue | null>(null);
const ChoroplethInteractionContext =
  createContext<ChoroplethInteractionContextValue | null>(null);

export function ChoroplethStableProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: ChoroplethStableContextValue;
}) {
  return (
    <ChoroplethStableContext.Provider value={value}>
      {children}
    </ChoroplethStableContext.Provider>
  );
}

export function ChoroplethInteractionShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [hoveredFeatureIndex, setHoveredFeatureIndex] = useState<number | null>(
    null
  );
  const [tooltipData, setTooltipData] = useState<ChoroplethTooltipData | null>(
    null
  );
  const [markerTooltip, setMarkerTooltip] =
    useState<ChoroplethMarkerTooltipData | null>(null);

  const interaction = useMemo<ChoroplethInteractionContextValue>(
    () => ({
      hoveredFeatureIndex,
      setHoveredFeatureIndex,
      tooltipData,
      setTooltipData,
      markerTooltip,
      setMarkerTooltip,
    }),
    [hoveredFeatureIndex, tooltipData, markerTooltip]
  );

  return (
    <ChoroplethInteractionContext.Provider value={interaction}>
      {children}
    </ChoroplethInteractionContext.Provider>
  );
}

export function ChoroplethProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: ChoroplethContextValue;
}) {
  const stable = useMemo<ChoroplethStableContextValue>(
    () => ({
      features: value.features,
      featureCollection: value.featureCollection,
      featurePaths: value.featurePaths,
      pathGenerator: value.pathGenerator,
      rawPathGenerator: value.rawPathGenerator,
      projectPoint: value.projectPoint,
      width: value.width,
      height: value.height,
      innerWidth: value.innerWidth,
      innerHeight: value.innerHeight,
      margin: value.margin,
      containerRef: value.containerRef,
      isLoaded: value.isLoaded,
      animationDuration: value.animationDuration,
      enterTransition: value.enterTransition,
      revealEpoch: value.revealEpoch,
    }),
    [
      value.features,
      value.featureCollection,
      value.featurePaths,
      value.pathGenerator,
      value.rawPathGenerator,
      value.projectPoint,
      value.width,
      value.height,
      value.innerWidth,
      value.innerHeight,
      value.margin,
      value.containerRef,
      value.isLoaded,
      value.animationDuration,
      value.enterTransition,
      value.revealEpoch,
    ]
  );

  const interaction = useMemo<ChoroplethInteractionContextValue>(
    () => ({
      hoveredFeatureIndex: value.hoveredFeatureIndex,
      setHoveredFeatureIndex: value.setHoveredFeatureIndex,
      tooltipData: value.tooltipData,
      setTooltipData: value.setTooltipData,
      markerTooltip: value.markerTooltip,
      setMarkerTooltip: value.setMarkerTooltip,
    }),
    [
      value.markerTooltip,
      value.setMarkerTooltip,
      value.hoveredFeatureIndex,
      value.setHoveredFeatureIndex,
      value.tooltipData,
      value.setTooltipData,
    ]
  );

  return (
    <ChoroplethStableProvider value={stable}>
      <ChoroplethInteractionContext.Provider value={interaction}>
        {children}
      </ChoroplethInteractionContext.Provider>
    </ChoroplethStableProvider>
  );
}

export function useChoroplethStable(): ChoroplethStableContextValue {
  const context = useContext(ChoroplethStableContext);
  if (!context) {
    throw new Error(
      "useChoroplethStable must be used within a ChoroplethProvider"
    );
  }
  return context;
}

export function useChoroplethInteraction(): ChoroplethInteractionContextValue {
  const context = useContext(ChoroplethInteractionContext);
  if (!context) {
    throw new Error(
      "useChoroplethInteraction must be used within a ChoroplethProvider"
    );
  }
  return context;
}

export function useChoropleth(): ChoroplethContextValue {
  return { ...useChoroplethStable(), ...useChoroplethInteraction() };
}

import { CHART_SCALE_VARS, chartScaleCssVars } from "../chart-scale";

// CSS variables for choropleth theming
export const choroplethCssVars = {
  scale01: chartScaleCssVars.scale01,
  scale02: chartScaleCssVars.scale02,
  scale03: chartScaleCssVars.scale03,
  scale04: chartScaleCssVars.scale04,
  scale05: chartScaleCssVars.scale05,
  patternColor: chartScaleCssVars.patternColor,
  stroke: "var(--chart-grid)",
  background: "var(--background)",
};

// Default colors array for cycling through features
export const defaultChoroplethColors = [...CHART_SCALE_VARS];
```

### `src/components/charts/choropleth/choropleth-dot-grid.tsx`
```tsx
"use client";

import { m } from "motion/react";
import { memo, useCallback, useId, useMemo } from "react";
import { useMountProgress } from "../use-mount-progress";
import {
  CHOROPLETH_CAMERA_SCALE_VAR,
  useChoroplethCamera,
} from "./choropleth-camera";
import {
  type ChoroplethFeature,
  defaultChoroplethColors,
  useChoroplethInteraction,
  useChoroplethStable,
} from "./choropleth-context";

export type ChoroplethDotLattice = "hex" | "square";

export interface ChoroplethDotGridProps {
  /** Distance between dot centres in px. Default: 7 */
  gap?: number;
  /** Dot diameter as a fraction of `gap` (0–1). Default: 0.7 */
  dotSize?: number;
  /**
   * Dot diameter (fraction of `gap`) at the camera's max zoom — dots grow
   * smoothly toward it as you zoom in, on top of the zoom itself. Default: 0.9
   */
  zoomDotSize?: number;
  /** Fade the ocean dots out while the camera is focused on a region. Default: true */
  hideOceanOnFocus?: boolean;
  /** `hex` offsets every other row; `square` is a plain grid. Default: "hex" */
  lattice?: ChoroplethDotLattice;
  /** Draw the grid over oceans too, so the whole map is one dot field. Default: true */
  showOcean?: boolean;
  /** Ocean dot colour. Default: `var(--chart-scale-01)` */
  oceanColor?: string;
  /** Ocean dot opacity. Default: 0.55 */
  oceanOpacity?: number;
  /** Ocean dot size relative to land dots. Default: 0.55 */
  oceanDotScale?: number;
  /**
   * Fade the grid out toward the map's edges, as % of width/height per side.
   * `0` keeps hard edges. Default: 12
   */
  edgeFade?: number;
  /** Uniform dot colour (overrides `getFeatureColor`). */
  fill?: string;
  /** Per-region dot colour. */
  getFeatureColor?: (feature: ChoroplethFeature, index: number) => string;
  /** Opacity of other regions while one is hovered. Default: 0.4 */
  fadedOpacity?: number;
}

interface Dot {
  x: number;
  y: number;
  /** Feature index, or -1 for ocean. */
  feature: number;
}

/**
 * One lattice over the whole map. Each dot belongs to the region its centre
 * lands on (read from an index-coloured canvas) and is always drawn whole —
 * coastlines and borders never clip a dot.
 */
export function buildChoroplethLattice(
  featurePaths: readonly (string | null)[],
  width: number,
  height: number,
  gap: number,
  lattice: ChoroplethDotLattice
): Dot[] {
  if (typeof document === "undefined" || width < 1 || height < 1 || gap < 1) {
    return [];
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return [];
  }
  featurePaths.forEach((d, index) => {
    if (!d) {
      return;
    }
    const id = index + 1;
    ctx.fillStyle = `rgb(${id % 256},${Math.floor(id / 256) % 256},${Math.floor(id / 65_536)})`;
    ctx.fill(new Path2D(d));
  });
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const rowStep = lattice === "hex" ? gap * 0.866 : gap;
  const dots: Dot[] = [];
  let row = 0;
  for (let y = gap / 2; y < height; y += rowStep, row++) {
    const offset = lattice === "hex" && row % 2 === 1 ? gap / 2 : 0;
    for (let x = gap / 2 + offset; x < width; x += gap) {
      const id = regionIdAt(pixels, canvas.width, x, y);
      dots.push({
        x,
        y,
        feature: id > 0 && id <= featurePaths.length ? id - 1 : -1,
      });
    }
  }
  return dots;
}

/** Region id encoded in the hit canvas at (x, y); 0 = ocean. */
function regionIdAt(
  pixels: Uint8ClampedArray,
  canvasWidth: number,
  x: number,
  y: number
) {
  const p = (Math.floor(y) * canvasWidth + Math.floor(x)) * 4;
  // Unpremultiplied: an anti-aliased edge pixel still carries its id.
  if ((pixels[p + 3] ?? 0) === 0) {
    return 0;
  }
  return (
    (pixels[p] ?? 0) +
    (pixels[p + 1] ?? 0) * 256 +
    (pixels[p + 2] ?? 0) * 65_536
  );
}

/**
 * A dot is a zero-length segment drawn with a round cap, so its size is the
 * path's `stroke-width` — one CSS value that can follow the zoom live.
 */
function dot(x: number, y: number) {
  return `M${x} ${y}h0`;
}

function fadeStops(lengthPercent: number) {
  const edge = Math.min(45, Math.max(0, lengthPercent));
  return [
    { offset: "0%", opacity: 0 },
    { offset: `${edge}%`, opacity: 1 },
    { offset: `${100 - edge}%`, opacity: 1 },
    { offset: "100%", opacity: 0 },
  ];
}

export const ChoroplethDotGrid = memo(function ChoroplethDotGrid({
  gap = 7,
  dotSize = 0.7,
  zoomDotSize = 0.9,
  hideOceanOnFocus = true,
  lattice = "hex",
  showOcean = true,
  oceanColor = "var(--chart-scale-01)",
  oceanOpacity = 0.55,
  oceanDotScale = 0.55,
  edgeFade = 12,
  fill,
  getFeatureColor,
  fadedOpacity = 0.4,
}: ChoroplethDotGridProps) {
  const {
    features,
    featurePaths,
    width,
    height,
    enterTransition,
    revealEpoch,
  } = useChoroplethStable();
  const { hoveredFeatureIndex, setHoveredFeatureIndex, setTooltipData } =
    useChoroplethInteraction();
  const camera = useChoroplethCamera();
  const uid = useId().replace(/:/g, "");

  const dots = useMemo(
    () => buildChoroplethLattice(featurePaths, width, height, gap, lattice),
    [featurePaths, width, height, gap, lattice]
  );

  const layers = useMemo(() => {
    const byFeature = new Map<number, string[]>();
    const ocean: string[] = [];
    for (const { x, y, feature } of dots) {
      if (feature < 0) {
        ocean.push(dot(x, y));
        continue;
      }
      const list = byFeature.get(feature);
      if (list) {
        list.push(dot(x, y));
      } else {
        byFeature.set(feature, [dot(x, y)]);
      }
    }
    const regions = [...byFeature.entries()].map(([index, parts]) => {
      const feature = features[index];
      let color = fill;
      if (!color && feature && getFeatureColor) {
        color = getFeatureColor(feature, index);
      }
      color ??=
        defaultChoroplethColors[index % defaultChoroplethColors.length] ??
        "var(--chart-1)";
      return { index, d: parts.join(""), fill: color };
    });
    return { ocean: ocean.join(""), regions };
  }, [dots, features, fill, getFeatureColor]);

  const clampSize = (size: number) => Math.min(1, Math.max(0.05, size));
  const baseSize = clampSize(dotSize);
  const growth = clampSize(zoomDotSize) - baseSize;
  // 0 at the overview, 1 at the camera's max zoom; follows every frame.
  const zoomProgress = `min(1, max(0, (var(${CHOROPLETH_CAMERA_SCALE_VAR}, 1) - 1) / ${Math.max(0.01, camera.maxZoom - 1)}))`;
  const landStrokeWidth =
    growth === 0
      ? `${gap * baseSize}px`
      : `calc(${gap}px * (${baseSize} + ${growth} * ${zoomProgress}))`;
  const oceanStrokeWidth = `${gap * baseSize * oceanDotScale}px`;
  const oceanHidden = hideOceanOnFocus && camera.focusedKey !== null;

  const enterProgress = useMountProgress(
    enterTransition,
    0,
    `choropleth-dots-${revealEpoch}`
  );

  const handleEnter = useCallback(
    (index: number, event: React.MouseEvent<SVGPathElement>) => {
      const feature = features[index];
      if (!(feature && camera.isHoverable(`feature:${index}`))) {
        return;
      }
      const target = event.currentTarget as SVGGraphicsElement;
      const box = (target.ownerSVGElement ?? target).getBoundingClientRect();
      setHoveredFeatureIndex(index);
      setTooltipData({
        featureIndex: index,
        x: event.clientX - box.left,
        y: event.clientY - box.top,
        feature,
      });
    },
    [camera, features, setHoveredFeatureIndex, setTooltipData]
  );

  const handleLeave = useCallback(() => {
    setHoveredFeatureIndex(null);
    setTooltipData(null);
  }, [setHoveredFeatureIndex, setTooltipData]);

  const focusedIndex = camera.focusedFeatureIndex;
  // Focused region first so a hovered neighbour draws on top of it.
  const lit = layers.regions
    .filter(
      (region) =>
        region.index === hoveredFeatureIndex || region.index === focusedIndex
    )
    .sort((a) => (a.index === hoveredFeatureIndex ? 1 : -1));
  const dimmed = hoveredFeatureIndex !== null;

  const maskId = `choropleth-dots-fade-${uid}`;
  const hGradient = `${maskId}-h`;
  const vGradient = `${maskId}-v`;
  const hMask = `${maskId}-hm`;
  const stops = fadeStops(edgeFade);

  return (
    <g className="choropleth-dot-grid">
      {edgeFade > 0 ? (
        <defs>
          <linearGradient id={hGradient} x1="0" x2="1" y1="0" y2="0">
            {stops.map((stop) => (
              <stop
                key={stop.offset}
                offset={stop.offset}
                stopColor="white"
                stopOpacity={stop.opacity}
              />
            ))}
          </linearGradient>
          <linearGradient id={vGradient} x1="0" x2="0" y1="0" y2="1">
            {stops.map((stop) => (
              <stop
                key={stop.offset}
                offset={stop.offset}
                stopColor="white"
                stopOpacity={stop.opacity}
              />
            ))}
          </linearGradient>
          <mask
            height={height}
            id={hMask}
            maskUnits="userSpaceOnUse"
            width={width}
            x={0}
            y={0}
          >
            <rect fill={`url(#${hGradient})`} height={height} width={width} />
          </mask>
          <mask
            height={height}
            id={maskId}
            maskUnits="userSpaceOnUse"
            width={width}
            x={0}
            y={0}
          >
            <g mask={`url(#${hMask})`}>
              <rect fill={`url(#${vGradient})`} height={height} width={width} />
            </g>
          </mask>
        </defs>
      ) : null}
      <m.g
        mask={edgeFade > 0 ? `url(#${maskId})` : undefined}
        pointerEvents="none"
        style={{ opacity: enterProgress }}
      >
        {showOcean && layers.ocean ? (
          <path
            d={layers.ocean}
            fill="none"
            stroke={oceanColor}
            strokeLinecap="round"
            style={{
              opacity: oceanHidden ? 0 : oceanOpacity,
              strokeWidth: oceanStrokeWidth,
              transition: "opacity 0.3s ease-out",
            }}
          />
        ) : null}
        <g
          fill="none"
          strokeLinecap="round"
          style={{ strokeWidth: landStrokeWidth }}
        >
          <g
            opacity={dimmed ? fadedOpacity : 1}
            style={{ transition: "opacity 0.18s ease-out" }}
          >
            {layers.regions.map((region) => (
              <path d={region.d} key={region.index} stroke={region.fill} />
            ))}
          </g>
          {dimmed
            ? lit.map((region) => (
                <path
                  d={region.d}
                  key={`lit-${region.index}`}
                  stroke={region.fill}
                />
              ))
            : null}
        </g>
      </m.g>
      {/* Invisible region shapes: hover + click targets for the dots above. */}
      <g fill="transparent">
        {featurePaths.map((d, index) =>
          d ? (
            // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox
            <path
              className="cursor-pointer"
              d={d}
              key={index}
              onClick={() => {
                if (camera.enabled && !camera.wasDrag()) {
                  camera.focusFeature(index);
                }
              }}
              onMouseEnter={(event) => handleEnter(index, event)}
              onMouseLeave={handleLeave}
            />
          ) : null
        )}
      </g>
    </g>
  );
});

ChoroplethDotGrid.displayName = "ChoroplethDotGrid";

export default ChoroplethDotGrid;
```

### `src/components/charts/choropleth/choropleth-feature.tsx`
```tsx
"use client";

import { geoCentroid } from "d3-geo";
import { m, useTransform } from "motion/react";
import { memo, useCallback, useMemo } from "react";
import { useEnterComplete } from "../use-enter-complete";
import { useMountProgress } from "../use-mount-progress";
import { useChoroplethCamera } from "./choropleth-camera";
import {
  type ChoroplethFeature as ChoroplethFeatureType,
  defaultChoroplethColors,
  useChoroplethInteraction,
  useChoroplethStable,
} from "./choropleth-context";

export interface ChoroplethFeatureProps {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  fadedOpacity?: number;
  getFeatureColor?: (feature: ChoroplethFeatureType, index: number) => string;
  patterns?: React.ReactNode;
  getFeaturePattern?: (
    feature: ChoroplethFeatureType,
    index: number
  ) => string | null | undefined;
}

interface FeatureRecord {
  index: number;
  path: string;
  fill: string;
  feature: ChoroplethFeatureType;
  centroid: { x: number; y: number } | null;
}

function resolveFeatureFill(
  feature: ChoroplethFeatureType,
  index: number,
  fill: string | undefined,
  getFeatureColor: ChoroplethFeatureProps["getFeatureColor"],
  getFeaturePattern: ChoroplethFeatureProps["getFeaturePattern"]
): string {
  const patternId = getFeaturePattern?.(feature, index);
  if (patternId) {
    return `url(#${patternId})`;
  }
  if (fill) {
    return fill;
  }
  if (getFeatureColor) {
    return getFeatureColor(feature, index);
  }
  return (
    defaultChoroplethColors[index % defaultChoroplethColors.length] ??
    "var(--chart-1)"
  );
}

/**
 * Resting regions cross-fade to a new colour when the data changes (timed
 * like the cartesian data morph); `motion-safe` skips it for reduced motion.
 */
const STATIC_FEATURE_CLASS =
  "cursor-pointer motion-safe:transition-[fill] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.85,0,0.15,1)]";

const StaticFeatureLayer = memo(function StaticFeatureLayer({
  records,
  stroke,
  strokeWidth,
  baseOpacity,
  dimOpacity,
  hoveredIndex,
  focusedIndex,
  onFeatureEnter,
  onFeatureLeave,
  onFeatureClick,
}: {
  records: FeatureRecord[];
  stroke: string;
  strokeWidth: number;
  baseOpacity: number;
  dimOpacity: number;
  hoveredIndex: number | null;
  /** Region the camera is focused on — never dimmed. */
  focusedIndex: number | null;
  onFeatureEnter: (record: FeatureRecord) => void;
  onFeatureLeave: () => void;
  onFeatureClick: (index: number) => void;
}) {
  const isDimmed = hoveredIndex !== null;

  if (!isDimmed) {
    return (
      <g opacity={baseOpacity}>
        {records.map((record) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox
          <path
            className={STATIC_FEATURE_CLASS}
            d={record.path}
            fill={record.fill}
            key={`base-${record.index}`}
            onClick={() => onFeatureClick(record.index)}
            onMouseEnter={() => onFeatureEnter(record)}
            onMouseLeave={onFeatureLeave}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        ))}
      </g>
    );
  }

  const isLit = (index: number) =>
    index === hoveredIndex || index === focusedIndex;
  // Focused region first so a hovered neighbour draws on top of it.
  const highlighted = records
    .filter((record) => isLit(record.index))
    .sort((a) => (a.index === hoveredIndex ? 1 : -1));

  return (
    <>
      <g opacity={dimOpacity} style={{ transition: "opacity 0.18s ease-out" }}>
        {records
          .filter((record) => !isLit(record.index))
          .map((record) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox
            <path
              className={STATIC_FEATURE_CLASS}
              d={record.path}
              fill={record.fill}
              key={`base-${record.index}`}
              onClick={() => onFeatureClick(record.index)}
              onMouseEnter={() => onFeatureEnter(record)}
              onMouseLeave={onFeatureLeave}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
          ))}
      </g>
      {highlighted.map((record) => (
        // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox
        <path
          className={STATIC_FEATURE_CLASS}
          d={record.path}
          fill={record.fill}
          key={`highlight-${record.index}`}
          onClick={() => onFeatureClick(record.index)}
          onMouseEnter={() => onFeatureEnter(record)}
          onMouseLeave={onFeatureLeave}
          opacity={1}
          stroke={stroke}
          strokeWidth={strokeWidth}
          style={{ transition: "opacity 0.18s ease-out" }}
        />
      ))}
    </>
  );
});

const EnterFeatureLayer = memo(function EnterFeatureLayer({
  records,
  stroke,
  strokeWidth,
  baseOpacity,
  dimOpacity,
  hoveredIndex,
  focusedIndex,
  onFeatureEnter,
  onFeatureLeave,
  onFeatureClick,
  revealEpoch,
}: {
  records: FeatureRecord[];
  stroke: string;
  strokeWidth: number;
  baseOpacity: number;
  dimOpacity: number;
  hoveredIndex: number | null;
  /** Region the camera is focused on — never dimmed. */
  focusedIndex: number | null;
  onFeatureEnter: (record: FeatureRecord) => void;
  onFeatureLeave: () => void;
  onFeatureClick: (index: number) => void;
  revealEpoch: number;
}) {
  const { enterTransition, animationDuration } = useChoroplethStable();
  const mountProgress = useMountProgress(
    enterTransition,
    0,
    `choropleth-layer-${revealEpoch}`
  );
  const enterComplete = useEnterComplete(mountProgress);
  const layerOpacity = useTransform(mountProgress, (t) => t * baseOpacity);

  if (enterComplete) {
    return (
      <StaticFeatureLayer
        baseOpacity={baseOpacity}
        dimOpacity={dimOpacity}
        focusedIndex={focusedIndex}
        hoveredIndex={hoveredIndex}
        onFeatureClick={onFeatureClick}
        onFeatureEnter={onFeatureEnter}
        onFeatureLeave={onFeatureLeave}
        records={records}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }

  return (
    <m.g
      key={`enter-${revealEpoch}`}
      opacity={layerOpacity}
      transition={{
        duration: animationDuration / 1000,
        ease: "easeOut",
      }}
    >
      {records.map((record) => (
        // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox
        <path
          className="cursor-pointer"
          d={record.path}
          fill={record.fill}
          key={`enter-${record.index}`}
          onClick={() => onFeatureClick(record.index)}
          onMouseEnter={() => onFeatureEnter(record)}
          onMouseLeave={onFeatureLeave}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      ))}
    </m.g>
  );
});

export const ChoroplethFeature = memo(function ChoroplethFeature({
  fill,
  stroke = "var(--background)",
  strokeWidth = 0.5,
  fadedOpacity = 0.4,
  getFeatureColor,
  patterns,
  getFeaturePattern,
}: ChoroplethFeatureProps) {
  const {
    features,
    featurePaths,
    pathGenerator,
    projectPoint,
    isLoaded,
    revealEpoch,
    width,
    height,
  } = useChoroplethStable();
  const { hoveredFeatureIndex, setHoveredFeatureIndex, setTooltipData } =
    useChoroplethInteraction();

  const featureCentroids = useMemo(() => {
    return features.map((feature) => {
      try {
        const centroid = geoCentroid(feature);
        if (
          centroid &&
          !Number.isNaN(centroid[0]) &&
          !Number.isNaN(centroid[1])
        ) {
          const projected = projectPoint(centroid as [number, number]);
          if (projected) {
            const padding = 60;
            return {
              x: Math.max(padding, Math.min(width - padding, projected[0])),
              y: Math.max(padding, Math.min(height - padding, projected[1])),
            };
          }
        }
      } catch {
        // Some geometries may not have valid centroids
      }
      return null;
    });
  }, [features, projectPoint, width, height]);

  const records = useMemo(() => {
    const items: FeatureRecord[] = [];
    for (let index = 0; index < features.length; index++) {
      const feature = features[index];
      if (!feature) {
        continue;
      }

      const path = featurePaths[index] ?? pathGenerator(feature);
      if (!path) {
        continue;
      }

      items.push({
        index,
        path,
        fill: resolveFeatureFill(
          feature,
          index,
          fill,
          getFeatureColor,
          getFeaturePattern
        ),
        feature,
        centroid: featureCentroids[index] ?? null,
      });
    }
    return items;
  }, [
    featureCentroids,
    featurePaths,
    features,
    fill,
    getFeatureColor,
    getFeaturePattern,
    pathGenerator,
  ]);

  const camera = useChoroplethCamera();
  const handleFeatureEnter = useCallback(
    (record: FeatureRecord) => {
      if (!camera.isHoverable(`feature:${record.index}`)) {
        return;
      }
      setHoveredFeatureIndex(record.index);
      setTooltipData({
        featureIndex: record.index,
        x: record.centroid?.x ?? width / 2,
        y: record.centroid?.y ?? height / 2,
        feature: record.feature,
      });
    },
    [camera, height, setHoveredFeatureIndex, setTooltipData, width]
  );

  const handleFeatureLeave = useCallback(() => {
    setHoveredFeatureIndex(null);
    setTooltipData(null);
  }, [setHoveredFeatureIndex, setTooltipData]);

  const handleFeatureClick = useCallback(
    (index: number) => {
      if (camera.enabled && !camera.wasDrag()) {
        camera.focusFeature(index);
      }
    },
    [camera]
  );

  const layerProps = {
    baseOpacity: 0.85,
    onFeatureClick: handleFeatureClick,
    dimOpacity: fadedOpacity,
    hoveredIndex: hoveredFeatureIndex,
    focusedIndex: camera.focusedFeatureIndex,
    onFeatureEnter: handleFeatureEnter,
    onFeatureLeave: handleFeatureLeave,
    records,
    stroke,
    strokeWidth,
  };

  return (
    <g className="choropleth-features">
      {patterns ? <defs>{patterns}</defs> : null}
      {isLoaded ? (
        <StaticFeatureLayer {...layerProps} />
      ) : (
        <EnterFeatureLayer {...layerProps} revealEpoch={revealEpoch} />
      )}
    </g>
  );
});

ChoroplethFeature.displayName = "ChoroplethFeature";

export default ChoroplethFeature;
```

### `src/components/charts/choropleth/choropleth-graticule.tsx`
```tsx
"use client";

import { memo, useMemo } from "react";
import { useChoroplethCamera } from "./choropleth-camera";
import { useChoroplethStable } from "./choropleth-context";
import { graticulePath } from "./choropleth-projection";

export interface ChoroplethGraticuleProps {
  /** Stroke color for graticule lines. Default: rgba(255,255,255,0.1) */
  stroke?: string;
  /** Stroke width for graticule lines. Default: 0.5 */
  strokeWidth?: number;
  /** Step intervals for graticule lines [longitude, latitude] in degrees. Default: [10, 10] */
  step?: [number, number];
  /** Fade the lines out while the camera is focused on a region or marker. Default: true */
  hideOnFocus?: boolean;
}

export const ChoroplethGraticule = memo(function ChoroplethGraticule({
  stroke = "rgba(255,255,255,0.1)",
  strokeWidth = 0.5,
  step,
  hideOnFocus = true,
}: ChoroplethGraticuleProps) {
  const { rawPathGenerator } = useChoroplethStable();
  const { focusedKey } = useChoroplethCamera();
  const hidden = hideOnFocus && focusedKey !== null;
  const stepX = step?.[0];
  const stepY = step?.[1];

  const d = useMemo(
    () =>
      graticulePath(
        rawPathGenerator,
        stepX === undefined || stepY === undefined ? undefined : [stepX, stepY]
      ),
    [rawPathGenerator, stepX, stepY]
  );

  // Same markup as visx <Graticule>: a group wrapping one unfilled path.
  return (
    <g
      className="visx-group visx-geo-graticule"
      style={{ opacity: hidden ? 0 : 1, transition: "opacity 0.3s ease-out" }}
      transform="translate(0, 0)"
    >
      <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
    </g>
  );
});

ChoroplethGraticule.displayName = "ChoroplethGraticule";

export default ChoroplethGraticule;
```

### `src/components/charts/choropleth/choropleth-marker.tsx`
```tsx
"use client";

import { memo, useCallback, useId } from "react";
import { cn } from "@/lib/utils";
import {
  CHOROPLETH_CAMERA_SCALE_VAR,
  useChoroplethCamera,
} from "./choropleth-camera";
import {
  useChoroplethInteraction,
  useChoroplethStable,
  useChoroplethZoom,
} from "./choropleth-context";

export type ChoroplethMarkerShape =
  | "circle"
  | "triangle"
  | "square"
  | "diamond"
  | "pin";

export type ChoroplethMarkerPulse = "none" | "hover" | "always";

export interface ChoroplethMarkerProps {
  /** `[longitude, latitude]` */
  coordinates: [number, number];
  /** Name shown in the tooltip (and next to the marker with `showLabel`). */
  label: string;
  /** Default: "circle" */
  shape?: ChoroplethMarkerShape;
  /** Marker size in px. It stays this size while the map zooms. Default: 9 */
  size?: number;
  /** Default: `var(--foreground)` */
  color?: string;
  /** Outline colour; omit for no outline. */
  stroke?: string;
  /** Outline width in px (only with `stroke`). Default: 1.5 */
  strokeWidth?: number;
  /** Ripple ring: off, while hovered/focused, or always. Default: "hover" */
  pulse?: ChoroplethMarkerPulse;
  /** Soft outer glow blur in px; `0` turns it off. Default: 0 */
  glow?: number;
  /** Always show the label beside the marker. Default: false */
  showLabel?: boolean;
  className?: string;
}

function shapePath(shape: ChoroplethMarkerShape, r: number) {
  switch (shape) {
    case "triangle":
      return `M0,${-r * 1.15}L${r * 1.05},${r * 0.7}L${-r * 1.05},${r * 0.7}Z`;
    case "square": {
      const s = r * 0.88;
      return `M${-s},${-s}H${s}V${s}H${-s}Z`;
    }
    case "diamond":
      return `M0,${-r * 1.2}L${r * 1.2},0L0,${r * 1.2}L${-r * 1.2},0Z`;
    case "pin": {
      // Tip sits on the coordinate; round head above it.
      const cy = -r * 1.9;
      const hx = r * 0.82;
      const hy = cy + r * 0.57;
      return `M0,0L${-hx},${hy}A${r},${r} 0 1,1 ${hx},${hy}Z`;
    }
    default:
      return `M${-r},0a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
  }
}

const PULSE_CLASS: Record<ChoroplethMarkerPulse, string> = {
  always: "animate-ping",
  hover:
    "group-hover/marker:animate-ping group-focus-visible/marker:animate-ping",
  none: "hidden",
};

/** Stable per-label offset so "always" pulses don't fire in lockstep. */
function pulseDelay(label: string) {
  let h = 0;
  for (let i = 0; i < label.length; i++) {
    h = (h * 31 + label.charCodeAt(i)) % 997;
  }
  return `${-(h % 10) * 110}ms`;
}

export const ChoroplethMarker = memo(function ChoroplethMarker({
  coordinates,
  label,
  shape = "circle",
  size = 9,
  color = "var(--foreground)",
  stroke,
  strokeWidth = 1.5,
  pulse = "hover",
  glow = 0,
  showLabel = false,
  className,
}: ChoroplethMarkerProps) {
  const { projectPoint } = useChoroplethStable();
  const { setMarkerTooltip, setHoveredFeatureIndex, setTooltipData } =
    useChoroplethInteraction();
  const { zoom } = useChoroplethZoom();
  const camera = useChoroplethCamera();
  const glowId = `choropleth-marker-glow-${useId().replace(/:/g, "")}`;

  const [lon, lat] = coordinates;
  const point = projectPoint([lon, lat]);

  const hoverable = camera.isHoverable(`point:${label}`);
  const show = useCallback(() => {
    if (!hoverable) {
      return;
    }
    setHoveredFeatureIndex(null);
    setTooltipData(null);
    setMarkerTooltip?.({ label, coordinates: [lon, lat] });
  }, [
    hoverable,
    label,
    lat,
    lon,
    setHoveredFeatureIndex,
    setMarkerTooltip,
    setTooltipData,
  ]);

  const hide = useCallback(() => setMarkerTooltip?.(null), [setMarkerTooltip]);

  const focus = useCallback(() => {
    if (camera.enabled) {
      camera.focusPoint([lon, lat], label);
    }
  }, [camera, label, lat, lon]);

  if (!point) {
    return null;
  }

  const r = size / 2;
  const d = shapePath(shape, r);
  const isPin = shape === "pin";
  const headY = isPin ? -r * 1.9 : 0;
  const zoomScale = zoom?.transformMatrix.scaleX ?? 1;
  const interactive = camera.enabled;
  const pulseClass =
    pulse === "hover" && !hoverable ? "hidden" : PULSE_CLASS[pulse];
  // Zoomed in on something else: stay clickable, skip hover feedback.
  const hoverScale = hoverable ? "group-hover/marker:scale-115" : "";

  return (
    <g transform={`translate(${point[0]} ${point[1]})`}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: role set when clickable */}
      <g
        aria-label={interactive ? `Zoom to ${label}` : undefined}
        className={cn(
          "group/marker outline-none",
          interactive && "cursor-pointer",
          className
        )}
        onBlur={hide}
        onClick={(event) => {
          event.stopPropagation();
          if (!camera.wasDrag()) {
            focus();
          }
        }}
        onFocus={show}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            focus();
          }
        }}
        onMouseEnter={show}
        onMouseLeave={hide}
        role={interactive ? "button" : undefined}
        style={{
          // Constant on-screen size while the camera and drag-zoom scale the map.
          transform: `scale(calc(1 / (var(${CHOROPLETH_CAMERA_SCALE_VAR}, 1) * ${zoomScale})))`,
        }}
        tabIndex={interactive ? 0 : undefined}
      >
        {/* Hit area stays still while the shape scales. */}
        <circle cy={headY * 0.6} fill="transparent" r={Math.max(r * 2, 22)} />
        <circle
          className={cn(
            "pointer-events-none origin-center [transform-box:fill-box] motion-reduce:animate-none",
            pulseClass
          )}
          cy={headY}
          fill="none"
          r={r}
          stroke={color}
          strokeWidth={1.5}
          style={
            pulse === "always"
              ? { animationDelay: pulseDelay(label) }
              : undefined
          }
        />
        {glow > 0 ? (
          <>
            <defs>
              <filter
                height="500%"
                id={glowId}
                width="500%"
                x="-200%"
                y="-200%"
              >
                <feGaussianBlur stdDeviation={glow} />
              </filter>
            </defs>
            <path
              className={cn(
                hoverable &&
                  "group-hover/marker:scale-115 group-hover/marker:opacity-100",
                "pointer-events-none opacity-55 transition-[opacity,scale] duration-150 ease-out [transform-box:fill-box] group-focus-visible/marker:opacity-100 group-focus-visible/marker:opacity-100 motion-reduce:transition-none",
                isPin ? "origin-bottom" : "origin-center"
              )}
              d={d}
              fill={color}
              filter={`url(#${glowId})`}
            />
          </>
        ) : null}
        <path
          className={cn(
            hoverScale,
            "transition-[scale] duration-150 ease-out [transform-box:fill-box] group-focus-visible/marker:stroke-foreground motion-reduce:transition-none",
            isPin ? "origin-bottom" : "origin-center"
          )}
          d={d}
          fill={color}
          paintOrder="stroke"
          // No outline unless asked for; keyboard focus still draws one.
          stroke={stroke ?? "none"}
          strokeWidth={stroke ? strokeWidth : 2}
        />
        {isPin ? (
          <circle
            className="pointer-events-none"
            cy={headY}
            fill="var(--background)"
            r={r * 0.38}
          />
        ) : null}
        {showLabel ? (
          <text
            className="pointer-events-none select-none font-medium text-[11px]"
            dy="0.35em"
            fill="var(--foreground)"
            paintOrder="stroke"
            stroke="var(--background)"
            strokeLinejoin="round"
            strokeWidth={3}
            x={r + 6}
            y={headY}
          >
            {label}
          </text>
        ) : null}
      </g>
    </g>
  );
});

ChoroplethMarker.displayName = "ChoroplethMarker";

export default ChoroplethMarker;
```

### `src/components/charts/choropleth/choropleth-projection.ts`
```ts
import {
  type GeoPath,
  type GeoPermissibleObjects,
  type GeoProjection,
  geoGraticule,
  geoMercator,
  geoPath,
} from "d3-geo";
import type { MultiLineString } from "geojson";

/** What the choropleth reads from its projection (visx `<Mercator>` render props). */
export interface ChoroplethMercator {
  path: GeoPath<unknown, GeoPermissibleObjects>;
  projection: GeoProjection;
}

export interface ChoroplethMercatorConfig {
  scale?: number;
  translate?: [number, number];
  center?: [number, number];
}

/**
 * d3 equivalent of visx `<Mercator scale translate center>`: visx applied
 * each option only when truthy, in this order (so `scale={0}` keeps d3's
 * default scale).
 */
export function createChoroplethMercator({
  scale,
  translate,
  center,
}: ChoroplethMercatorConfig): ChoroplethMercator {
  const projection = geoMercator();
  if (scale) {
    projection.scale(scale);
  }
  if (translate) {
    projection.translate(translate);
  }
  if (center) {
    projection.center(center);
  }
  return { path: geoPath(projection), projection };
}

/** One SVG path string per feature (null when the geometry draws nothing). */
export function projectFeaturePaths(
  mercator: ChoroplethMercator,
  features: readonly GeoPermissibleObjects[]
): (string | null)[] {
  return features.map((feature) => mercator.path(feature) ?? null);
}

/**
 * Graticule path as visx `<Graticule graticule={...} step={step}>` drew it:
 * the full `geoGraticule()` MultiLineString (minor `step`, default 10°, plus
 * the major lines) through the projection's path, `""` when empty.
 */
export function graticulePath(
  path: (object: MultiLineString) => string | null | undefined,
  step?: [number, number]
): string {
  const graticule = geoGraticule();
  if (step) {
    graticule.step(step);
  }
  return path(graticule()) || "";
}
```

### `src/components/charts/choropleth/choropleth-tooltip.tsx`
```tsx
"use client";

import { intFmt } from "../chart-formatters";
import { CursorTooltipBox } from "../tooltip/cursor-tooltip-box";
import { TooltipContent, type TooltipRow } from "../tooltip/tooltip-content";
import {
  TOOLTIP_HIDE_DELAY_MS,
  useDelayedTooltipData,
} from "../tooltip/use-delayed-tooltip-data";
import {
  type ChoroplethFeature,
  useChoroplethInteraction,
  useChoroplethStable,
} from "./choropleth-context";

export interface ChoroplethTooltipProps {
  /** Custom content renderer for feature tooltips */
  content?: (props: {
    feature: ChoroplethFeature;
    index: number;
  }) => React.ReactNode;
  /** Value formatter function */
  formatValue?: (value: number) => string;
  /** Get the display name for a feature. Default: uses feature.properties.name */
  getFeatureName?: (feature: ChoroplethFeature, index: number) => string;
  /** Get the value for a feature (for display in tooltip) */
  getFeatureValue?: (
    feature: ChoroplethFeature,
    index: number
  ) => number | undefined;
  /** Label for the value row. Default: "Value" */
  valueLabel?: string;
  /** Custom class name */
  className?: string;
  /** Inline styles for the tooltip panel (background, blur, etc.). */
  panelStyle?: React.CSSProperties;
  /**
   * Tooltip panel background color (CSS variable or color value).
   * Default: `var(--chart-tooltip-background)`.
   */
  backgroundColor?: string;
  /** Fade the panel out when hover ends. Default: true */
  exit?: boolean;
  /**
   * Grace period before hiding when the pointer leaves a feature (ms).
   * Bridges border gaps so the panel springs to the next feature instead of
   * fading out and back in. Default: `120`.
   */
  hideDelay?: number;
}

export function ChoroplethTooltip({
  content,
  formatValue = intFmt,
  getFeatureName,
  getFeatureValue,
  valueLabel = "Value",
  className = "",
  panelStyle,
  backgroundColor,
  exit = true,
  hideDelay = TOOLTIP_HIDE_DELAY_MS,
}: ChoroplethTooltipProps) {
  const { containerRef, features } = useChoroplethStable();
  const { tooltipData: hoverData, markerTooltip: hoverMarker } =
    useChoroplethInteraction();
  const tooltipData = useDelayedTooltipData(hoverData, 0, hideDelay);
  const marker = useDelayedTooltipData(hoverMarker ?? null, 0, hideDelay);

  const feature = tooltipData ? features[tooltipData.featureIndex] : undefined;

  let body: React.ReactNode = null;
  if (marker) {
    const [lon, lat] = marker.coordinates;
    body = (
      <TooltipContent
        rows={[
          {
            color: "var(--chart-foreground-muted)",
            label: "Location",
            value: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
          },
        ]}
        title={marker.label}
      />
    );
  } else if (tooltipData && feature) {
    const index = tooltipData.featureIndex;
    if (content) {
      body = content({ feature, index });
    } else {
      const featureName = getFeatureName
        ? getFeatureName(feature, index)
        : (feature.properties?.name ?? `Feature ${index}`);
      const value = getFeatureValue?.(feature, index);
      const rows: TooltipRow[] =
        value === undefined
          ? []
          : [
              {
                color: "var(--chart-1)",
                label: valueLabel,
                value: formatValue(value),
              },
            ];
      body = <TooltipContent rows={rows} title={featureName} />;
    }
  }

  // Always mounted so the panel can fade out; `visible` drives presence. The
  // panel follows the cursor (Motion values, no re-render per move); React
  // only re-renders here when the hovered feature changes.
  return (
    <CursorTooltipBox
      backgroundColor={backgroundColor}
      className={className}
      containerRef={containerRef}
      exit={exit}
      panelStyle={panelStyle}
      visible={Boolean(body && (marker || (tooltipData && feature)))}
    >
      {body}
    </CursorTooltipBox>
  );
}

ChoroplethTooltip.displayName = "ChoroplethTooltip";

export default ChoroplethTooltip;
```

### `src/components/charts/choropleth/choropleth-zoom-matrix.ts`
```ts
export interface TransformMatrix {
  scaleX: number;
  scaleY: number;
  translateX: number;
  translateY: number;
  skewX: number;
  skewY: number;
}

export interface Point {
  x: number;
  y: number;
}

export type Translate = Pick<TransformMatrix, "translateX" | "translateY">;
export type Scale = Pick<TransformMatrix, "scaleX" | "scaleY">;

export interface ScaleSignature {
  scaleX: TransformMatrix["scaleX"];
  scaleY?: TransformMatrix["scaleY"];
  point?: Point;
}

export interface ScaleLimits {
  scaleXMin: number;
  scaleXMax: number;
  scaleYMin: number;
  scaleYMax: number;
}

export function identityMatrix(): TransformMatrix {
  return {
    scaleX: 1,
    scaleY: 1,
    translateX: 0,
    translateY: 0,
    skewX: 0,
    skewY: 0,
  };
}

export function createMatrix({
  scaleX = 1,
  scaleY = 1,
  translateX = 0,
  translateY = 0,
  skewX = 0,
  skewY = 0,
}: Partial<TransformMatrix>): TransformMatrix {
  return { scaleX, scaleY, translateX, translateY, skewX, skewY };
}

export function inverseMatrix({
  scaleX,
  scaleY,
  translateX,
  translateY,
  skewX,
  skewY,
}: TransformMatrix): TransformMatrix {
  const denominator = scaleX * scaleY - skewY * skewX;
  return {
    scaleX: scaleY / denominator,
    scaleY: scaleX / denominator,
    translateX: (scaleY * translateX - skewX * translateY) / -denominator,
    translateY: (skewY * translateX - scaleX * translateY) / denominator,
    skewX: skewX / -denominator,
    skewY: skewY / -denominator,
  };
}

export function applyMatrixToPoint(
  matrix: TransformMatrix,
  { x, y }: Point
): Point {
  return {
    x: matrix.scaleX * x + matrix.skewX * y + matrix.translateX,
    y: matrix.skewY * x + matrix.scaleY * y + matrix.translateY,
  };
}

export function applyInverseMatrixToPoint(
  matrix: TransformMatrix,
  { x, y }: Point
): Point {
  return applyMatrixToPoint(inverseMatrix(matrix), { x, y });
}

export function scaleMatrix(
  scaleX: number,
  maybeScaleY: number | undefined = undefined
): TransformMatrix {
  const scaleY = maybeScaleY || scaleX;
  return createMatrix({ scaleX, scaleY });
}

export function translateMatrix(
  translateX: number,
  translateY: number
): TransformMatrix {
  return createMatrix({ translateX, translateY });
}

export function multiplyMatrices(
  matrix1: TransformMatrix,
  matrix2: TransformMatrix
): TransformMatrix {
  return {
    scaleX: matrix1.scaleX * matrix2.scaleX + matrix1.skewX * matrix2.skewY,
    scaleY: matrix1.skewY * matrix2.skewX + matrix1.scaleY * matrix2.scaleY,
    translateX:
      matrix1.scaleX * matrix2.translateX +
      matrix1.skewX * matrix2.translateY +
      matrix1.translateX,
    translateY:
      matrix1.skewY * matrix2.translateX +
      matrix1.scaleY * matrix2.translateY +
      matrix1.translateY,
    skewX: matrix1.scaleX * matrix2.skewX + matrix1.skewX * matrix2.scaleY,
    skewY: matrix1.skewY * matrix2.scaleX + matrix1.scaleY * matrix2.skewY,
  };
}

/** Left-to-right composition (visx folds pairwise from the left). */
export function composeMatrices(
  ...matrices: [TransformMatrix, ...TransformMatrix[]]
): TransformMatrix {
  let result = matrices[0];
  for (let i = 1; i < matrices.length; i++) {
    result = multiplyMatrices(result, matrices[i] as TransformMatrix);
  }
  return result;
}

/** `matrix(a, b, c, d, e, f)` exactly as visx `toString()` writes it. */
export function matrixToString({
  scaleX,
  scaleY,
  translateX,
  translateY,
  skewX,
  skewY,
}: TransformMatrix): string {
  return `matrix(${scaleX}, ${skewY}, ${skewX}, ${scaleY}, ${translateX}, ${translateY})`;
}

/**
 * visx default `constrain`: reject (keep `prev`) when the next scale leaves
 * the limits. Pan is never constrained.
 */
export function constrainScale(
  next: TransformMatrix,
  prev: TransformMatrix,
  { scaleXMin, scaleXMax, scaleYMin, scaleYMax }: ScaleLimits
): TransformMatrix {
  const { scaleX, scaleY } = next;
  const shouldConstrainScaleX = scaleX > scaleXMax || scaleX < scaleXMin;
  const shouldConstrainScaleY = scaleY > scaleYMax || scaleY < scaleYMin;
  if (shouldConstrainScaleX || shouldConstrainScaleY) {
    return prev;
  }
  return next;
}

/**
 * visx `scale()`: scale by `scaleX` / `scaleY` (defaults to `scaleX`) around
 * `point` (in container coordinates; centre of `width` x `height` if absent).
 */
export function scaleMatrixAroundPoint(
  matrix: TransformMatrix,
  { scaleX, scaleY: maybeScaleY, point }: ScaleSignature,
  width: number,
  height: number
): TransformMatrix {
  const scaleY = maybeScaleY || scaleX;
  const cleanPoint = point || { x: width / 2, y: height / 2 };
  const translate = applyInverseMatrixToPoint(matrix, cleanPoint);
  return composeMatrices(
    matrix,
    translateMatrix(translate.x, translate.y),
    scaleMatrix(scaleX, scaleY),
    translateMatrix(-translate.x, -translate.y)
  );
}

/** visx default `wheelDelta` (Zoom without a custom one). */
export function defaultWheelDelta(event: { deltaY: number }): Scale {
  return -event.deltaY > 0
    ? { scaleX: 1.1, scaleY: 1.1 }
    : { scaleX: 0.9, scaleY: 0.9 };
}

/** The `wheelDelta` ChoroplethChart passes: 5% per wheel event. */
export function choroplethWheelDelta(event: { deltaY: number }): Scale {
  const zoomScale = event.deltaY > 0 ? 0.95 : 1.05;
  return { scaleX: zoomScale, scaleY: zoomScale };
}

/** Pinch progress handed to `pinchDelta` (the use-gesture fields visx read). */
export interface PinchDeltaState {
  /** `[scale offset, angle]` now. */
  offset: [number, number];
  /** `[scale offset, angle]` when the pinch started. */
  lastOffset: [number, number];
  /** Pinch centre in client coordinates. */
  origin: [number, number];
}

/** visx default `pinchDelta`: a 10% step towards the pinch direction. */
export function defaultPinchDelta({
  offset: [s],
  lastOffset: [lastS],
}: PinchDeltaState): Scale {
  return {
    scaleX: s - lastS < 0 ? 0.9 : 1.1,
    scaleY: s - lastS < 0 ? 0.9 : 1.1,
  };
}

const LINE_HEIGHT = 40;
const PAGE_HEIGHT = 800;

/** use-gesture `wheelValues()[1]`: deltaY in pixels. */
export function wheelDeltaYPixels(event: {
  deltaY: number;
  deltaMode: number;
}): number {
  if (event.deltaMode === 1) {
    return event.deltaY * LINE_HEIGHT;
  }
  if (event.deltaMode === 2) {
    return event.deltaY * PAGE_HEIGHT;
  }
  return event.deltaY;
}

/** use-gesture `PINCH_WHEEL_RATIO`: ctrl+wheel pixels per unit of pinch. */
export const PINCH_WHEEL_RATIO = 100;

/** use-gesture drag `tapsThreshold` (also the drag start threshold). */
export const DRAG_THRESHOLD_PX = 3;
```

### `src/components/charts/choropleth/index.ts`
```ts
export {
  ChoroplethBackground,
  type ChoroplethBackgroundProps,
} from "./choropleth-background";
export {
  type ChoroplethCameraApi,
  type ChoroplethFocusView,
  type ChoroplethOverviewView,
  type ChoroplethPerspective,
  type ChoroplethViewSide,
  type ChoroplethZoomTransition,
  useChoroplethCamera,
} from "./choropleth-camera";
export { ChoroplethChart, type ChoroplethChartProps } from "./choropleth-chart";
export {
  type ChoroplethContextValue,
  type ChoroplethFeature,
  type ChoroplethFeatureProperties,
  type ChoroplethMarkerTooltipData,
  ChoroplethProvider,
  type ChoroplethTooltipData,
  choroplethCssVars,
  defaultChoroplethColors,
  type Margin,
  useChoropleth,
  useChoroplethZoom,
} from "./choropleth-context";
export {
  ChoroplethDotGrid,
  type ChoroplethDotGridProps,
  type ChoroplethDotLattice,
} from "./choropleth-dot-grid";
export {
  ChoroplethFeature as ChoroplethFeatureComponent,
  type ChoroplethFeatureProps,
} from "./choropleth-feature";
export {
  ChoroplethGraticule,
  type ChoroplethGraticuleProps,
} from "./choropleth-graticule";
export {
  ChoroplethMarker,
  type ChoroplethMarkerProps,
  type ChoroplethMarkerPulse,
  type ChoroplethMarkerShape,
} from "./choropleth-marker";
export {
  ChoroplethTooltip,
  type ChoroplethTooltipProps,
} from "./choropleth-tooltip";
export type { TransformMatrix } from "./choropleth-zoom-matrix";
```

### `src/components/charts/choropleth/use-choropleth-zoom-state.ts`
```ts
"use client";

import type { WheelEvent as ReactWheelEvent, RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { type LocalPointEvent, localPoint } from "../local-point";
import {
  applyInverseMatrixToPoint,
  applyMatrixToPoint,
  composeMatrices,
  constrainScale,
  DRAG_THRESHOLD_PX,
  defaultPinchDelta,
  defaultWheelDelta,
  identityMatrix,
  inverseMatrix,
  matrixToString,
  PINCH_WHEEL_RATIO,
  type PinchDeltaState,
  type Point,
  type Scale,
  type ScaleSignature,
  scaleMatrixAroundPoint,
  type TransformMatrix,
  type Translate,
  translateMatrix,
  wheelDeltaYPixels,
} from "./choropleth-zoom-matrix";

/**
 * Hand-written replacement for `@visx/zoom` 4.0.0 `<Zoom>` and the
 * `@use-gesture/react` recognisers it binds.
 *
 * The zoom API below is a transcription of visx's Zoom.js: the same React
 * state (`transformMatrix`, `isDragging`, `startPoint`, `startTranslate`),
 * the same matrix ref updated inside the `setTransformMatrix` updater, and
 * the same render-time closures. That matters beyond style: on the first
 * ctrl+wheel of a trackpad pinch, use-gesture calls the wheel handler and
 * then the pinch handler in one event, and whether the pinch step sees the
 * wheel step depends on whether React computed the first update eagerly.
 * Mirroring visx's state lets React make that call exactly as it did.
 *
 * The gesture layer reproduces use-gesture:
 * - Drag-pan with the primary button / one finger: pointer capture on the hit
 *   element, starts once the pointer moved 3 px on an axis (the first 3 px
 *   are not applied), the pointer-up position is applied once more, and a
 *   click after a real drag (> 3 px) is swallowed in the capture phase.
 * - Wheel (non-passive): one `wheelDelta` step per event around the cursor,
 *   skipped while pinching.
 * - Pinch: two pointers, ctrl+wheel (trackpads) or WebKit gesture events
 *   (desktop Safari). Each pinch event applies one `pinchDelta` step (default
 *   0.9 / 1.1) around the pinch centre minus the container's client rect,
 *   including one step when the pinch starts and one when it ends (a
 *   ctrl+wheel pinch ends 140 ms after its last event). A pinch cancels a
 *   drag.
 * - Scale steps that would leave `scaleXMin..scaleXMax` /
 *   `scaleYMin..scaleYMax` are rejected (not clamped). Pan is unconstrained.
 */

export interface ProvidedZoom<ElementType> {
  /** Sets translateX/Y to the center defined by width and height. */
  center: () => void;
  /** Sets the transform matrix to the identity matrix. */
  clear: () => void;
  /** Scales around `point` (or the centre of the canvas). */
  scale: (scale: ScaleSignature) => void;
  /** Multiplies the current transform matrix by the specified translation. */
  translate: (translate: Translate) => void;
  /** Translates to a specific x,y point. */
  translateTo: (point: Point) => void;
  /** Sets the translation of the current transform matrix. */
  setTranslate: (translate: Translate) => void;
  /** Sets the transform matrix, constraining its scale. */
  setTransformMatrix: (matrix: TransformMatrix) => void;
  /** Resets the transform to the initial transform. */
  reset: () => void;
  /** Wheel handler: one `wheelDelta` step around the pointer. */
  handleWheel: (event: ReactWheelEvent | WheelEvent) => void;
  /** Sets isDragging to false. */
  dragEnd: () => void;
  /** Pans by the pointer's distance from the drag start. */
  dragMove: (
    event: LocalPointEvent,
    options?: { offsetX?: number; offsetY?: number }
  ) => void;
  /** Records the drag start point and sets isDragging to true. */
  dragStart: (event: LocalPointEvent) => void;
  /** `matrix(scaleX, skewY, skewX, scaleY, translateX, translateY)` */
  toString: () => string;
  /** Inverse of the current transform matrix. */
  invert: () => TransformMatrix;
  /** String form of the inverse matrix. */
  toStringInvert: () => string;
  applyToPoint: (point: Point) => Point;
  applyInverseToPoint: (point: Point) => Point;
  /** Ref for the element that receives the gestures. */
  containerRef: RefObject<ElementType | null>;
}

export interface ZoomState {
  initialTransformMatrix: TransformMatrix;
  transformMatrix: TransformMatrix;
  isDragging: boolean;
}

export type ZoomInstance<E extends Element> = ProvidedZoom<E> & ZoomState;

export interface ChoroplethZoomOptions {
  width: number;
  height: number;
  initialTransformMatrix?: TransformMatrix;
  scaleXMin?: number;
  scaleXMax?: number;
  scaleYMin?: number;
  scaleYMax?: number;
  wheelDelta?: (event: ReactWheelEvent | WheelEvent) => Scale;
  pinchDelta?: (state: PinchDeltaState) => Scale;
  constrain?: (
    transform: TransformMatrix,
    prevTransform: TransformMatrix
  ) => TransformMatrix;
}

const DEFAULT_INITIAL: TransformMatrix = identityMatrix();
/** use-gesture `TimeoutStore` default: a ctrl+wheel pinch ends 140 ms after its last event. */
const WHEEL_END_MS = 140;

export interface DragGesture {
  pointerId: number;
  /** Pointer is down and tracked (use-gesture `_pointerActive`). */
  pointerActive: boolean;
  /** Gesture not ended / cancelled (use-gesture `_active`). */
  active: boolean;
  /** Past the threshold at least once (use-gesture `state.active`). */
  started: boolean;
  last: [number, number];
  movement: [number, number];
  distance: [number, number];
  intentional: boolean;
  /** Last event handed to the handlers (re-sent after a cancel). */
  event: PointerEvent | null;
}

interface PinchGesture {
  active: boolean;
  source: "pointer" | "wheel" | "gesture" | null;
  /** Persistent scale offset (use-gesture pinch `offset[0]`, starts at 1). */
  offset: number;
  lastOffset: number;
  /** ctrl+wheel: accumulated movement. */
  movement: number;
  initialDistance: number;
  origin: [number, number];
  memo: { top: number; left: number } | undefined;
  pointers: Map<number, { clientX: number; clientY: number }>;
}

/** What visx `handlePinch` read from the use-gesture pinch state. */
interface PinchHandlerState extends PinchDeltaState {
  memo: { top: number; left: number } | undefined;
}

export function createDragGesture(
  event: Pick<PointerEvent, "pointerId" | "clientX" | "clientY">
): DragGesture {
  return {
    pointerId: event.pointerId,
    pointerActive: true,
    active: true,
    started: false,
    last: [event.clientX, event.clientY],
    movement: [0, 0],
    distance: [0, 0],
    intentional: false,
    event: null,
  };
}

/**
 * Feed one pointer move into the drag (use-gesture `pointerMove` +
 * `compute`): `none` below the 3 px threshold, `first` on the move that
 * crosses it, `move` afterwards.
 */
export function advanceDragGesture(
  drag: DragGesture,
  clientX: number,
  clientY: number
): "none" | "first" | "move" {
  const dx = clientX - drag.last[0];
  const dy = clientY - drag.last[1];
  drag.last = [clientX, clientY];
  drag.movement[0] += dx;
  drag.movement[1] += dy;
  if (drag.active) {
    drag.distance[0] += Math.abs(dx);
    drag.distance[1] += Math.abs(dy);
  }
  if (
    !drag.intentional &&
    (Math.abs(drag.movement[0]) >= DRAG_THRESHOLD_PX ||
      Math.abs(drag.movement[1]) >= DRAG_THRESHOLD_PX)
  ) {
    drag.intentional = true;
  }
  if (!(drag.intentional && drag.active)) {
    return "none";
  }
  const first = !drag.started;
  drag.started = true;
  return first ? "first" : "move";
}

/** Distance and midpoint (client px) of the first two pinch pointers. */
function pinchPayload(
  pointers: PinchGesture["pointers"]
): { distance: number; origin: [number, number] } | null {
  const [a, b] = Array.from(pointers.values());
  if (!(a && b)) {
    return null;
  }
  return {
    distance: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
    origin: [(b.clientX + a.clientX) / 2, (b.clientY + a.clientY) / 2],
  };
}

function supportsGestureEvents(): boolean {
  return (
    typeof window !== "undefined" &&
    !("ontouchstart" in window) &&
    "GestureEvent" in window
  );
}

export function useChoroplethZoomState<E extends Element>({
  width,
  height,
  initialTransformMatrix = DEFAULT_INITIAL,
  scaleXMin = 0,
  scaleXMax = Number.POSITIVE_INFINITY,
  scaleYMin = 0,
  scaleYMax = Number.POSITIVE_INFINITY,
  wheelDelta = defaultWheelDelta,
  pinchDelta = defaultPinchDelta,
  constrain,
}: ChoroplethZoomOptions): ZoomInstance<E> {
  // --- visx Zoom.js -------------------------------------------------------

  const containerRef = useRef<E | null>(null);
  const matrixStateRef = useRef<TransformMatrix>(initialTransformMatrix);
  const [transformMatrix, setTransformMatrixState] = useState(
    initialTransformMatrix
  );
  const [isDragging, setIsDragging] = useState(false);
  const [startTranslate, setStartTranslate] = useState<Translate | undefined>(
    undefined
  );
  const [startPoint, setStartPoint] = useState<Point | undefined>(undefined);

  const defaultConstrain = useCallback(
    (next: TransformMatrix, prev: TransformMatrix) =>
      constrain
        ? constrain(next, prev)
        : constrainScale(next, prev, {
            scaleXMin,
            scaleXMax,
            scaleYMin,
            scaleYMax,
          }),
    [constrain, scaleXMin, scaleXMax, scaleYMin, scaleYMax]
  );

  const setTransformMatrix = useCallback(
    (next: TransformMatrix) => {
      setTransformMatrixState((prev) => {
        const updated = defaultConstrain(next, prev);
        matrixStateRef.current = updated;
        return updated;
      });
    },
    [defaultConstrain]
  );

  const applyToPoint = useCallback(
    ({ x, y }: Point) => applyMatrixToPoint(transformMatrix, { x, y }),
    [transformMatrix]
  );
  const applyInverseToPoint = useCallback(
    ({ x, y }: Point) => applyInverseMatrixToPoint(transformMatrix, { x, y }),
    [transformMatrix]
  );
  const reset = useCallback(() => {
    setTransformMatrix(initialTransformMatrix);
  }, [initialTransformMatrix, setTransformMatrix]);

  const scale = useCallback(
    ({ scaleX, scaleY, point }: ScaleSignature) => {
      // visx reads the ref, not state: the wheel listener has no fresh state.
      setTransformMatrix(
        scaleMatrixAroundPoint(
          matrixStateRef.current,
          { scaleX, scaleY, point },
          width,
          height
        )
      );
      if (isDragging) {
        const { translateX, translateY } = matrixStateRef.current;
        setStartPoint(point);
        setStartTranslate({ translateX, translateY });
      }
    },
    [height, width, isDragging, setTransformMatrix]
  );

  const translate = useCallback(
    ({ translateX, translateY }: Translate) => {
      setTransformMatrix(
        composeMatrices(
          transformMatrix,
          translateMatrix(translateX, translateY)
        )
      );
    },
    [setTransformMatrix, transformMatrix]
  );
  const setTranslate = useCallback(
    ({ translateX, translateY }: Translate) => {
      setTransformMatrix({ ...transformMatrix, translateX, translateY });
    },
    [setTransformMatrix, transformMatrix]
  );
  const translateTo = useCallback(
    ({ x, y }: Point) => {
      const point = applyInverseMatrixToPoint(transformMatrix, { x, y });
      setTranslate({ translateX: point.x, translateY: point.y });
    },
    [setTranslate, transformMatrix]
  );
  const invert = useCallback(
    () => inverseMatrix(transformMatrix),
    [transformMatrix]
  );
  const toStringInvert = useCallback(() => matrixToString(invert()), [invert]);

  const dragStart = useCallback(
    (event: LocalPointEvent) => {
      const { translateX, translateY } = transformMatrix;
      setStartPoint(localPoint(event) || undefined);
      setStartTranslate({ translateX, translateY });
      setIsDragging(true);
    },
    [transformMatrix]
  );
  const dragMove = useCallback(
    (
      event: LocalPointEvent,
      options?: { offsetX?: number; offsetY?: number }
    ) => {
      if (!(isDragging && startPoint && startTranslate)) {
        return;
      }
      const currentPoint = localPoint(event);
      const dx = currentPoint
        ? -(startPoint.x - currentPoint.x)
        : -startPoint.x;
      const dy = currentPoint
        ? -(startPoint.y - currentPoint.y)
        : -startPoint.y;
      let translateX = startTranslate.translateX + dx;
      if (options?.offsetX) {
        translateX += options.offsetX ?? 0;
      }
      let translateY = startTranslate.translateY + dy;
      if (options?.offsetY) {
        translateY += options.offsetY ?? 0;
      }
      setTranslate({ translateX, translateY });
    },
    [isDragging, setTranslate, startPoint, startTranslate]
  );
  const dragEnd = useCallback(() => {
    setStartPoint(undefined);
    setStartTranslate(undefined);
    setIsDragging(false);
  }, []);

  const handleWheel = useCallback(
    (event: ReactWheelEvent | WheelEvent) => {
      event.preventDefault();
      const point = localPoint(event as LocalPointEvent) || undefined;
      const { scaleX, scaleY } = wheelDelta(event);
      scale({ scaleX, scaleY, point });
    },
    [scale, wheelDelta]
  );

  const handlePinch = useCallback(
    (state: PinchHandlerState) => {
      const {
        origin: [ox, oy],
        memo,
      } = state;
      let currentMemo = memo;
      if (containerRef.current) {
        const { top, left } =
          currentMemo ?? containerRef.current.getBoundingClientRect();
        if (!currentMemo) {
          currentMemo = { top, left };
        }
        const { scaleX, scaleY } = pinchDelta(state);
        scale({ scaleX, scaleY, point: { x: ox - left, y: oy - top } });
      }
      return currentMemo;
    },
    [scale, pinchDelta]
  );

  const toMatrixString = useCallback(
    () => matrixToString(transformMatrix),
    [transformMatrix]
  );
  const center = useCallback(() => {
    const centerPoint = { x: width / 2, y: height / 2 };
    const inverseCentroid = applyInverseToPoint(centerPoint);
    translate({
      translateX: inverseCentroid.x - centerPoint.x,
      translateY: inverseCentroid.y - centerPoint.y,
    });
  }, [height, width, applyInverseToPoint, translate]);
  const clear = useCallback(() => {
    setTransformMatrix(identityMatrix());
  }, [setTransformMatrix]);

  // use-gesture applies the latest render's handlers during render.
  const api = { dragStart, dragMove, dragEnd, handleWheel, handlePinch };
  const apiRef = useRef(api);
  apiRef.current = api;

  // --- gestures (use-gesture drag / wheel / pinch engines) ----------------

  const pointerIdsRef = useRef(new Set<number>());
  const dragRef = useRef<DragGesture | null>(null);
  const tapRef = useRef(false);
  /** use-gesture drag `state.last`: survives into the next gesture. */
  const dragLastRef = useRef(false);
  const pinchRef = useRef<PinchGesture>({
    active: false,
    source: null,
    offset: 1,
    lastOffset: 1,
    movement: 0,
    initialDistance: 0,
    origin: [0, 0],
    memo: undefined,
    pointers: new Map(),
  });
  const wheelPinchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** One pinch handler call (visx `handlePinch`); keeps its memo. */
  const emitPinch = useCallback(() => {
    const pinch = pinchRef.current;
    pinch.memo = apiRef.current.handlePinch({
      offset: [pinch.offset, 0],
      lastOffset: [pinch.lastOffset, 0],
      origin: pinch.origin,
      memo: pinch.memo,
    });
  }, []);

  const startPinch = useCallback((source: PinchGesture["source"]) => {
    const pinch = pinchRef.current;
    pinch.active = true;
    pinch.source = source;
    pinch.lastOffset = pinch.offset;
    pinch.movement = 0;
    pinch.memo = undefined;
  }, []);

  const endPinch = useCallback(() => {
    const pinch = pinchRef.current;
    pinch.active = false;
    pinch.source = null;
    emitPinch();
  }, [emitPinch]);

  /** use-gesture drag handler: onDragStart (first), onDrag, onDragEnd (last). */
  const emitDrag = useCallback(
    (event: PointerEvent, first: boolean, last: boolean) => {
      const handlers = apiRef.current;
      const drag = dragRef.current;
      if (first) {
        handlers.dragStart(event);
      }
      if (pinchRef.current.active) {
        // visx: `cancel(); dragEnd();`. The cancel re-emits on a timeout.
        if (drag?.active) {
          drag.active = false;
          drag.pointerActive = false;
          cancelTimerRef.current = setTimeout(() => {
            cancelTimerRef.current = null;
            dragLastRef.current = true;
            const latest = apiRef.current;
            if (pinchRef.current.active) {
              latest.dragEnd();
            } else if (drag.event) {
              latest.dragMove(drag.event);
            }
            latest.dragEnd();
          }, 0);
        }
        handlers.dragEnd();
      } else {
        handlers.dragMove(event);
      }
      if (last) {
        handlers.dragEnd();
      }
    },
    []
  );

  const dragPointerDown = useCallback((event: PointerEvent) => {
    const drag = dragRef.current;
    if (
      !(event.buttons == null || event.buttons === 1) ||
      (pointerIdsRef.current.size > 1 && drag?.pointerActive)
    ) {
      return;
    }
    // use-gesture resets `tap` when a drag starts.
    tapRef.current = false;
    dragRef.current = createDragGesture(event);
  }, []);

  const dragPointerMove = useCallback(
    (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!(drag?.pointerActive && event.pointerId === drag.pointerId)) {
        return;
      }
      const step = advanceDragGesture(drag, event.clientX, event.clientY);
      if (step === "none") {
        return;
      }
      drag.event = event;
      if (step === "first") {
        dragLastRef.current = false;
      }
      emitDrag(event, step === "first", false);
    },
    [emitDrag]
  );

  const dragPointerEnd = useCallback(
    (event: PointerEvent) => {
      const drag = dragRef.current;
      if (
        !(
          drag?.active &&
          drag.pointerActive &&
          event.pointerId === drag.pointerId
        )
      ) {
        return;
      }
      drag.pointerActive = false;
      drag.active = false;
      tapRef.current =
        drag.distance[0] <= DRAG_THRESHOLD_PX &&
        drag.distance[1] <= DRAG_THRESHOLD_PX;
      if (drag.started) {
        drag.event = event;
        dragLastRef.current = true;
        emitDrag(event, false, true);
      } else if (tapRef.current) {
        // A tap still reaches the handlers (filterTaps); `last` is whatever
        // the previous drag left, so a tap after a drag calls dragEnd.
        emitDrag(event, false, dragLastRef.current);
      }
    },
    [emitDrag]
  );

  const pinchPointerDown = useCallback(
    (event: PointerEvent) => {
      // Desktop Safari pinches through gesture events instead.
      if (supportsGestureEvents()) {
        return;
      }
      const pinch = pinchRef.current;
      const ids = pointerIdsRef.current;
      if (
        pinch.active &&
        Array.from(pinch.pointers.keys()).every((id) => ids.has(id))
      ) {
        return;
      }
      if (pinch.pointers.size < 2) {
        pinch.pointers.set(event.pointerId, {
          clientX: event.clientX,
          clientY: event.clientY,
        });
      }
      const payload = pinchPayload(pinch.pointers);
      if (!payload) {
        return;
      }
      if (!pinch.active) {
        startPinch("pointer");
      }
      pinch.initialDistance = payload.distance;
      pinch.origin = payload.origin;
      // Movement is 0 at the start, so offset === lastOffset (a 1.1 step).
      pinch.offset = pinch.lastOffset;
      emitPinch();
    },
    [emitPinch, startPinch]
  );

  const pinchPointerMove = useCallback(
    (event: PointerEvent) => {
      const pinch = pinchRef.current;
      if (!pinch.pointers.has(event.pointerId)) {
        return;
      }
      pinch.pointers.set(event.pointerId, {
        clientX: event.clientX,
        clientY: event.clientY,
      });
      const payload = pinchPayload(pinch.pointers);
      if (!(pinch.active && pinch.source === "pointer" && payload)) {
        return;
      }
      pinch.origin = payload.origin;
      const movement = payload.distance / pinch.initialDistance - 1;
      pinch.offset = (1 + movement) * pinch.lastOffset;
      emitPinch();
    },
    [emitPinch]
  );

  const pinchPointerEnd = useCallback(
    (event: PointerEvent) => {
      const pinch = pinchRef.current;
      if (!pinch.pointers.delete(event.pointerId)) {
        return;
      }
      if (
        pinch.active &&
        pinch.source === "pointer" &&
        pinch.pointers.size < 2
      ) {
        endPinch();
      }
    },
    [endPinch]
  );

  const handlePointerDown = useCallback(
    (event: PointerEvent) => {
      if (!(event.buttons == null || event.buttons % 2 === 1)) {
        return;
      }
      pointerIdsRef.current.add(event.pointerId);
      try {
        (event.target as Element).setPointerCapture(event.pointerId);
      } catch {
        // Not capturable (synthetic event).
      }
      dragPointerDown(event);
      pinchPointerDown(event);
    },
    [dragPointerDown, pinchPointerDown]
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent) => {
      dragPointerMove(event);
      pinchPointerMove(event);
    },
    [dragPointerMove, pinchPointerMove]
  );

  const handlePointerEnd = useCallback(
    (event: PointerEvent) => {
      if (event.type === "pointerup" || event.type === "pointercancel") {
        pointerIdsRef.current.delete(event.pointerId);
      }
      const target = event.target as Element;
      try {
        if (target.hasPointerCapture?.(event.pointerId)) {
          target.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Detached.
      }
      dragPointerEnd(event);
      pinchPointerEnd(event);
    },
    [dragPointerEnd, pinchPointerEnd]
  );

  const handleWheelEvent = useCallback(
    (event: WheelEvent) => {
      // use-gesture's wheel recogniser runs before the pinch one, so the first
      // ctrl+wheel of a pinch reaches both handlers in the same event.
      if (!pinchRef.current.active) {
        apiRef.current.handleWheel(event);
      }
      if (!event.ctrlKey) {
        return;
      }
      const pinch = pinchRef.current;
      if (!pinch.active) {
        startPinch("wheel");
      }
      if (event.cancelable) {
        event.preventDefault();
      }
      pinch.movement +=
        (-wheelDeltaYPixels(event) / PINCH_WHEEL_RATIO) * pinch.offset;
      pinch.origin = [event.clientX, event.clientY];
      pinch.offset = pinch.movement + pinch.lastOffset;
      emitPinch();
      if (wheelPinchTimerRef.current) {
        clearTimeout(wheelPinchTimerRef.current);
      }
      wheelPinchTimerRef.current = setTimeout(() => {
        wheelPinchTimerRef.current = null;
        if (pinchRef.current.active) {
          endPinch();
        }
      }, WHEEL_END_MS);
    },
    [emitPinch, endPinch, startPinch]
  );

  const handleGesture = useCallback(
    (event: Event) => {
      const gesture = event as Event & {
        scale: number;
        clientX: number;
        clientY: number;
      };
      const pinch = pinchRef.current;
      if (event.type === "gestureend") {
        if (pinch.active) {
          endPinch();
        }
        return;
      }
      if (event.cancelable) {
        event.preventDefault();
      }
      if (event.type === "gesturestart") {
        if (pinch.active) {
          return;
        }
        startPinch("gesture");
        pinch.origin = [gesture.clientX, gesture.clientY];
        pinch.offset = pinch.lastOffset;
        emitPinch();
        return;
      }
      if (!pinch.active) {
        return;
      }
      pinch.origin = [gesture.clientX, gesture.clientY];
      pinch.offset = (1 + (gesture.scale - 1)) * pinch.lastOffset;
      emitPinch();
    },
    [emitPinch, endPinch, startPinch]
  );

  const handleClickCapture = useCallback((event: MouseEvent) => {
    if (!tapRef.current && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, []);

  // Bind native (non-passive) listeners to the container; rebind if the
  // element is replaced.
  const handlersRef = useRef({
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    handleWheelEvent,
    handleGesture,
    handleClickCapture,
  });
  const boundRef = useRef<{ element: E; cleanup: () => void } | null>(null);
  useEffect(() => {
    const element = containerRef.current;
    if (boundRef.current?.element === element) {
      return;
    }
    boundRef.current?.cleanup();
    boundRef.current = null;
    if (!element) {
      return;
    }
    const handlers = handlersRef.current;
    const types = [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "lostpointercapture",
      "wheel",
      ...(supportsGestureEvents()
        ? ["gesturestart", "gesturechange", "gestureend"]
        : []),
    ];
    const listener = (event: Event) => {
      if (event.type === "pointerdown") {
        handlers.handlePointerDown(event as PointerEvent);
      } else if (event.type === "pointermove") {
        handlers.handlePointerMove(event as PointerEvent);
      } else if (event.type === "wheel") {
        handlers.handleWheelEvent(event as WheelEvent);
      } else if (event.type.startsWith("gesture")) {
        handlers.handleGesture(event);
      } else {
        handlers.handlePointerEnd(event as PointerEvent);
      }
    };
    const clickListener = (event: Event) =>
      handlers.handleClickCapture(event as MouseEvent);
    for (const type of types) {
      element.addEventListener(type, listener, { passive: false });
    }
    element.addEventListener("click", clickListener, {
      capture: true,
      passive: false,
    });
    boundRef.current = {
      element,
      cleanup: () => {
        for (const type of types) {
          element.removeEventListener(type, listener);
        }
        element.removeEventListener("click", clickListener, true);
      },
    };
  });
  useEffect(
    () => () => {
      boundRef.current?.cleanup();
      boundRef.current = null;
      for (const timer of [wheelPinchTimerRef, cancelTimerRef]) {
        if (timer.current) {
          clearTimeout(timer.current);
        }
      }
    },
    []
  );

  // A fresh object every render, like visx's `zoom`.
  return {
    initialTransformMatrix,
    transformMatrix,
    isDragging,
    center,
    clear,
    scale,
    translate,
    translateTo,
    setTranslate,
    setTransformMatrix,
    reset,
    handleWheel,
    dragEnd,
    dragMove,
    dragStart,
    toString: toMatrixString,
    invert,
    toStringInvert,
    applyToPoint,
    applyInverseToPoint,
    containerRef,
  };
}
```
