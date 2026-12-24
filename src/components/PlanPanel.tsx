import { useState } from "react"
import {
  Check,
  CheckCircle2,
  FileText,
  HelpCircle,
  LayoutGrid,
  ShieldCheck,
  ClipboardList,
  ScrollText,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

type PlanStepId = "services" | "questionnaires" | "sow" | "roe"
type StartMode = "analyze" | "manual"

interface PlanStep {
  id: PlanStepId
  number: number
  title: string
  subtitle: string
  completed: boolean
}

const PLAN_STEPS: PlanStep[] = [
  {
    id: "services",
    number: 1,
    title: "Services & Scope",
    subtitle: "Upload docs or pick services",
    completed: false,
  },
  {
    id: "questionnaires",
    number: 2,
    title: "Questionnaires",
    subtitle: "Answer scope questions",
    completed: true,
  },
  {
    id: "sow",
    number: 3,
    title: "SOW Generation",
    subtitle: "Generate statement of work",
    completed: true,
  },
  {
    id: "roe",
    number: 4,
    title: "ROE Generation",
    subtitle: "Define rules of engagement",
    completed: true,
  },
]

const NEXT_STEPS = [
  {
    number: 1,
    title: "Pick services",
    description:
      "Choose what this project needs from the Knowledge Base catalog.",
  },
  {
    number: 2,
    title: "Answer questions",
    description:
      "Each selected service brings its questionnaire, where one is published.",
  },
  {
    number: 3,
    title: "Review documents",
    description:
      "Your Statement of Work and then Rules of Engagement are prepared for you to check.",
  },
]

const SCOPE_QUESTIONS = [
  {
    id: "q1",
    category: "Asset Inventory",
    question: "Which root domains and cloud ranges are authorized for discovery?",
    answer:
      "acme-fin.com, paybridge-eu.io, and AWS eu-west-1 / us-east-1 public egress IP ranges assigned to production accounts.",
    status: "Answered",
  },
  {
    id: "q2",
    category: "Exclusions",
    question: "Are there any production hosts or third-party endpoints excluded from active checks?",
    answer:
      "Exclude payment settlement gateways (pay-core.acme-fin.com) and legacy mainframe relays during peak business hours.",
    status: "Answered",
  },
  {
    id: "q3",
    category: "Scan Cadence",
    question: "What discovery frequency and active verification window should be enforced?",
    answer:
      "Continuous passive DNS & certificate monitoring with active probing restricted to 01:00–05:00 UTC daily.",
    status: "Answered",
  },
  {
    id: "q4",
    category: "Authentication",
    question: "Should authenticated portal checks or API schema probes be included?",
    answer:
      "Unauthenticated external posture checks only for Phase 1; OpenAPI schema validation enabled on staging endpoints.",
    status: "Answered",
  },
  {
    id: "q5",
    category: "Compliance",
    question: "Which compliance frameworks require automated evidence mapping?",
    answer: "SOC 2 Type II, ISO 27001:2022 Annex A, and PCI-DSS 4.0 external perimeter controls.",
    status: "Answered",
  },
]

const SOW_SECTIONS = [
  {
    title: "Engagement Summary",
    value: "ACME External Attack Surface Management (ASM) — Q4 2026",
  },
  {
    title: "Primary Service Selected",
    value: "Continuous External Attack Surface Discovery & Exposure Monitoring",
  },
  {
    title: "Deliverables",
    value:
      "Asset inventory ledger, prioritized CVE/exposure register, TLS certificate hygiene report, and executive posture scorecard.",
  },
  {
    title: "Timeline & Milestones",
    value: "Kickoff (Week 1) · Baseline Discovery (Week 2) · Remediation Review (Week 3) · Final Sign-Off (Week 4)",
  },
]

const ROE_RULES = [
  {
    label: "Authorized Testing Window",
    detail: "Passive recon 24/7; active HTTP/TLS verification strictly between 01:00 and 05:00 UTC.",
  },
  {
    label: "Rate Limiting & Safety",
    detail: "Maximum 15 requests/second per target host. No denial-of-service, fuzzing, or destructive payloads.",
  },
  {
    label: "Data Handling",
    detail: "Zero storage of production PII; screenshots and banners redacted automatically when secrets are matched.",
  },
  {
    label: "Emergency Escalation",
    detail: "Primary: Alex Mercer (SecOps Lead) · Secondary: SOC On-Call Bridge (24/7 PagerDuty).",
  },
]

export function PlanPanel() {
  const [activeStep, setActiveStep] = useState<PlanStepId>("services")
  const [startMode, setStartMode] = useState<StartMode>("manual")

  const docsCount = startMode === "analyze" ? 0 : 0
  const servicesCount = 1

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[8px] border border-border bg-card text-foreground md:flex-row">
      {/* Secondary Left Project Plan Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-border bg-muted/35 p-4 md:w-[258px] md:border-b-0 md:border-r">
        <div className="flex items-center gap-2.5 px-1 pb-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-primary text-primary-foreground shadow-xs">
            <LayoutGrid className="h-4 w-4" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">
            Project Plan
          </span>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Project plan steps">
          {PLAN_STEPS.map((step) => {
            const isActive = activeStep === step.id
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors",
                  isActive
                    ? "border border-border bg-card shadow-xs"
                    : "border border-transparent hover:bg-accent/60"
                )}
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[12px] font-semibold">
                  {step.completed ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <span className={isActive ? "text-primary" : "text-muted-foreground"}>
                      {step.number}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-[13px] leading-snug",
                      isActive ? "font-semibold text-foreground" : "font-medium text-foreground/85"
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[11.5px] leading-snug text-muted-foreground">
                    {step.subtitle}
                  </span>
                </span>
              </button>
            )
          })}
        </nav>

        {/* Bottom completion status card */}
        <div
          className="mt-6 rounded-[10px] border border-border bg-card/90 p-3.5 md:mt-auto"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--border) 65%, transparent) 1px, transparent 0)",
            backgroundSize: "12px 12px",
          }}
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Requirement &amp; Service Selection is marked complete.
            </p>
          </div>
          <div className="mt-3 border-t border-border/70 pt-2.5 text-[11.5px] font-medium text-muted-foreground">
            Plan fully completed — read-only
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-0 flex-1 flex-col bg-card">
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-7 md:px-10 md:py-9">
          {activeStep === "services" && (
            <div className="mx-auto max-w-[760px]">
              <div className="flex items-center gap-2">
                <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-foreground md:text-[26px]">
                  How would you like to start?
                </h1>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label="How scoping works"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      />
                    }
                  >
                    <HelpCircle className="h-4 w-4" />
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    Upload requirements docs for recommendations, or pick services directly from the catalog.
                  </TooltipContent>
                </Tooltip>
              </div>
              <p className="mt-1.5 text-[13.5px] text-muted-foreground">
                Pick one option below. You can always adjust your services in the next step.
              </p>

              {/* Two Selectable Mode Cards */}
              <div className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setStartMode("analyze")}
                  className={cn(
                    "group flex flex-col items-start rounded-[12px] border p-5 text-left transition-all",
                    startMode === "analyze"
                      ? "border-primary bg-primary/[0.06] ring-1 ring-primary/25 shadow-xs"
                      : "border-border bg-card hover:border-border/80 hover:bg-accent/50"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-[10px] transition-colors",
                      startMode === "analyze"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-muted text-primary"
                    )}
                  >
                    <FileText className="h-5 w-5" />
                  </span>
                  <span className="mt-4 text-[15px] font-semibold text-foreground">
                    Analyze Documents
                  </span>
                  <span className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                    Upload client PDFs or Word docs and let the system recommend matching
                    Knowledge Base services.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStartMode("manual")}
                  className={cn(
                    "group flex flex-col items-start rounded-[12px] border p-5 text-left transition-all",
                    startMode === "manual"
                      ? "border-primary bg-primary/[0.06] ring-1 ring-primary/25 shadow-xs"
                      : "border-border bg-card hover:border-border/80 hover:bg-accent/50"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-[10px] transition-colors",
                      startMode === "manual"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-muted text-primary"
                    )}
                  >
                    <LayoutGrid className="h-5 w-5" />
                  </span>
                  <span className="mt-4 text-[15px] font-semibold text-foreground">
                    Select Services Manually
                  </span>
                  <span className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                    Skip document upload and pick the services you need directly from the catalog.
                  </span>
                </button>
              </div>

              {/* Divider */}
              <div className="my-8 border-t border-border" />

              {/* What happens next */}
              <section>
                <h2 className="text-[13px] font-semibold text-foreground">
                  What happens next
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-3">
                  {NEXT_STEPS.map((item) => (
                    <div key={item.number} className="flex flex-col gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-[11.5px] font-semibold text-primary">
                          {item.number}
                        </span>
                        <span className="text-[13px] font-semibold text-foreground">
                          {item.title}
                        </span>
                      </div>
                      <p className="pl-[34px] text-[12px] leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeStep === "questionnaires" && (
            <div className="mx-auto max-w-[760px]">
              <div className="flex items-center gap-2.5">
                <ClipboardList className="h-5 w-5 text-primary" />
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
                  Scope Questionnaires
                </h1>
              </div>
              <p className="mt-1.5 text-[13.5px] text-muted-foreground">
                Completed scoping responses for External Attack Surface Management (ASM).
              </p>

              <div className="mt-6 flex flex-col gap-3">
                {SCOPE_QUESTIONS.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[10px] border border-border bg-muted/25 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        <Check className="h-3 w-3" />
                        {item.status}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-[13.5px] font-semibold text-foreground">
                      {item.question}
                    </h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeStep === "sow" && (
            <div className="mx-auto max-w-[760px]">
              <div className="flex items-center gap-2.5">
                <ScrollText className="h-5 w-5 text-primary" />
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
                  Statement of Work (SOW)
                </h1>
              </div>
              <p className="mt-1.5 text-[13.5px] text-muted-foreground">
                Generated statement of work summary based on selected services and answered scope questions.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {SOW_SECTIONS.map((sec) => (
                  <div
                    key={sec.title}
                    className="rounded-[10px] border border-border bg-muted/25 p-4"
                  >
                    <div className="text-[11.5px] font-medium text-muted-foreground">
                      {sec.title}
                    </div>
                    <div className="mt-1.5 text-[13px] font-medium leading-relaxed text-foreground">
                      {sec.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeStep === "roe" && (
            <div className="mx-auto max-w-[760px]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
                  Rules of Engagement (ROE)
                </h1>
              </div>
              <p className="mt-1.5 text-[13.5px] text-muted-foreground">
                Authorized testing boundaries, rate limits, data handling safeguards, and escalation paths.
              </p>

              <div className="mt-6 flex flex-col gap-3">
                {ROE_RULES.map((rule) => (
                  <div
                    key={rule.label}
                    className="flex flex-col gap-1 rounded-[10px] border border-border bg-muted/25 p-4"
                  >
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      {rule.label}
                    </div>
                    <p className="pl-[22px] text-[12.5px] leading-relaxed text-muted-foreground">
                      {rule.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Status Bar */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/25 px-6 py-2.5 text-[11.5px] text-muted-foreground md:px-8">
          <span className="whitespace-nowrap">
            {docsCount} docs · {servicesCount} {servicesCount === 1 ? "service" : "services"} selected
          </span>
          <span className="truncate">
            Read-only access: you do not have permission to configure services or upload documents.
          </span>
        </footer>
      </div>
    </div>
  )
}
