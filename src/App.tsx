import { lazy, Suspense, useState, type ComponentType } from "react"
import { Info, Plus, X } from "lucide-react"

import {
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
import { ThreatActorCard } from "@/components/ThreatActorCard"
import { SidebarProfileMenu, TopBarControls } from "@/components/TopBarControls"
import { AsmDashboardOverview } from "@/components/AsmDashboardOverview"
const AsmAskView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmAskView })))
const AsmAssetsView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmAssetsView })))
const AsmChangesView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmChangesView })))
const AsmEnginesView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmEnginesView })))
const AsmExposureView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmExposureView })))
const AsmFindingsView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmFindingsView })))
const AsmIntegrationsView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmIntegrationsView })))
const AsmJobRegistryView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmJobRegistryView })))
const AsmPlanView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmPlanView })))
const AsmReportsView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmReportsView })))
const AsmScansView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmScansView })))
const AsmTargetsView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmTargetsView })))
const AsmTopologyView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmTopologyView })))
const AsmUrlsView = lazy(() => import("@/components/AsmViews").then((m) => ({ default: m.AsmUrlsView })))

const ActorsDirectoryTab = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.ActorsDirectoryTab })))
const AnalystReportsTab = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.AnalystReportsTab })))
const AttacksView = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.AttacksView })))
const CompromisedLeaksView = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.CompromisedLeaksView })))
const DarkwebTab = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.DarkwebTab })))
const LastThreatsTab = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.LastThreatsTab })))
const MalwareView = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.MalwareView })))
const ServiceDeskView = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.ServiceDeskView })))
const SettingsView = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.SettingsView })))
const SuspiciousIpView = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.SuspiciousIpView })))
const ThreatGraphView = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.ThreatGraphView })))
const ThreatTemplatesSubTab = lazy(() => import("@/components/ThreatIntelViews").then((m) => ({ default: m.ThreatTemplatesSubTab })))
import { THREAT_COLUMNS } from "@/data/threatLandscape"

interface NavItem {
  id: string
  label: string
  shortLabel: string
  Icon: ComponentType<{ active?: boolean; className?: string }>
}

interface NavGroup {
  section?: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { id: "dashboard", label: "Dashboard", shortLabel: "Dashboard", Icon: SidebarDashboardIcon },
      { id: "ask", label: "Ask", shortLabel: "Ask", Icon: SidebarAskIcon },
    ],
  },
  {
    section: "ATTACK SURFACE",
    items: [
      { id: "targets", label: "Targets", shortLabel: "Targets", Icon: SidebarTargetsIcon },
      { id: "assets", label: "Assets", shortLabel: "Assets", Icon: SidebarAssetsIcon },
      { id: "urls", label: "URLs", shortLabel: "URLs", Icon: SidebarUrlsIcon },
      { id: "topology", label: "Topology", shortLabel: "Topology", Icon: SidebarTopologyIcon },
    ],
  },
  {
    section: "SECURITY",
    items: [
      { id: "findings", label: "Findings", shortLabel: "Findings", Icon: SidebarFindingsIcon },
      { id: "exposure", label: "Exposure", shortLabel: "Exposure", Icon: SidebarExposureIcon },
      { id: "changes", label: "Changes", shortLabel: "Changes", Icon: SidebarChangesIcon },
      { id: "report-export", label: "Report & export", shortLabel: "Reports", Icon: SidebarReportExportIcon },
    ],
  },
  {
    section: "MANAGEMENT",
    items: [
      { id: "engines", label: "Engines", shortLabel: "Engines", Icon: SidebarEnginesIcon },
      { id: "scans", label: "Scans", shortLabel: "Scans", Icon: SidebarScansIcon },
      { id: "job-registry", label: "Job Registry", shortLabel: "Jobs", Icon: SidebarJobRegistryIcon },
      { id: "integrations", label: "Integrations", shortLabel: "Integrations", Icon: SidebarIntegrationsIcon },
    ],
  },
  {
    section: "PROJECT",
    items: [{ id: "plan", label: "Plan", shortLabel: "Plan", Icon: SidebarPlanIcon }],
  },
  {
    section: "THREAT INTEL",
    items: [
      { id: "threats", label: "Threats", shortLabel: "Threats", Icon: SidebarThreatsIcon },
      { id: "compromised", label: "Compromised & Leaks", shortLabel: "Compromised\n& Leaks", Icon: SidebarCompromisedIcon },
      { id: "malware", label: "Malware", shortLabel: "Malware", Icon: SidebarMalwareIcon },
      { id: "attacks", label: "Attacks", shortLabel: "Attacks", Icon: SidebarAttacksIcon },
      { id: "suspicious-ip", label: "Suspicious IP", shortLabel: "Suspicious IP", Icon: SidebarSuspiciousIpIcon },
      { id: "graph", label: "Graph", shortLabel: "Graph", Icon: SidebarGraphIcon },
      { id: "service-desk", label: "Service desk", shortLabel: "Service desk", Icon: SidebarServiceDeskIcon },
      { id: "settings", label: "Settings", shortLabel: "Settings", Icon: SidebarSettingsIcon },
    ],
  },
]

const TOP_TABS = [
  "Actors",
  "Last threats",
  "Darkweb",
  "Threat landscape",
  "Analyst reports",
] as const

const SUB_TABS = ["My company", "Templates"] as const

export function App() {
  const [activeNav, setActiveNav] = useState<string>("dashboard")
  const [activeOrg, setActiveOrg] = useState<string>("Acme Tech HQ")
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(true)
  const [activeTopTab, setActiveTopTab] = useState<string>("Threat landscape")
  const [activeSubTab, setActiveSubTab] = useState<string>("My company")
  const [bannerVisible, setBannerVisible] = useState(true)

  const renderMainContent = () => {
    switch (activeNav) {
      case "dashboard":
        return <AsmDashboardOverview onNavigate={setActiveNav} />
      case "ask":
        return <AsmAskView />
      case "targets":
        return <AsmTargetsView />
      case "assets":
        return <AsmAssetsView />
      case "urls":
        return <AsmUrlsView />
      case "topology":
        return <AsmTopologyView />
      case "findings":
        return <AsmFindingsView />
      case "exposure":
        return <AsmExposureView />
      case "changes":
        return <AsmChangesView />
      case "report-export":
        return <AsmReportsView />
      case "engines":
        return <AsmEnginesView />
      case "scans":
        return <AsmScansView />
      case "job-registry":
        return <AsmJobRegistryView />
      case "integrations":
        return <AsmIntegrationsView />
      case "plan":
        return <AsmPlanView />
      case "compromised":
        return <CompromisedLeaksView />
      case "malware":
        return <MalwareView />
      case "attacks":
        return <AttacksView />
      case "suspicious-ip":
        return <SuspiciousIpView />
      case "graph":
        return <ThreatGraphView />
      case "service-desk":
        return <ServiceDeskView />
      case "settings":
        return <SettingsView />
      case "threats":
      default:
        return (
          <div className="flex h-full min-h-0 flex-col">
            {/* Pinned Non-Scrollable Page Header & Primary Tabs */}
            <div className="flex shrink-0 flex-wrap items-baseline gap-x-[40px] gap-y-3">
              <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">
                Threats &amp; Actors
              </h1>

              <div className="flex flex-wrap items-center gap-[30px]" role="tablist">
                {TOP_TABS.map((tab) => {
                  const isActive = activeTopTab === tab
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTopTab(tab)}
                      className={`relative pb-[10px] text-[15px] transition-colors ${
                        isActive
                          ? "font-medium text-[#F4F6FA]"
                          : "font-normal text-[#9099AC] hover:text-[#D1D7E4]"
                      }`}
                    >
                      {tab}
                      {isActive && (
                        <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#85A5C8]" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {activeTopTab === "Threat landscape" && (
              <div className="flex min-h-0 flex-1 flex-col">
                {bannerVisible && (
                  <div className="mt-[16px] flex shrink-0 items-center justify-between gap-4 rounded-[6px] border border-[#35394A] bg-[#282B3A] px-[18px] py-[12px]">
                    <div className="flex items-center gap-[12px] text-[13px] text-[#C4C9D6]">
                      <Info
                        className="h-[17px] w-[17px] shrink-0 text-[#9EA6B8]"
                        strokeWidth={1.75}
                      />
                      <span>
                        In this section you can follow the threat landscape, add threat
                        actors and use our pre-formed templates with actors by
                        industries.
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss notification"
                      onClick={() => setBannerVisible(false)}
                      className="shrink-0 text-[#9EA6B8] transition-colors hover:text-white"
                    >
                      <X className="h-[15px] w-[15px]" strokeWidth={1.75} />
                    </button>
                  </div>
                )}

                <div className="mt-[18px] flex shrink-0 items-center gap-[26px]">
                  {SUB_TABS.map((tab) => {
                    const isActive = activeSubTab === tab
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveSubTab(tab)}
                        className={`relative pb-[9px] text-[14px] transition-colors ${
                          isActive
                            ? "font-medium text-[#F4F6FA]"
                            : "font-normal text-[#8D96A8] hover:text-[#CBD2DF]"
                        }`}
                      >
                        {tab}
                        {isActive && (
                          <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#8CAFD3]" />
                        )}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-[16px] min-h-0 flex-1 overflow-y-auto pr-1">
                  {activeSubTab === "My company" ? (
                    <section className="grid grid-cols-1 gap-[22px] md:grid-cols-2 xl:grid-cols-4">
                      {THREAT_COLUMNS.map((col) => (
                        <div key={col.id} className="flex min-w-0 flex-col">
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="truncate text-[20px] font-medium tracking-[-0.01em] text-[#F3F6FA]">
                              {col.title}
                            </h2>
                            <button
                              type="button"
                              aria-label={`Add actor to ${col.title}`}
                              onClick={() => setActiveTopTab("Actors")}
                              className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded text-[#6F92CB] transition-colors hover:bg-white/[0.05] hover:text-[#96B5E8]"
                            >
                              <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
                            </button>
                          </div>

                          <p className="mt-[7px] min-h-[48px] text-[11px] leading-[1.4] text-[#98A0B2]">
                            {col.description}
                          </p>

                          <div className="mt-[10px] mb-[14px] flex flex-wrap items-center gap-[8px]">
                            <span className="inline-flex items-center rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-[8px] py-[2px] text-[11.5px] font-medium leading-[1.3] text-[#D16B74]">
                              {col.cybercriminalCount} Cybercriminal
                            </span>
                            <span className="inline-flex items-center rounded-[3px] border border-[#1C3554] bg-[#132238] px-[8px] py-[2px] text-[11.5px] font-medium leading-[1.3] text-[#4C92D4]">
                              {col.nationStateCount} Nation-State
                            </span>
                          </div>

                          <div className="flex flex-col gap-[14px]">
                            {col.actors.map((actor) => (
                              <ThreatActorCard key={actor.id} actor={actor} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </section>
                  ) : (
                    <ThreatTemplatesSubTab />
                  )}
                </div>
              </div>
            )}

            {activeTopTab === "Actors" && (
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <ActorsDirectoryTab />
              </div>
            )}
            {activeTopTab === "Last threats" && (
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <LastThreatsTab />
              </div>
            )}
            {activeTopTab === "Darkweb" && (
              <div className="flex min-h-0 flex-1 flex-col pt-4">
                <DarkwebTab />
              </div>
            )}
            {activeTopTab === "Analyst reports" && (
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <AnalystReportsTab />
              </div>
            )}
          </div>
        )
    }
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#030919] text-[#F2F5FA] select-none">
      {/* Top Global Header Bar */}
      <TopBarControls onNavigate={setActiveNav} />

      {/* Main Workspace Area */}
      <div className="flex min-h-0 flex-1">
        {/* Expandable / Collapsible Navigation Sidebar */}
        <aside
          className={`flex shrink-0 flex-col overflow-x-hidden border-r border-white/[0.04] bg-[#212735] transition-all duration-200 ${
            sidebarExpanded ? "w-[228px]" : "w-[96px]"
          }`}
        >
          {/* Sidebar Expand / Collapse Control */}
          <div
            className={`flex shrink-0 items-center border-b border-white/[0.05] px-3 py-2 ${
              sidebarExpanded ? "justify-between" : "justify-center"
            }`}
          >
            {sidebarExpanded && (
              <span className="text-[10.5px] font-medium tracking-[0.06em] text-[#838C9E] uppercase">
                Navigation
              </span>
            )}
            <button
              type="button"
              onClick={() => setSidebarExpanded((v) => !v)}
              aria-label={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
              title={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
              className="flex items-center justify-center rounded-[4px] p-1 transition-colors hover:bg-accent"
            >
              <SidebarCollapseIcon collapsed={!sidebarExpanded} />
            </button>
          </div>

          <nav className="flex-1 overflow-x-hidden overflow-y-auto py-1" aria-label="Main navigation">
            {NAV_GROUPS.map((group, gIdx) => (
              <div
                key={group.section ?? `group-${gIdx}`}
                className={gIdx > 0 ? "mt-1.5 border-t border-white/[0.04] pt-1.5" : ""}
              >
                {sidebarExpanded && group.section && (
                  <div className="px-4 pt-1.5 pb-1 text-[10px] font-semibold tracking-[0.08em] text-[#6E788E] uppercase">
                    {group.section}
                  </div>
                )}

                {group.items.map(({ id, label, shortLabel, Icon }) => {
                  const isActive = activeNav === id
                  return (
                    <button
                      key={id}
                      type="button"
                      title={!sidebarExpanded ? label : undefined}
                      onClick={() => setActiveNav(id)}
                      className={`relative flex w-full transition-colors ${
                        sidebarExpanded
                          ? "flex-row items-center gap-3 px-4 py-[7.5px] text-left"
                          : "flex-col items-center justify-center px-1 py-[8.5px] text-center"
                      } ${
                        isActive
                          ? "bg-[#353945] text-[#FFFFFF]"
                          : "text-[#8E98AB] hover:bg-white/[0.03] hover:text-[#CBD3E3]"
                      }`}
                    >
                      {isActive && (
                        <span
                          className="mono-accent-bar absolute inset-y-0 left-0 w-[3px]"
                          style={{
                            background:
                              "linear-gradient(180deg, #3D62F5 0%, #364EE4 100%)",
                          }}
                        />
                      )}
                      <Icon
                        active={isActive}
                        className={sidebarExpanded ? "h-[21px] w-[21px] shrink-0" : "h-[24px] w-[24px]"}
                      />
                      <span
                        className={
                          sidebarExpanded
                            ? "truncate text-[12.5px] font-normal tracking-[0.005em]"
                            : "mt-[4px] whitespace-pre-line text-[10px] leading-[1.15] font-normal"
                        }
                      >
                        {sidebarExpanded ? label : shortLabel}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </nav>

          {/* Bottom Sidebar Profile Menu (adapts to expanded / collapsed state) */}
          <div className="shrink-0 border-t border-white/[0.05] p-2">
            <SidebarProfileMenu
              activeOrg={activeOrg}
              onOrgChange={setActiveOrg}
              onNavigate={setActiveNav}
              expanded={sidebarExpanded}
            />
          </div>
        </aside>

        {/* Main Content Canvas (Dashboard & Topology pinned; all other pages & inner pages scrollable) */}
        <main
          className={`app-canvas-bg flex min-h-0 min-w-0 flex-1 flex-col ${
            activeNav === "dashboard" || activeNav === "topology"
              ? "overflow-hidden"
              : "overflow-y-auto"
          } ${
            activeNav === "topology" ? "p-3.5" : "px-3.5 pt-3.5 pb-3 sm:px-[24px] sm:pt-[16px] sm:pb-[12px]"
          }`}
        >
          <Suspense
            fallback={
              <div className="flex flex-1 items-center justify-center p-8 text-[12.5px] text-muted-foreground">
                Loading view...
              </div>
            }
          >
            {renderMainContent()}
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default App
