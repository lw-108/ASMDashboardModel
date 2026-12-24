import { useEffect, useMemo, useState } from "react"
import {
  ArrowLeft,
  Pause,
  Play,
  RotateCcw,
  Search,
} from "lucide-react"
import { DataTable } from "@/components/DataTable"
import { SelectDropdown } from "@/components/ui/select-dropdown"
import {
  ASM_JOBS,
  buildJobWorkflowRun,
  type AsmJobRecord,
  type JobWorkflowStep,
  type WorkflowStepStatus,
} from "@/data/asmData"

const SVG_W = 1000
const SVG_H = 540
const COL_STEP = SVG_W / 5 // 200
const ROW_STEP = SVG_H / 5 // 108

function getStepGridPos(index: number): { row: number; col: number } {
  const row = Math.floor(index / 5)
  const rawCol = index % 5
  const col = row % 2 === 0 ? rawCol : 4 - rawCol
  return { row, col }
}

function getStepCenter(index: number): { x: number; y: number } {
  const { row, col } = getStepGridPos(index)
  return {
    x: (col + 0.5) * COL_STEP,
    y: (row + 0.5) * ROW_STEP,
  }
}

function StatusPill({ status }: { status: WorkflowStepStatus | AsmJobRecord["status"] }) {
  const cls =
    status === "Succeeded" || status === "Completed"
      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
      : status === "Failed"
        ? "border-red-500/45 bg-red-500/15 text-red-600 dark:text-red-400"
        : status === "Partly succeeded" || status === "Retrying"
          ? "border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-400"
          : status === "Running"
            ? "border-blue-500/40 bg-blue-500/15 text-blue-600 dark:text-blue-400"
            : "border-border bg-muted/60 text-muted-foreground"

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}
    >
      {status}
    </span>
  )
}

function WorkflowStepCard({
  step,
  selected,
  onTrace,
  dimmed,
  onSelect,
  onHover,
  onLeave,
}: {
  step: JobWorkflowStep
  selected: boolean
  onTrace: boolean
  dimmed: boolean
  onSelect: () => void
  onHover: () => void
  onLeave: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      className={`group relative z-10 flex h-full w-full flex-col justify-between rounded-[8px] border bg-card p-3 text-left transition-all duration-200 focus:outline-none ${
        selected
          ? "scale-[1.02] border-primary ring-2 ring-primary/45 shadow-lg shadow-primary/15"
          : onTrace
            ? "border-primary/60 bg-card hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
            : "border-border hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
      } ${dimmed ? "opacity-40" : "opacity-100"}`}
    >
      {/* Active glow pulse for selected step */}
      {selected && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[8px] bg-primary/[0.06]"
        />
      )}

      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <span className="line-clamp-1 text-[12px] leading-snug font-semibold text-foreground">
            {step.title}
          </span>
          <span
            className={`shrink-0 rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums transition-colors ${
              selected
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border bg-muted/70 text-muted-foreground"
            }`}
          >
            {step.order}
          </span>
        </div>
        <div className="mt-1 truncate font-mono text-[10.5px] text-muted-foreground">
          {step.tools}
        </div>
      </div>

      <div className="relative mt-2.5 flex items-center justify-between gap-2">
        <StatusPill status={step.status} />
        <span className="text-[10.5px] tabular-nums text-muted-foreground">
          {step.jobCount} job(s)
        </span>
      </div>
    </button>
  )
}

export function JobRegistryView({
  initialJob = null,
  backLabel = "Job Registry",
  onBack,
}: {
  initialJob?: AsmJobRecord | null
  backLabel?: string
  onBack?: () => void
} = {}) {
  const [selectedJob, setSelectedJob] = useState<AsmJobRecord | null>(initialJob)
  const [selectedStepId, setSelectedStepId] = useState<string>("all")
  const [hoveredStepIdx, setHoveredStepIdx] = useState<number | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [search, setSearch] = useState("")
  const [isPlaying, setIsPlaying] = useState(false)

  const workflowRun = useMemo(
    () => (selectedJob ? buildJobWorkflowRun(selectedJob) : null),
    [selectedJob]
  )

  const steps = useMemo(() => workflowRun?.steps ?? [], [workflowRun])

  // Auto-step playback through the 24-step pipeline
  useEffect(() => {
    if (!isPlaying || !workflowRun || steps.length === 0) return
    const timer = window.setInterval(() => {
      setSelectedStepId((prev) => {
        const curIdx = steps.findIndex((s) => s.id === prev)
        if (curIdx === -1) return steps[0].id
        if (curIdx >= steps.length - 1) {
          setIsPlaying(false)
          return steps[steps.length - 1].id
        }
        return steps[curIdx + 1].id
      })
    }, 850)
    return () => window.clearInterval(timer)
  }, [isPlaying, workflowRun, steps])

  const selectedStepIdx = useMemo(() => {
    if (selectedStepId === "all") return -1
    return steps.findIndex((s) => s.id === selectedStepId)
  }, [steps, selectedStepId])

  const activeTraceIdx = hoveredStepIdx !== null ? hoveredStepIdx : selectedStepIdx

  const statusCounts = useMemo(() => {
    const counts = {
      Succeeded: 0,
      "Partly succeeded": 0,
      Failed: 0,
      Skipped: 0,
    }
    for (const s of steps) {
      if (s.status in counts) {
        counts[s.status as keyof typeof counts] += 1
      }
    }
    return counts
  }, [steps])

  const filteredLogs = useMemo(() => {
    if (!workflowRun) return []
    const q = search.trim().toLowerCase()
    return workflowRun.logs.filter((log) => {
      if (selectedStepId !== "all" && log.stepId !== selectedStepId) return false
      if (statusFilter !== "all" && log.status !== statusFilter) return false
      if (!q) return true
      return (
        log.target.toLowerCase().includes(q) ||
        log.stepTitle.toLowerCase().includes(q) ||
        log.tool.toLowerCase().includes(q) ||
        (log.statusNote ?? "").toLowerCase().includes(q)
      )
    })
  }, [workflowRun, selectedStepId, statusFilter, search])

  // Build individual animated SVG connector segments between step i -> step i+1
  const connectorSegments = useMemo(() => {
    const segs: Array<{ id: string; fromIdx: number; toIdx: number; d: string; status: WorkflowStepStatus }> = []
    for (let i = 0; i < steps.length - 1; i++) {
      const p1 = getStepCenter(i)
      const p2 = getStepCenter(i + 1)
      segs.push({
        id: `seg-${i}-${i + 1}`,
        fromIdx: i,
        toIdx: i + 1,
        d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`,
        status: steps[i].status,
      })
    }
    return segs
  }, [steps])

  // Continuous path string for the subtle glowing packet animation
  const fullPathD = useMemo(() => {
    if (steps.length === 0) return ""
    const pts = steps.map((_, idx) => getStepCenter(idx))
    return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")
  }, [steps])

  if (selectedJob && workflowRun) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto pr-1 pb-4">
        {/* Top Back Link + Run Header */}
        <div className="flex shrink-0 flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false)
              setSelectedJob(null)
              setSelectedStepId("all")
              setHoveredStepIdx(null)
              setStatusFilter("all")
              setSearch("")
              onBack?.()
            }}
            className="inline-flex w-fit items-center gap-1.5 text-[12px] font-medium text-primary transition-opacity hover:opacity-80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-foreground">
              {workflowRun.title}
            </h1>
            <StatusPill status={workflowRun.status} />
          </div>

          <div className="text-[12px] text-muted-foreground">
            Started {workflowRun.startedAt} by {workflowRun.startedBy}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
            <span>Targets:</span>
            <span className="rounded-[4px] border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11.5px] text-foreground">
              {workflowRun.rootTarget}
            </span>
          </div>
        </div>

        {/* Interactive Animated Workflow Map Card */}
        <section className="shrink-0 rounded-[8px] border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[13px] font-semibold text-foreground">Workflow</h2>

              {/* Live Playback Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && selectedStepIdx >= steps.length - 1) {
                      setSelectedStepId(steps[0]?.id ?? "all")
                    }
                    setIsPlaying((v) => !v)
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isPlaying
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted/50 text-foreground hover:border-primary/60 hover:bg-accent"
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3 w-3" />
                      Pause replay
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      Replay flow
                    </>
                  )}
                </button>

                {(selectedStepId !== "all" || statusFilter !== "all" || isPlaying) && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false)
                      setSelectedStepId("all")
                      setStatusFilter("all")
                    }}
                    className="inline-flex items-center gap-1 rounded-[5px] border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Status Summary Chips */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {(
                [
                  { label: "Succeeded", count: statusCounts.Succeeded },
                  { label: "Partly succeeded", count: statusCounts["Partly succeeded"] },
                  { label: "Failed", count: statusCounts.Failed },
                  { label: "Skipped", count: statusCounts.Skipped },
                ] as const
              ).map((chip) => {
                const active = statusFilter === chip.label
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) => (prev === chip.label ? "all" : chip.label))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 transition-colors ${
                      active
                        ? "border-primary bg-primary/12 text-foreground"
                        : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="tabular-nums font-medium">{chip.count}</span>
                    <span>{chip.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Animated Serpentine Flow Stage */}
          <div className="overflow-x-auto pb-1">
            <div
              className="relative min-w-[920px] rounded-[6px] p-1"
              style={{
                backgroundImage:
                  "radial-gradient(color-mix(in srgb, var(--border) 65%, transparent) 1px, transparent 1px)",
                backgroundSize: "16px 16px",
              }}
            >
              {/* Animated SVG Flow Connections Behind Cards */}
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {/* Base track glow */}
                {connectorSegments.map((seg) => {
                  const isOnTrace =
                    activeTraceIdx >= 0 && seg.toIdx <= activeTraceIdx
                  const isDimmed =
                    activeTraceIdx >= 0 && seg.toIdx > activeTraceIdx
                  const strokeColor =
                    isOnTrace
                      ? "var(--primary)"
                      : seg.status === "Failed"
                        ? "#ef4444"
                        : seg.status === "Partly succeeded"
                          ? "#f59e0b"
                          : seg.status === "Succeeded"
                            ? "#10b981"
                            : "var(--border)"
                  return (
                    <g key={seg.id}>
                      {/* Subtle solid underlay */}
                      <path
                        d={seg.d}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isOnTrace ? 3 : 1.5}
                        vectorEffect="non-scaling-stroke"
                        opacity={isDimmed ? 0.14 : isOnTrace ? 0.35 : 0.22}
                      />
                      {/* Animated flowing dashes */}
                      <path
                        d={seg.d}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isOnTrace ? 2.4 : 1.6}
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        opacity={isDimmed ? 0.16 : isOnTrace ? 1 : 0.72}
                        className={
                          isOnTrace
                            ? "animate-vector-flow-fast"
                            : "animate-vector-flow"
                        }
                      />
                    </g>
                  )
                })}

                {/* Continuous traveling pulse highlight */}
                {fullPathD && (
                  <path
                    d={fullPathD}
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="18 220"
                    opacity={isPlaying ? 0.95 : 0.35}
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from="238"
                      to="0"
                      dur={isPlaying ? "3.2s" : "7s"}
                      repeatCount="indefinite"
                    />
                  </path>
                )}
              </svg>

              {/* 5x5 Grid Aligned Directly with SVG Centers */}
              <div className="relative z-10 grid grid-cols-5 grid-rows-5 gap-x-5 gap-y-4 p-2">
                {Array.from({ length: 25 }).map((_, gridIdx) => {
                  const row = Math.floor(gridIdx / 5)
                  const col = gridIdx % 5
                  const stepIdx = steps.findIndex((_, i) => {
                    const pos = getStepGridPos(i)
                    return pos.row === row && pos.col === col
                  })
                  const step = stepIdx >= 0 ? steps[stepIdx] : null
                  if (!step) {
                    return <div key={`empty-${gridIdx}`} className="min-h-[84px]" />
                  }

                  const isSelected = selectedStepId === step.id
                  const isOnTrace =
                    activeTraceIdx >= 0 && stepIdx <= activeTraceIdx
                  const statusMismatch =
                    statusFilter !== "all" && step.status !== statusFilter
                  const traceDimmed =
                    (activeTraceIdx >= 0 && stepIdx > activeTraceIdx) ||
                    statusMismatch

                  return (
                    <div key={step.id} className="min-h-[84px]">
                      <WorkflowStepCard
                        step={step}
                        selected={isSelected}
                        onTrace={isOnTrace}
                        dimmed={traceDimmed && !isSelected}
                        onHover={() => setHoveredStepIdx(stepIdx)}
                        onLeave={() =>
                          setHoveredStepIdx((prev) => (prev === stepIdx ? null : prev))
                        }
                        onSelect={() => {
                          setIsPlaying(false)
                          setSelectedStepId((prev) =>
                            prev === step.id ? "all" : step.id
                          )
                        }}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Step & Status Filter Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-[220px]">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Run name or target..."
                className="w-full rounded-[6px] border border-border bg-card py-1.5 pr-3 pl-8 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <SelectDropdown
              value={selectedStepId}
              onValueChange={setSelectedStepId}
              ariaLabel="Filter by workflow step"
              contentClassName="min-w-[200px]"
              options={[
                { value: "all", label: "All steps" },
                ...workflowRun.steps.map((s) => ({ value: s.id, label: s.title })),
              ]}
            />

            <SelectDropdown
              value={statusFilter}
              onValueChange={setStatusFilter}
              ariaLabel="Filter by status"
              options={[
                { value: "all", label: "All statuses" },
                { value: "Succeeded", label: "Succeeded" },
                { value: "Partly succeeded", label: "Partly succeeded" },
                { value: "Skipped", label: "Skipped" },
                { value: "Failed", label: "Failed" },
                { value: "Running", label: "Running" },
              ]}
            />
          </div>

          <span className="text-[12px] tabular-nums text-muted-foreground">
            {filteredLogs.length} {filteredLogs.length === 1 ? "job" : "jobs"}
          </span>
        </div>

        {/* Step Job Log Table */}
        <DataTable
          data={filteredLogs}
          getRowKey={(log) => log.id}
          defaultPerPage={25}
          perPageOptions={[10, 25, 50]}
          fillContainer={false}
          scrollHeightClass="h-[460px] max-h-[68vh]"
          emptyMessage="No job logs match the selected step or filters."
          columns={[
            {
              key: "target",
              header: "Target",
              cellClassName: "max-w-[340px]",
              render: (log) => (
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-medium text-foreground">
                    {log.target}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {log.targetCountLabel}
                  </div>
                </div>
              ),
            },
            {
              key: "step",
              header: "Step",
              cellClassName: "text-[12.5px] font-medium text-foreground whitespace-nowrap",
              render: (log) => log.stepTitle,
            },
            {
              key: "tool",
              header: "Tool",
              render: (log) => (
                <span className="inline-flex rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-[11px] text-foreground whitespace-nowrap">
                  {log.tool}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (log) => (
                <div className="flex flex-col items-start gap-1">
                  <StatusPill status={log.status} />
                  {log.statusNote && (
                    <span className="text-[11px] leading-tight text-muted-foreground">
                      {log.statusNote}
                    </span>
                  )}
                </div>
              ),
            },
            {
              key: "started",
              header: "Started",
              cellClassName: "text-[12px] tabular-nums text-foreground whitespace-nowrap",
              render: (log) => log.started,
            },
            {
              key: "duration",
              header: "Duration",
              cellClassName: "text-[12.5px] tabular-nums text-foreground whitespace-nowrap",
              render: (log) => log.duration,
            },
          ]}
        />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-foreground">
            Job Registry
          </h1>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Execution history across pipeline steps, tooling, and scan runs — click any row to open its workflow map
          </p>
        </div>
        <span className="rounded-[4px] border border-border bg-card px-3 py-1 text-[11.5px] font-medium text-foreground">
          {ASM_JOBS.length} Jobs
        </span>
      </div>

      <DataTable
        data={ASM_JOBS}
        getRowKey={(j) => j.jobId}
        onRowClick={(j) => {
          setSelectedJob(j)
          setSelectedStepId("all")
          setStatusFilter("all")
          setSearch("")
        }}
        columns={[
          {
            key: "target",
            header: "Target",
            cellClassName: "font-mono text-[12px] text-primary",
            render: (j) => j.target,
          },
          {
            key: "step",
            header: "Step",
            cellClassName: "text-[12.5px] font-medium text-foreground",
            render: (j) => j.step,
          },
          {
            key: "tool",
            header: "Tool",
            render: (j) => (
              <span className="inline-flex rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-[11px] text-foreground">
                {j.tool}
              </span>
            ),
          },
          {
            key: "run",
            header: "Run",
            cellClassName: "font-mono text-[12px] text-muted-foreground",
            render: (j) => j.run,
          },
          {
            key: "status",
            header: "Status",
            render: (j) => <StatusPill status={j.status} />,
          },
          {
            key: "started",
            header: "Started",
            cellClassName: "text-[12px] tabular-nums text-muted-foreground",
            render: (j) => j.started,
          },
          {
            key: "duration",
            header: "Duration",
            cellClassName: "text-[12.5px] tabular-nums text-foreground",
            render: (j) => j.duration,
          },
        ]}
      />
    </div>
  )
}
