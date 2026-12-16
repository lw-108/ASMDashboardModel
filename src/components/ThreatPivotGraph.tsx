import { useEffect, useMemo, useRef, useState } from "react"
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react"

interface GraphNode {
  id: string
  label: string
  sublabel: string
  x: number
  y: number
  color: string
}

interface GraphEdge {
  id: string
  from: string
  to: string
  label: string
  curveLift?: number
}

interface StoryStep {
  step: number
  title: string
  technique: string
  narrative: string
  edgeIds: string[]
  focusNodeId: string
  sourceNodeId: string
}

interface AttackScenario {
  id: string
  name: string
  dotColor: string
  steps: StoryStep[]
}

const NODE_W = 182
const NODE_H = 50

const STAGE_HEADERS = [
  { label: "01 · ADVERSARY", x: 118 },
  { label: "02 · INITIAL ACCESS & PAYLOAD", x: 368 },
  { label: "03 · C2 PROXY MESH", x: 620 },
  { label: "04 · LATERAL PIVOT", x: 872 },
  { label: "05 · TARGET IMPACT", x: 1096 },
]

const GRAPH_NODES: GraphNode[] = [
  // Col 0: Adversaries
  { id: "act-lockbit", label: "Lockbit Affiliate", sublabel: "FIN-88 · Ransomware", x: 118, y: 120, color: "#D16B74" },
  { id: "act-lazarus", label: "Lazarus Group", sublabel: "APT38 · Nation-State", x: 118, y: 268, color: "#4C92D4" },
  { id: "act-iab", label: "Access Broker #419", sublabel: "Darkweb Log Market", x: 118, y: 416, color: "#9C5BA0" },

  // Col 1: Entry & Payloads
  { id: "ent-vpn", label: "vpn.eu.acme-fin.com", sublabel: "CVE-2024-3400 · PAN-OS", x: 368, y: 92, color: "#D16B74" },
  { id: "mal-lumma", label: "LummaC2 Stealer", sublabel: "Session Cookie Harvester", x: 368, y: 210, color: "#9C5BA0" },
  { id: "mal-manu", label: "Manuscrypt v7", sublabel: "In-Memory DLL Loader", x: 368, y: 328, color: "#4C92D4" },
  { id: "ent-jenkins", label: "jenkins-legacy:8080", sublabel: "CVE-2024-23897 CLI", x: 368, y: 446, color: "#D16B74" },

  // Col 2: C2 Proxy Mesh
  { id: "c2-tor", label: "185.220.101.47", sublabel: "Tor Exit · AS205100", x: 620, y: 120, color: "#D98E54" },
  { id: "c2-bp", label: "91.219.236.18", sublabel: "Bulletproof · AS49505", x: 620, y: 268, color: "#D16B74" },
  { id: "c2-kp", label: "175.45.178.104", sublabel: "Fast-Flux C2 Relay", x: 620, y: 416, color: "#4C92D4" },

  // Col 3: Lateral Pivot
  { id: "piv-okta", label: "m.alvarez@acme-fin", sublabel: "Hijacked Okta Session", x: 872, y: 120, color: "#D98E54" },
  { id: "piv-dc", label: "ad-dc-01.acme-corp", sublabel: "Kerberoast / DCSync", x: 872, y: 268, color: "#D16B74" },
  { id: "piv-db", label: "staging-db-02:5432", sublabel: "Shadow PostgreSQL", x: 872, y: 416, color: "#D16B74" },

  // Col 4: Crown Jewels
  { id: "tgt-kyc", label: "s3://acme-kyc-exports", sublabel: "14.2 GB PII Exfiltrated", x: 1096, y: 184, color: "#D16B74" },
  { id: "tgt-pay", label: "paybridge-eu.io", sublabel: "Core Payment Cluster", x: 1096, y: 356, color: "#D16B74" },
]

const GRAPH_EDGES: GraphEdge[] = [
  // Adversary -> Entry / Payload
  { id: "e-lb-vpn", from: "act-lockbit", to: "ent-vpn", label: "T1190 · Edge Exploit", curveLift: -16 },
  { id: "e-lb-lumma", from: "act-lockbit", to: "mal-lumma", label: "T1539 · Operator Cookie", curveLift: 18 },
  { id: "e-laz-manu", from: "act-lazarus", to: "mal-manu", label: "T1195 · Supply Dropper", curveLift: 14 },
  { id: "e-laz-jen", from: "act-lazarus", to: "ent-jenkins", label: "T1190 · Groovy CLI", curveLift: 34 },
  { id: "e-iab-vpn", from: "act-iab", to: "ent-vpn", label: "T1078 · Leaked VPN Access", curveLift: -64 },
  { id: "e-iab-lumma", from: "act-iab", to: "mal-lumma", label: "T1555 · Stealer Logs", curveLift: -32 },

  // Entry / Payload -> C2 Mesh (crossing trajectories)
  { id: "e-vpn-tor", from: "ent-vpn", to: "c2-tor", label: "T1090 · Tor Beacon", curveLift: -12 },
  { id: "e-vpn-bp", from: "ent-vpn", to: "c2-bp", label: "T1505 · Redundant Shell", curveLift: 30 },
  { id: "e-lumma-bp", from: "mal-lumma", to: "c2-bp", label: "T1071 · HTTPS Exfil", curveLift: 10 },
  { id: "e-manu-tor", from: "mal-manu", to: "c2-tor", label: "T1090 · Shared Tor Hop", curveLift: -42 },
  { id: "e-manu-kp", from: "mal-manu", to: "c2-kp", label: "T1573 · Encrypted Relay", curveLift: 24 },
  { id: "e-jen-bp", from: "ent-jenkins", to: "c2-bp", label: "T1572 · SSH Reverse Tunnel", curveLift: -36 },
  { id: "e-jen-kp", from: "ent-jenkins", to: "c2-kp", label: "T1105 · Binary Stage", curveLift: 12 },

  // Cross-layer jump (Stealer -> Okta SSO)
  { id: "e-lumma-okta", from: "mal-lumma", to: "piv-okta", label: "T1550 · Okta Cookie Replay", curveLift: -86 },

  // C2 Mesh -> Lateral Pivot (crossing weave)
  { id: "e-tor-okta", from: "c2-tor", to: "piv-okta", label: "T1078 · SSO Admin Login", curveLift: -12 },
  { id: "e-tor-dc", from: "c2-tor", to: "piv-dc", label: "T1558 · Kerberoast Scan", curveLift: 26 },
  { id: "e-bp-dc", from: "c2-bp", to: "piv-dc", label: "T1003 · DCSync Pivot", curveLift: -10 },
  { id: "e-bp-db", from: "c2-bp", to: "piv-db", label: "T1572 · Shadow DB Tunnel", curveLift: 38 },
  { id: "e-kp-dc", from: "c2-kp", to: "piv-dc", label: "T1021 · Lateral SMB", curveLift: -36 },
  { id: "e-kp-db", from: "c2-kp", to: "piv-db", label: "T1213 · Direct DB Query", curveLift: 12 },

  // Lateral Pivot -> Target Impact (crossing escalation)
  { id: "e-okta-kyc", from: "piv-okta", to: "tgt-kyc", label: "T1530 · S3 Role Assume", curveLift: -14 },
  { id: "e-dc-pay", from: "piv-dc", to: "tgt-pay", label: "T1486 · GPO Ransomware", curveLift: 18 },
  { id: "e-dc-kyc", from: "piv-dc", to: "tgt-kyc", label: "T1021 · Cross-Account Pivot", curveLift: -24 },
  { id: "e-db-kyc", from: "piv-db", to: "tgt-kyc", label: "T1567 · Staged PII Exfil", curveLift: -54 },
  { id: "e-db-pay", from: "piv-db", to: "tgt-pay", label: "T1552 · Payment Key Leak", curveLift: 14 },
]

const SCENARIOS: AttackScenario[] = [
  {
    id: "shadowvault",
    name: "Operation ShadowVault",
    dotColor: "#D16B74",
    steps: [
      {
        step: 1,
        title: "Edge VPN Compromise",
        technique: "T1190 · CVE-2024-3400",
        narrative: "Access Broker #419 & Lockbit FIN-88 exploit PAN-OS GlobalProtect on vpn.eu.acme-fin.com.",
        edgeIds: ["e-iab-vpn", "e-lb-vpn"],
        sourceNodeId: "act-lockbit",
        focusNodeId: "ent-vpn",
      },
      {
        step: 2,
        title: "Okta Session Hijack",
        technique: "T1550 · Cookie Replay",
        narrative: "LummaC2 stealer logs jump straight across layers to hijack m.alvarez@acme-fin SSO access.",
        edgeIds: ["e-lb-lumma", "e-lumma-okta"],
        sourceNodeId: "mal-lumma",
        focusNodeId: "piv-okta",
      },
      {
        step: 3,
        title: "Bulletproof C2 Mesh Convergence",
        technique: "T1090 · Multi-Hop Proxy",
        narrative: "Shell traffic routes diagonally across Tor Exit 185.220.101.47 and Bulletproof AS49505.",
        edgeIds: ["e-vpn-tor", "e-vpn-bp", "e-lumma-bp"],
        sourceNodeId: "ent-vpn",
        focusNodeId: "c2-bp",
      },
      {
        step: 4,
        title: "AD Controller & Shadow DB Pivot",
        technique: "T1003 · DCSync & 5432/tcp",
        narrative: "Crossing C2 links compromise ad-dc-01.acme-corp while tunneling into shadow PostgreSQL.",
        edgeIds: ["e-tor-dc", "e-bp-dc", "e-bp-db"],
        sourceNodeId: "c2-bp",
        focusNodeId: "piv-dc",
      },
      {
        step: 5,
        title: "KYC Exfiltration & Encryption Impact",
        technique: "T1567 / T1486 · Crown Jewels",
        narrative: "14.2 GB KYC data is exfiltrated from S3 while GPO encryption targets paybridge-eu.io.",
        edgeIds: ["e-okta-kyc", "e-db-kyc", "e-dc-pay"],
        sourceNodeId: "piv-dc",
        focusNodeId: "tgt-pay",
      },
    ],
  },
  {
    id: "lazarus-chain",
    name: "Lazarus Supply-Chain",
    dotColor: "#4C92D4",
    steps: [
      {
        step: 1,
        title: "Jenkins CLI & Manuscrypt Implant",
        technique: "T1195 · Supply-Chain",
        narrative: "Lazarus exploits unmanaged jenkins-legacy:8080 and injects Manuscrypt v7 into runner memory.",
        edgeIds: ["e-laz-manu", "e-laz-jen"],
        sourceNodeId: "act-lazarus",
        focusNodeId: "ent-jenkins",
      },
      {
        step: 2,
        title: "Dual Tor & Fast-Flux Relay",
        technique: "T1573 · Crossing C2 Mesh",
        narrative: "Manuscrypt splits beacons upward to Tor Exit 185.220.101.47 and Fast-Flux relay 175.45.178.104.",
        edgeIds: ["e-manu-tor", "e-manu-kp", "e-jen-kp"],
        sourceNodeId: "mal-manu",
        focusNodeId: "c2-kp",
      },
      {
        step: 3,
        title: "Internal AD & Shadow DB Sweep",
        technique: "T1021 · Lateral Pivot",
        narrative: "Relay nodes cross diagonally into ad-dc-01 and dump credentials from staging-db-02:5432.",
        edgeIds: ["e-tor-okta", "e-kp-dc", "e-kp-db"],
        sourceNodeId: "c2-kp",
        focusNodeId: "piv-db",
      },
      {
        step: 4,
        title: "Settlement & Archive Compromise",
        technique: "T1552 · Payment Keys",
        narrative: "Leaked DB signing keys bridge directly into core payment cluster paybridge-eu.io & S3.",
        edgeIds: ["e-dc-kyc", "e-db-pay"],
        sourceNodeId: "piv-db",
        focusNodeId: "tgt-pay",
      },
    ],
  },
]

function buildCurve(a: GraphNode, b: GraphNode, lift = 0): string {
  const x1 = a.x + NODE_W / 2 - 2
  const y1 = a.y
  const x2 = b.x - NODE_W / 2 + 2
  const y2 = b.y
  const dx = Math.max(58, Math.abs(x2 - x1) * 0.46)
  return `M ${x1} ${y1} C ${x1 + dx} ${y1 + lift}, ${x2 - dx} ${y2 + lift}, ${x2} ${y2}`
}

export function ThreatPivotGraphView() {
  const [scenarioId, setScenarioId] = useState<string>(SCENARIOS[0].id)
  const [stepIdx, setStepIdx] = useState<number>(0)
  const [isPlaying, setIsPlaying] = useState<boolean>(true)
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null)
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 })

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0]
  const safeStepIdx = Math.min(stepIdx, scenario.steps.length - 1)
  const currentStep = scenario.steps[safeStepIdx]

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % scenario.steps.length)
    }, 2200)
    return () => window.clearInterval(timer)
  }, [isPlaying, scenario.steps.length])

  const visitedEdgeIds = useMemo(() => {
    const set = new Set<string>()
    for (let i = 0; i < safeStepIdx; i++) {
      for (const eid of scenario.steps[i].edgeIds) set.add(eid)
    }
    return set
  }, [scenario.steps, safeStepIdx])

  const activeEdgeIds = useMemo(() => new Set(currentStep.edgeIds), [currentStep.edgeIds])

  const visitedNodeIds = useMemo(() => {
    const set = new Set<string>()
    for (let i = 0; i <= safeStepIdx; i++) {
      const st = scenario.steps[i]
      set.add(st.sourceNodeId)
      set.add(st.focusNodeId)
      for (const eid of st.edgeIds) {
        const edge = GRAPH_EDGES.find((e) => e.id === eid)
        if (edge) {
          set.add(edge.from)
          set.add(edge.to)
        }
      }
    }
    return set
  }, [scenario.steps, safeStepIdx])

  const hoveredEdge = hoveredEdgeId ? GRAPH_EDGES.find((e) => e.id === hoveredEdgeId) : null
  const selectedNode = selectedNodeId ? GRAPH_NODES.find((n) => n.id === selectedNodeId) : null
  const activeInspectorNode =
    selectedNode ?? GRAPH_NODES.find((n) => n.id === currentStep.focusNodeId) ?? GRAPH_NODES[0]
  const connectedEdges = GRAPH_EDGES.filter(
    (e) => e.from === activeInspectorNode.id || e.to === activeInspectorNode.id
  )

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[6px] border border-white/[0.05] bg-[#161C2A]">
      {/* Minimal Single Top Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.05] bg-[#212735] px-3.5 py-2">
        <div className="flex items-center gap-1.5">
          {SCENARIOS.map((sc) => {
            const active = sc.id === scenario.id
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setScenarioId(sc.id)
                  setStepIdx(0)
                  setSelectedNodeId(null)
                  setIsPlaying(true)
                }}
                className={`flex items-center gap-2 rounded-[4px] border px-2.5 py-1 text-[12px] transition-colors ${
                  active
                    ? "border-[#3D62F5] bg-[#293452] font-medium text-white"
                    : "border-white/[0.06] bg-[#161C2A] text-[#98A0B2] hover:text-white"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sc.dotColor }} />
                <span>{sc.name}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-[4px] border border-white/[0.06] bg-[#161C2A] p-0.5">
            <button
              type="button"
              aria-label="Previous step"
              onClick={() => {
                setIsPlaying(false)
                setStepIdx((prev) => (prev - 1 + scenario.steps.length) % scenario.steps.length)
              }}
              className="rounded p-1 text-[#98A0B2] hover:bg-white/[0.06] hover:text-white"
            >
              <ChevronLeft className="h-[14px] w-[14px]" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                isPlaying
                  ? "bg-[#364EE4] text-white hover:bg-[#445DF2]"
                  : "bg-[#242D42] text-[#DCE4FA] hover:bg-[#2F3A55]"
              }`}
            >
              {isPlaying ? <Pause className="h-[12px] w-[12px]" /> : <Play className="h-[12px] w-[12px]" />}
              <span>{isPlaying ? "Simulating" : "Paused"}</span>
            </button>
            <button
              type="button"
              aria-label="Next step"
              onClick={() => {
                setIsPlaying(false)
                setStepIdx((prev) => (prev + 1) % scenario.steps.length)
              }}
              className="rounded p-1 text-[#98A0B2] hover:bg-white/[0.06] hover:text-white"
            >
              <ChevronRight className="h-[14px] w-[14px]" />
            </button>
            <button
              type="button"
              aria-label="Restart"
              onClick={() => {
                setStepIdx(0)
                setIsPlaying(true)
              }}
              className="rounded p-1 text-[#98A0B2] hover:bg-white/[0.06] hover:text-white"
            >
              <RotateCcw className="h-[13px] w-[13px]" />
            </button>
          </div>

          <button
            type="button"
            aria-expanded={inspectorOpen}
            onClick={() => setInspectorOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              inspectorOpen
                ? "border-[#3D62F5] bg-[#293452] text-white"
                : "border-white/[0.08] bg-[#161C2A] text-[#BCC3D1] hover:border-white/[0.16] hover:text-white"
            }`}
          >
            {inspectorOpen ? (
              <PanelRightClose className="h-[14px] w-[14px] text-[#85A5C8]" />
            ) : (
              <PanelRightOpen className="h-[14px] w-[14px] text-[#85A5C8]" />
            )}
            <span>Details</span>
          </button>
        </div>
      </div>

      {/* Main Clean Canvas + Collapsible Right Details Drawer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#141A29]">
        {(hoveredEdge || selectedNode) && (
          <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-[4px] border border-[#5B7CFA]/40 bg-[#1B2542]/95 px-2.5 py-1 text-[11px] text-[#EEF1F7] backdrop-blur">
            {hoveredEdge
              ? hoveredEdge.label
              : `${selectedNode?.label} · ${selectedNode?.sublabel}`}
          </div>
        )}

        {/* Quiet Zoom Controls */}
        <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1 rounded-[5px] border border-white/[0.06] bg-[#212735]/85 p-1">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            className="rounded p-1 text-[#98A0B2] hover:bg-white/[0.08] hover:text-white"
          >
            <ZoomIn className="h-[13.5px] w-[13.5px]" />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
            className="rounded p-1 text-[#98A0B2] hover:bg-white/[0.08] hover:text-white"
          >
            <ZoomOut className="h-[13.5px] w-[13.5px]" />
          </button>
          <button
            type="button"
            aria-label="Reset view"
            onClick={() => {
              setZoom(1)
              setPan({ x: 0, y: 0 })
            }}
            className="rounded p-1 text-[#98A0B2] hover:bg-white/[0.08] hover:text-white"
          >
            <LocateFixed className="h-[13.5px] w-[13.5px]" />
          </button>
        </div>

        <svg
          viewBox="0 0 1215 510"
          className="h-full w-full cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage: "radial-gradient(#243048 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
          onMouseDown={(e) => {
            dragRef.current = { active: true, x: e.clientX - pan.x, y: e.clientY - pan.y }
          }}
          onMouseMove={(e) => {
            if (!dragRef.current.active) return
            setPan({ x: e.clientX - dragRef.current.x, y: e.clientY - dragRef.current.y })
          }}
          onMouseUp={() => {
            dragRef.current.active = false
          }}
          onMouseLeave={() => {
            dragRef.current.active = false
          }}
        >
          <defs>
            <filter id="pivotGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <marker id="pivotArrowMuted" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M 0 0 L 6 3 L 0 6 z" fill="#2B3754" />
            </marker>
            <marker id="pivotArrowVisited" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M 0 0 L 7 3.5 L 0 7 z" fill="#5B7CFA" />
            </marker>
            <marker id="pivotArrowActive" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto">
              <path d="M 0 0 L 8 4 L 0 8 z" fill="#D16B74" />
            </marker>
          </defs>

          <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
            {/* Clean Column Headers */}
            {STAGE_HEADERS.map((col, idx) => (
              <g key={col.label}>
                {idx > 0 && (
                  <line
                    x1={col.x - 125}
                    y1={36}
                    x2={col.x - 125}
                    y2={486}
                    stroke="#1D263A"
                    strokeDasharray="4 6"
                    strokeWidth={1}
                  />
                )}
                <text
                  x={col.x}
                  y={26}
                  textAnchor="middle"
                  fill="#6F7D99"
                  fontSize="10"
                  fontWeight="600"
                  letterSpacing="0.08em"
                >
                  {col.label}
                </text>
              </g>
            ))}

            {/* Quiet Baseline Crossing Paths */}
            {GRAPH_EDGES.filter((e) => !activeEdgeIds.has(e.id) && !visitedEdgeIds.has(e.id)).map((edge) => {
              const a = GRAPH_NODES.find((n) => n.id === edge.from)
              const b = GRAPH_NODES.find((n) => n.id === edge.to)
              if (!a || !b) return null
              const d = buildCurve(a, b, edge.curveLift ?? 0)
              const isHov = hoveredEdgeId === edge.id
              return (
                <g
                  key={edge.id}
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  className="cursor-pointer"
                >
                  <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
                  <path
                    d={d}
                    fill="none"
                    stroke={isHov ? "#85A5C8" : "#25304A"}
                    strokeWidth={isHov ? 1.8 : 1.15}
                    opacity={0.72}
                    markerEnd="url(#pivotArrowMuted)"
                  />
                </g>
              )
            })}

            {/* Visited Animated Vectors (Cobalt Stream) */}
            {GRAPH_EDGES.filter((e) => visitedEdgeIds.has(e.id) && !activeEdgeIds.has(e.id)).map((edge) => {
              const a = GRAPH_NODES.find((n) => n.id === edge.from)
              const b = GRAPH_NODES.find((n) => n.id === edge.to)
              if (!a || !b) return null
              const d = buildCurve(a, b, edge.curveLift ?? 0)
              return (
                <g
                  key={edge.id}
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  className="cursor-pointer"
                >
                  <path d={d} fill="none" stroke="#3B5BFE" strokeOpacity={0.22} strokeWidth={4.5} />
                  <path
                    d={d}
                    fill="none"
                    stroke="#5B7CFA"
                    strokeWidth={2}
                    className="animate-vector-flow"
                    markerEnd="url(#pivotArrowVisited)"
                  />
                </g>
              )
            })}

            {/* Current Active Step Vectors (Crimson Glow + Traveling Signal Packets) */}
            {GRAPH_EDGES.filter((e) => activeEdgeIds.has(e.id)).map((edge) => {
              const a = GRAPH_NODES.find((n) => n.id === edge.from)
              const b = GRAPH_NODES.find((n) => n.id === edge.to)
              if (!a || !b) return null
              const d = buildCurve(a, b, edge.curveLift ?? 0)
              return (
                <g
                  key={edge.id}
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  className="cursor-pointer"
                >
                  <path
                    d={d}
                    fill="none"
                    stroke="#D16B74"
                    strokeOpacity={0.34}
                    strokeWidth={6}
                    filter="url(#pivotGlow)"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="#D16B74"
                    strokeWidth={2.4}
                    className="animate-vector-flow-fast"
                    markerEnd="url(#pivotArrowActive)"
                  />
                  <circle r="4.2" fill="#F4F7FC" filter="url(#pivotGlow)">
                    <animateMotion dur="1.45s" repeatCount="indefinite" path={d} />
                  </circle>
                </g>
              )
            })}

            {/* Clean Structured Nodes */}
            {GRAPH_NODES.map((node) => {
              const isFocus = node.id === currentStep.focusNodeId
              const isSource = node.id === currentStep.sourceNodeId
              const isVisited = visitedNodeIds.has(node.id)
              const isSelected = node.id === selectedNodeId

              const stroke = isFocus
                ? "#D16B74"
                : isSelected
                  ? "#85A5C8"
                  : isVisited
                    ? "#5B7CFA"
                    : node.color

              return (
                <g
                  key={node.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
                  }}
                  className="cursor-pointer"
                >
                  {isFocus && (
                    <rect
                      x={node.x - NODE_W / 2 - 4}
                      y={node.y - NODE_H / 2 - 4}
                      width={NODE_W + 8}
                      height={NODE_H + 8}
                      rx={8}
                      fill="none"
                      stroke="#D16B74"
                      strokeWidth={1.6}
                      className="animate-node-radar"
                    />
                  )}
                  <rect
                    x={node.x - NODE_W / 2}
                    y={node.y - NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                    rx={6}
                    fill={isFocus ? "#2B1E2A" : isVisited ? "#222B42" : "#1C2333"}
                    stroke={stroke}
                    strokeWidth={isFocus || isSelected ? 1.9 : isVisited ? 1.35 : 0.9}
                  />
                  <rect
                    x={node.x - NODE_W / 2 + 1}
                    y={node.y - NODE_H / 2 + 7}
                    width={3}
                    height={NODE_H - 14}
                    rx={1.5}
                    fill={isFocus ? "#D16B74" : isSource ? "#5B7CFA" : node.color}
                  />
                  <text
                    x={node.x - NODE_W / 2 + 12}
                    y={node.y - 4}
                    fill="#F4F6FA"
                    fontSize="11.2"
                    fontWeight="600"
                  >
                    {node.label}
                  </text>
                  <text
                    x={node.x - NODE_W / 2 + 12}
                    y={node.y + 12}
                    fill="#8E98AB"
                    fontSize="9.2"
                  >
                    {node.sublabel}
                  </text>
                </g>
              )
            })}
          </g>
        </svg>
        </div>

        {inspectorOpen && (
          <aside className="flex w-[305px] shrink-0 flex-col gap-3 overflow-y-auto border-l border-white/[0.06] bg-[#1A2131] p-3.5">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#85A5C8] uppercase">
                <Activity className="h-[13.5px] w-[13.5px]" />
                <span>Attack Story &amp; Telemetry</span>
              </div>
              <button
                type="button"
                aria-label="Close details sidebar"
                onClick={() => setInspectorOpen(false)}
                className="rounded p-1 text-[#838C9E] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-[13.5px] w-[13.5px]" />
              </button>
            </div>

            <div className="rounded-[5px] border border-white/[0.05] bg-[#212735] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-1.5 py-[1px] text-[10.5px] font-medium text-[#D16B74]">
                  Step {currentStep.step}/{scenario.steps.length}
                </span>
                <span className="font-mono text-[10.5px] text-[#7D9BFF]">{currentStep.technique}</span>
              </div>
              <div className="mt-2 text-[13.5px] font-medium text-[#F4F6FA]">{currentStep.title}</div>
              <p className="mt-1.5 text-[11.5px] leading-[1.5] text-[#BCC3D1]">
                {currentStep.narrative}
              </p>
            </div>

            <div className="rounded-[5px] border border-white/[0.05] bg-[#212735] p-3">
              <div className="mb-2 text-[10.5px] font-semibold tracking-[0.06em] text-[#838C9E] uppercase">
                Kill-Chain Steps
              </div>
              <div className="space-y-1.5">
                {scenario.steps.map((st, idx) => {
                  const active = idx === safeStepIdx
                  const past = idx < safeStepIdx
                  return (
                    <button
                      key={st.step}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false)
                        setStepIdx(idx)
                      }}
                      className={`flex w-full items-center gap-2 rounded-[4px] border px-2 py-1.5 text-left text-[11.5px] transition-colors ${
                        active
                          ? "border-[#D16B74]/60 bg-[#2B1E2A] text-white"
                          : past
                            ? "border-[#3B5BFE]/35 bg-[#1C2743] text-[#DCE4FA]"
                            : "border-white/[0.04] bg-[#161C2A] text-[#8D96A8] hover:text-white"
                      }`}
                    >
                      <span
                        className={`flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                          active
                            ? "bg-[#D16B74] text-white"
                            : past
                              ? "bg-[#3B5BFE] text-white"
                              : "bg-[#242D42] text-[#8D96A8]"
                        }`}
                      >
                        {st.step}
                      </span>
                      <span className="truncate font-medium">{st.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="rounded-[5px] border border-white/[0.05] bg-[#212735] p-3">
              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-[#85A5C8] uppercase">
                <ShieldAlert className="h-[13px] w-[13px]" />
                <span>{selectedNode ? "Selected Node" : "Active Target Node"}</span>
              </div>
              <div className="mt-2 text-[13.5px] font-medium text-[#F4F6FA]">
                {activeInspectorNode.label}
              </div>
              <div className="text-[11px] text-[#98A0B2]">{activeInspectorNode.sublabel}</div>

              <div className="mt-2.5 border-t border-white/[0.05] pt-2">
                <div className="text-[10.5px] text-[#838C9E]">
                  Connected Pivot Vectors ({connectedEdges.length})
                </div>
                <div className="mt-1.5 space-y-1">
                  {connectedEdges.map((ce) => (
                    <div
                      key={ce.id}
                      className="truncate rounded-[3px] bg-[#161C2A] px-2 py-1 text-[10.5px] text-[#CBD3E3]"
                    >
                      {ce.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Compact Bottom Attack Story Strip */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/[0.05] bg-[#1C2333] px-4 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="shrink-0 rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-2 py-0.5 text-[11px] font-medium text-[#D16B74]">
            Step {currentStep.step}/{scenario.steps.length} · {currentStep.technique}
          </span>
          <span className="truncate text-[12.5px] font-medium text-[#F4F6FA]">
            {currentStep.title}:
          </span>
          <span className="truncate text-[12px] text-[#98A0B2]">{currentStep.narrative}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {scenario.steps.map((st, idx) => {
            const active = idx === safeStepIdx
            const past = idx < safeStepIdx
            return (
              <button
                key={st.step}
                type="button"
                title={st.title}
                onClick={() => {
                  setIsPlaying(false)
                  setStepIdx(idx)
                }}
                className={`h-[24px] min-w-[26px] rounded-[4px] border px-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[#D16B74] bg-[#D16B74] text-white"
                    : past
                      ? "border-[#3B5BFE]/50 bg-[#23325A] text-[#DCE4FA]"
                      : "border-white/[0.06] bg-[#161C2A] text-[#838C9E] hover:text-white"
                }`}
              >
                {st.step}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
