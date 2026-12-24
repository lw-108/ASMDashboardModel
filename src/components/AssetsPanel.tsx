import { useEffect, useMemo, useState } from "react"
import { Download, Search, X, ZoomIn, ZoomOut } from "lucide-react"
import { ASM_SERVICES, type AsmServiceRecord, type AsmServiceScreenshot } from "@/data/asmData"
import { AssetFullDetail } from "@/components/AssetFullDetail"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { TechIcon } from "@/components/TechIcon"
import {
  DEFAULT_ACTIVE_FILTERS,
  UnifiedCascadeFilter,
  type ActiveFilterMap,
  type FilterNode,
} from "@/components/UnifiedCascadeFilter"

const ASSET_SUB_TABS = [
  "Services",
  "Technologies",
  "IPs",
  "Ports",
  "Hosts",
  "Domains",
  "Status codes",
  "Titles",
  "Web servers",
  "TLS",
  "DNS",
  "Screenshots",
] as const

type AssetSubTab = (typeof ASSET_SUB_TABS)[number]

function RiskBadge({ risk }: { risk: AsmServiceRecord["riskLevel"] }) {
  const cls =
    risk === "Critical"
      ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
      : risk === "High"
        ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
        : risk === "Medium"
          ? "border-[#2D3D6B] bg-[#182342] text-[#7D9BFF]"
          : "border-[#1C3554] bg-[#132238] text-[#4C92D4]"
  return (
    <span className={`inline-flex items-center rounded-[4px] border px-2 py-[1.5px] text-[11px] font-medium ${cls}`}>
      Risk: {risk}
    </span>
  )
}

function StatusCodePill({ code }: { code: number }) {
  const cls =
    code >= 500
      ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
      : code >= 400
        ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
        : code >= 300
          ? "border-[#2D3D6B] bg-[#182342] text-[#7D9BFF]"
          : "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-[1px] text-[10.5px] font-semibold tabular-nums ${cls}`}>
      {code}
    </span>
  )
}

function ScreenshotThumbnail({
  shot,
  onClick,
}: {
  shot?: AsmServiceScreenshot
  onClick?: () => void
}) {
  if (!shot) {
    return (
      <div className="flex h-[60px] w-[108px] items-center justify-center rounded-[5px] border border-white/[0.06] bg-[#161C2A] text-[12px] text-[#6E788E]">
        —
      </div>
    )
  }

  const isLight = shot.theme === "light"
  const isConsole = shot.theme === "console"

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
      title="Click to zoom in screenshot"
      className={`group relative flex h-[60px] w-[108px] cursor-zoom-in flex-col overflow-hidden rounded-[5px] border border-white/[0.1] text-left transition-all duration-150 hover:scale-[1.06] hover:border-[#5B7CFA] hover:shadow-lg ${
        isLight ? "bg-[#E7EBF2]" : isConsole ? "bg-[#101521]" : "bg-[#1B2232]"
      }`}
    >
      <span className="pointer-events-none absolute right-1 bottom-1 z-10 flex h-[16px] w-[16px] items-center justify-center rounded-[3px] bg-[#0D1323]/80 text-[#F4F6FA] opacity-0 transition-opacity group-hover:opacity-100">
        <ZoomIn className="h-[10px] w-[10px]" />
      </span>
      {/* Mini Browser Chrome */}
      <div
        className={`flex h-[13px] items-center gap-1 px-1.5 ${
          isLight ? "bg-[#D5DCE8]" : "bg-[#131826]"
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#D16B74]/80" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#E0975C]/80" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#4CD4A9]/80" />
        <span
          className={`ml-1 truncate text-[7px] ${
            isLight ? "text-[#4D576B]" : "text-[#7B8498]"
          }`}
        >
          {shot.urlBar}
        </span>
      </div>

      {/* Mini Page Preview */}
      <div className="flex flex-1 flex-col items-center justify-center px-2 text-center">
        <div
          className={`text-[11px] font-semibold tracking-tight ${
            isLight ? "text-[#1E2534]" : isConsole ? "text-[#7D9BFF]" : "text-[#F2F5FA]"
          }`}
        >
          {shot.title}
        </div>
        <div
          className={`mt-0.5 truncate max-w-[108px] text-[7.5px] ${
            isLight ? "text-[#58637A]" : "text-[#8E98AB]"
          }`}
        >
          {shot.brand}
        </div>
        <div className="mt-1.5 flex gap-1">
          <span
            className={`h-[3px] w-7 rounded-full ${
              isLight ? "bg-[#364EE4]/60" : "bg-[#5B7CFA]/70"
            }`}
          />
          <span
            className={`h-[3px] w-4 rounded-full ${
              isLight ? "bg-[#9AA5BA]" : "bg-[#353D52]"
            }`}
          />
        </div>
      </div>
    </button>
  )
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function AssetsPanel() {
  const [activeTab, setActiveTab] = useState<AssetSubTab>("Services")
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<ActiveFilterMap>(DEFAULT_ACTIVE_FILTERS)
  const [selectedAsset, setSelectedAsset] = useState<AsmServiceRecord | null>(null)
  const [fullPageAsset, setFullPageAsset] = useState<AsmServiceRecord | null>(null)
  const [lightboxShot, setLightboxShot] = useState<AsmServiceRecord | null>(null)
  const [shotZoom, setShotZoom] = useState<number>(1)

  useEffect(() => {
    if (!lightboxShot && !selectedAsset) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (lightboxShot) {
        setLightboxShot(null)
      } else {
        setSelectedAsset(null)
      }
    }
    window.addEventListener("keydown", handleEsc)
    return () => window.removeEventListener("keydown", handleEsc)
  }, [lightboxShot, selectedAsset])

  const openScreenshotDialog = (record: AsmServiceRecord) => {
    if (!record.screenshot) return
    setShotZoom(1)
    setLightboxShot(record)
  }

  const handleSelectFilterLeaf = (filterKey: string, value: string) => {
    setFilters((prev) => {
      if (filterKey === "shadowOnly") {
        return { ...prev, shadowOnly: !prev.shadowOnly }
      }
      if (filterKey === "sortBy") {
        return { ...prev, sortBy: value as ActiveFilterMap["sortBy"] }
      }
      const key = filterKey as Exclude<keyof ActiveFilterMap, "shadowOnly" | "sortBy">
      return {
        ...prev,
        [key]: prev[key] === value ? null : value,
      }
    })
  }

  const filterTree = useMemo<FilterNode[]>(() => {
    const count = (fn: (s: AsmServiceRecord) => boolean) => ASM_SERVICES.filter(fn).length
    const allTechs = Array.from(new Set(ASM_SERVICES.flatMap((s) => s.technologies))).sort()
    const webGateways = allTechs.filter((t) =>
      /(Nginx|OpenResty|Apache|Cloudflare|Kong|Envoy|IIS|Jetty|Fastly)/i.test(t)
    )
    const dbStores = allTechs.filter((t) => /(PostgreSQL|Redis|S3)/i.test(t))
    const appsFrameworks = allTechs.filter(
      (t) => !webGateways.includes(t) && !dbStores.includes(t)
    )

    return [
      {
        id: "cat-risk",
        label: "Risk & Posture",
        children: [
          {
            id: "sub-risk-sev",
            label: "Risk Severity",
            children: (["Critical", "High", "Medium", "Low"] as const).map((lvl) => ({
              id: `risk-${lvl}`,
              label: `Risk: ${lvl}`,
              count: count((s) => s.riskLevel === lvl),
              filterKey: "risk",
              value: lvl,
            })),
          },
          {
            id: "sub-ownership",
            label: "Asset Ownership",
            children: [
              {
                id: "own-shadow",
                label: "Shadow IT Only",
                count: count((s) => Boolean(s.shadowIt)),
                filterKey: "shadowOnly",
                value: "true",
              },
            ],
          },
          {
            id: "sub-source",
            label: "Discovery Source",
            children: [
              {
                id: "src-probed",
                label: "Probed Only",
                count: count((s) => s.dataSource === "Probed"),
                filterKey: "dataSource",
                value: "Probed",
              },
              {
                id: "src-search",
                label: "Search Data Only",
                count: count((s) => s.dataSource === "Search data"),
                filterKey: "dataSource",
                value: "Search data",
              },
            ],
          },
        ],
      },
      {
        id: "cat-network",
        label: "Network & Ports",
        children: [
          {
            id: "sub-port-group",
            label: "Port Group",
            children: [
              {
                id: "pg-web",
                label: "Web & App Ports",
                children: [80, 443, 3000, 8080, 9090].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
              {
                id: "pg-db",
                label: "Database & Cache",
                children: [5432, 6379].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
              {
                id: "pg-remote",
                label: "Remote & VPN",
                children: [22, 1194, 3389].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
              {
                id: "pg-infra",
                label: "Infra & Mail",
                children: [587, 6443, 7547].map((p) => ({
                  id: `port-${p}`,
                  label: `Port :${p}`,
                  count: count((s) => s.port === p),
                  filterKey: "port",
                  value: String(p),
                })),
              },
            ],
          },
          {
            id: "sub-dns",
            label: "DNS Record Type",
            children: (["A", "AAAA", "CNAME", "MX"] as const).map((rec) => ({
              id: `dns-${rec}`,
              label: `${rec} Record`,
              count: count((s) => s.dnsType === rec),
              filterKey: "dnsType",
              value: rec,
            })),
          },
          {
            id: "sub-domain",
            label: "Root Domain Scope",
            children: ["acme-fin.com", "paybridge-eu.io", "acme-sandbox-dev.net"].map((dom) => ({
              id: `dom-${dom}`,
              label: dom,
              count: count((s) => s.domain === dom),
              filterKey: "domain",
              value: dom,
            })),
          },
        ],
      },
      {
        id: "cat-tech",
        label: "Web & Technologies",
        children: [
          {
            id: "sub-tech-web",
            label: "Web Servers & Gateways",
            children: webGateways.map((t) => ({
              id: `tech-${t}`,
              label: t,
              count: count((s) => s.technologies.includes(t)),
              filterKey: "tech",
              value: t,
            })),
          },
          {
            id: "sub-tech-apps",
            label: "Apps & Frameworks",
            children: appsFrameworks.map((t) => ({
              id: `tech-${t}`,
              label: t,
              count: count((s) => s.technologies.includes(t)),
              filterKey: "tech",
              value: t,
            })),
          },
          {
            id: "sub-tech-db",
            label: "Databases & Storage",
            children: dbStores.map((t) => ({
              id: `tech-${t}`,
              label: t,
              count: count((s) => s.technologies.includes(t)),
              filterKey: "tech",
              value: t,
            })),
          },
          {
            id: "sub-http",
            label: "HTTP Status Codes",
            children: [200, 302, 401, 403, 502].map((code) => ({
              id: `http-${code}`,
              label: `HTTP ${code}`,
              count: count((s) => s.statusCode === code),
              filterKey: "statusCode",
              value: String(code),
            })),
          },
        ],
      },
      {
        id: "cat-tls",
        label: "TLS & Certificates",
        children: [
          {
            id: "sub-cert-win",
            label: "Validity Window",
            children: [
              {
                id: "cert-valid",
                label: "Valid SSL (≥ 30d)",
                count: count((s) => Boolean(s.certificate && s.certificate.daysLeft >= 30)),
                filterKey: "certWindow",
                value: "Valid",
              },
              {
                id: "cert-expiring",
                label: "Expiring (< 30d)",
                count: count((s) => Boolean(s.certificate && s.certificate.daysLeft < 30)),
                filterKey: "certWindow",
                value: "Expiring",
              },
              {
                id: "cert-crit",
                label: "Critical (< 14d)",
                count: count((s) => Boolean(s.certificate && s.certificate.daysLeft < 14)),
                filterKey: "certWindow",
                value: "Critical",
              },
              {
                id: "cert-none",
                label: "No Certificate",
                count: count((s) => !s.certificate),
                filterKey: "certWindow",
                value: "None",
              },
            ],
          },
          {
            id: "sub-tls-ver",
            label: "TLS Protocol",
            children: ["TLS 1.3", "TLS 1.2", "TLS 1.1"].map((v) => ({
              id: `tls-${v}`,
              label: v === "TLS 1.1" ? "TLS 1.1 (Weak)" : v,
              count: count((s) => s.certificate?.tlsVersion === v),
              filterKey: "tlsVersion",
              value: v,
            })),
          },
          {
            id: "sub-ca",
            label: "Certificate Authority",
            children: ["Let's Encrypt", "DigiCert", "Google Trust Services", "Amazon", "Sectigo"].map(
              (ca) => ({
                id: `ca-${ca}`,
                label: ca,
                count: count((s) => Boolean(s.certificate?.issuer.includes(ca))),
                filterKey: "certIssuer",
                value: ca,
              })
            ),
          },
        ],
      },
      {
        id: "cat-shot",
        label: "Screenshots & UI",
        children: [
          {
            id: "sub-shot-avail",
            label: "Capture State",
            children: [
              {
                id: "shot-with",
                label: "With Screenshot",
                count: count((s) => Boolean(s.screenshot)),
                filterKey: "screenshot",
                value: "With",
              },
              {
                id: "shot-without",
                label: "Without Screenshot",
                count: count((s) => !s.screenshot),
                filterKey: "screenshot",
                value: "Without",
              },
            ],
          },
          {
            id: "sub-shot-theme",
            label: "Captured UI Theme",
            children: (
              [
                { val: "light", label: "Light Portal" },
                { val: "dark", label: "Dark Interface" },
                { val: "console", label: "Console / API" },
              ] as const
            ).map((t) => ({
              id: `theme-${t.val}`,
              label: t.label,
              count: count((s) => s.screenshot?.theme === t.val),
              filterKey: "shotTheme",
              value: t.val,
            })),
          },
        ],
      },
      {
        id: "cat-sort",
        label: "Sort Order",
        children: [
          {
            id: "sub-sort-host",
            label: "By Hostname",
            children: [
              { id: "sort-az", label: "Host A to Z", filterKey: "sortBy", value: "HostAZ" },
              { id: "sort-za", label: "Host Z to A", filterKey: "sortBy", value: "HostZA" },
            ],
          },
          {
            id: "sub-sort-prio",
            label: "By Risk & Time",
            children: [
              { id: "sort-risk", label: "Highest Risk First", filterKey: "sortBy", value: "Risk" },
              { id: "sort-time", label: "Newest First", filterKey: "sortBy", value: "Time" },
            ],
          },
        ],
      },
    ]
  }, [])

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase()
    const riskRank = { Critical: 0, High: 1, Medium: 2, Low: 3 }

    const list = ASM_SERVICES.filter((s) => {
      if (filters.risk && s.riskLevel !== filters.risk) return false
      if (filters.shadowOnly && !s.shadowIt) return false
      if (filters.dataSource && s.dataSource !== filters.dataSource) return false
      if (filters.port && String(s.port) !== filters.port) return false
      if (filters.dnsType && s.dnsType !== filters.dnsType) return false
      if (filters.domain && s.domain !== filters.domain) return false
      if (filters.tech && !s.technologies.includes(filters.tech)) return false
      if (filters.statusCode && String(s.statusCode ?? "") !== filters.statusCode) return false
      if (filters.certWindow === "Valid" && (!s.certificate || s.certificate.daysLeft < 30)) return false
      if (filters.certWindow === "Expiring" && (!s.certificate || s.certificate.daysLeft >= 30)) return false
      if (filters.certWindow === "Critical" && (!s.certificate || s.certificate.daysLeft >= 14)) return false
      if (filters.certWindow === "None" && s.certificate) return false
      if (filters.tlsVersion && s.certificate?.tlsVersion !== filters.tlsVersion) return false
      if (filters.certIssuer && !s.certificate?.issuer.includes(filters.certIssuer)) return false
      if (filters.screenshot === "With" && !s.screenshot) return false
      if (filters.screenshot === "Without" && s.screenshot) return false
      if (filters.shotTheme && s.screenshot?.theme !== filters.shotTheme) return false
      if (!q) return true
      return (
        `${s.host}:${s.port}`.toLowerCase().includes(q) ||
        s.ip.toLowerCase().includes(q) ||
        (s.title ?? "").toLowerCase().includes(q) ||
        s.technologies.some((t) => t.toLowerCase().includes(q)) ||
        (s.certificate?.subject ?? "").toLowerCase().includes(q) ||
        s.dnsValue.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (filters.sortBy === "HostAZ") return `${a.host}:${a.port}`.localeCompare(`${b.host}:${b.port}`)
      if (filters.sortBy === "HostZA") return `${b.host}:${b.port}`.localeCompare(`${a.host}:${a.port}`)
      if (filters.sortBy === "Risk") return riskRank[a.riskLevel] - riskRank[b.riskLevel]
      return b.time.localeCompare(a.time)
    })
  }, [search, filters])

  const handleExport = (format: "csv" | "xlsx") => {
    const header = ["Service", "IP", "Risk", "Status", "DNS Type", "DNS Value", "Technologies", "Certificate", "Time"]
    const rows = filteredServices.map((s) => [
      `${s.host}:${s.port}`,
      s.ip,
      s.riskLevel,
      s.statusCode ?? "",
      s.dnsType,
      s.dnsValue,
      s.technologies.join("; "),
      s.certificate ? `SSL ${s.certificate.daysLeft}d (${s.certificate.issuer})` : "",
      s.time,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n")
    downloadFile(
      csv,
      `asm-assets-services.${format === "csv" ? "csv" : "xls"}`,
      format === "csv" ? "text/csv;charset=utf-8;" : "application/vnd.ms-excel"
    )
  }

  const drillIntoServices = (term: string) => {
    setSearch(term)
    setActiveTab("Services")
  }

  const serviceColumns: DataTableColumn<AsmServiceRecord>[] = [
    {
      key: "service",
      header: "Service",
      headerClassName: "text-left",
      render: (row) => (
        <div className="min-w-[230px] max-w-[300px] space-y-1.5">
          {/* Top identity row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13px] font-semibold text-foreground">
              {row.host}:{row.port}
            </span>
            {row.statusCode && <StatusCodePill code={row.statusCode} />}
            {row.shadowIt && (
              <span className="rounded-full border border-red-500/40 bg-red-500/12 px-1.5 py-[1px] text-[10px] font-medium text-red-600 dark:text-red-400">
                Shadow IT
              </span>
            )}
          </div>

          {row.title && (
            <div className="truncate text-[11px] text-muted-foreground" title={row.title}>
              {row.title}
            </div>
          )}

          {/* Neat wrap of metadata chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] font-mono text-[10.5px] font-medium text-foreground">
              {row.ip}
            </span>
            <RiskBadge risk={row.riskLevel} />
            <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] font-mono text-[10px] font-medium text-foreground">
              {row.protocol}
            </span>
            {row.bannerChip &&
              row.bannerChip.toLowerCase() !== row.dataSource.toLowerCase() && (
                <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] text-[10px] font-medium text-muted-foreground">
                  {row.bannerChip}
                </span>
              )}
            <span className="rounded-[4px] border border-border bg-card px-1.5 py-[1px] text-[10px] font-medium text-muted-foreground">
              {row.dataSource}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "dns",
      header: "DNS",
      headerClassName: "text-left w-[152px] max-w-[152px]",
      cellClassName: "w-[152px] max-w-[152px]",
      render: (row) => {
        // Vary DNS record chips realistically per service instead of repeating all 4 on every row
        const records: Array<{ type: string; value: string }> = [
          { type: row.dnsType, value: row.dnsValue },
        ]
        const hash = row.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
        const isMailHost = row.host.startsWith("mx") || row.host.includes("mail") || row.dnsType === "MX"
        const isRootOrPrimary = row.port === 443 && hash % 3 === 0

        if (row.dnsType !== "A" && hash % 2 === 0) {
          records.push({ type: "A", value: row.ip })
        }
        if (isMailHost || (isRootOrPrimary && hash % 2 === 0)) {
          records.push({
            type: "MX",
            value: `${row.domain.replace(/\./g, "-")}.mail.protection.outlook.com`,
          })
        }
        if (isRootOrPrimary) {
          records.push({ type: "NS", value: "ns31.domaincontrol.com" })
        }
        if (hash % 4 === 1) {
          records.push({ type: "TXT", value: `google-site-verifi...${row.domain}` })
        }

        return (
          <div className="space-y-1.5">
            {records.map((rec, idx) => (
              <div
                key={`${rec.type}-${idx}`}
                className="flex items-center gap-1.5"
                title={`${rec.type} ${rec.value}`}
              >
                <span className="inline-flex h-[18px] min-w-[32px] shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 px-1.5 text-[9.5px] font-semibold tracking-wide text-foreground">
                  {rec.type}
                </span>
                <span className="max-w-[100px] truncate font-mono text-[11px] text-foreground/90">
                  {rec.value}
                </span>
              </div>
            ))}
          </div>
        )
      },
    },
    {
      key: "screenshot",
      header: "Screenshot",
      headerClassName: "w-[150px]",
      cellClassName: "w-[150px]",
      render: (row) => (
        <ScreenshotThumbnail
          shot={row.screenshot}
          onClick={() => openScreenshotDialog(row)}
        />
      ),
    },
    {
      key: "technologies",
      header: "Technologies",
      render: (row) =>
        row.technologies.length > 0 ? (
          <div className="flex min-w-[140px] max-w-[230px] flex-wrap items-center gap-1.5">
            {row.technologies.map((tech) => (
              <button
                key={tech}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setSearch(tech)
                }}
                className="inline-flex h-[22px] items-center gap-1.5 rounded-[4px] border border-border bg-card px-2 text-[10.5px] font-medium whitespace-nowrap text-foreground transition-colors hover:border-primary/60 hover:bg-accent"
              >
                <TechIcon name={tech} className="h-3 w-3 shrink-0" />
                <span>{tech}</span>
              </button>
            ))}
          </div>
        ) : (
          <span className="text-[12px] text-muted-foreground">—</span>
        ),
    },
    {
      key: "certificate",
      header: "Certificate",
      render: (row) =>
        row.certificate ? (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full border px-1.5 py-[1px] text-[10px] font-medium ${
                  row.certificate.daysLeft < 30
                    ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
                    : "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
                }`}
              >
                SSL {row.certificate.daysLeft}d
              </span>
              <span className="text-[10px] text-[#838C9E]">{row.certificate.tlsVersion}</span>
            </div>
            <div className="max-w-[165px] truncate text-[10.5px] text-[#98A0B2]">
              {row.certificate.issuer}
            </div>
            <span className="inline-block max-w-[165px] truncate rounded-[3px] border border-white/[0.07] bg-[#161C2A] px-1.5 py-[1px] text-[10px] text-[#CBD2DF]">
              {row.certificate.subject}
            </span>
          </div>
        ) : (
          <span className="text-[12px] text-[#6E788E]">—</span>
        ),
    },
    {
      key: "time",
      header: "Time",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap text-[11.5px] text-[#BCC3D1]",
      render: (row) => row.time,
    },
  ]

  /* Aggregations for all 11 assessment sub-tabs */
  const techCounts = useMemo(() => {
    const map = new Map<string, { count: number; critical: number; hosts: Set<string> }>()
    ASM_SERVICES.forEach((s) => {
      s.technologies.forEach((t) => {
        const cur = map.get(t) ?? { count: 0, critical: 0, hosts: new Set<string>() }
        cur.count += 1
        if (s.riskLevel === "Critical" || s.riskLevel === "High") cur.critical += 1
        cur.hosts.add(s.host)
        map.set(t, cur)
      })
    })
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count)
  }, [])

  const ipGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.ip) ?? []
      list.push(s)
      map.set(s.ip, list)
    })
    return Array.from(map.entries())
  }, [])

  const portGroups = useMemo(() => {
    const map = new Map<number, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.port) ?? []
      list.push(s)
      map.set(s.port, list)
    })
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length)
  }, [])

  const hostGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.host) ?? []
      list.push(s)
      map.set(s.host, list)
    })
    return Array.from(map.entries())
  }, [])

  const domainGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      const list = map.get(s.domain) ?? []
      list.push(s)
      map.set(s.domain, list)
    })
    return Array.from(map.entries())
  }, [])

  const statusGroups = useMemo(() => {
    const map = new Map<number, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      if (s.statusCode) {
        const list = map.get(s.statusCode) ?? []
        list.push(s)
        map.set(s.statusCode, list)
      }
    })
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [])

  const webServerGroups = useMemo(() => {
    const map = new Map<string, AsmServiceRecord[]>()
    ASM_SERVICES.forEach((s) => {
      if (s.webServer) {
        const list = map.get(s.webServer) ?? []
        list.push(s)
        map.set(s.webServer, list)
      }
    })
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length)
  }, [])

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {fullPageAsset ? (
        <AssetFullDetail
          asset={fullPageAsset}
          onBack={() => setFullPageAsset(null)}
          onOpenScreenshot={openScreenshotDialog}
        />
      ) : (
        <>
      {/* Pinned Header + Export Buttons */}
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">
            Assets &amp; Services Assessment
          </h1>
          <p className="mt-1 text-[12.5px] text-[#98A0B2]">
            Probed services, DNS resolution, live web screenshots, technology stacks, TLS certificates, and discovery timestamps
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] transition-colors hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport("xlsx")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] transition-colors hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            XLSX
          </button>
        </div>
      </div>

      {/* Pinned Assessment Element Sub-Tabs */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-[22px] gap-y-2 border-b border-white/[0.06] pb-1">
        {ASSET_SUB_TABS.map((tab) => {
          const active = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`relative pb-[9px] text-[13.5px] transition-colors ${
                active
                  ? "font-medium text-[#F4F6FA]"
                  : "font-normal text-[#9099AC] hover:text-[#D1D7E4]"
              }`}
            >
              {tab}
              {active && (
                <span className="absolute right-0 bottom-[-1px] left-0 h-[2px] rounded-full bg-[#85A5C8]" />
              )}
            </button>
          )
        })}
      </div>

      {/* SERVICES TAB (Main 6-column Assessment Table) */}
      {activeTab === "Services" && (
        <>
          {/* Unified Search + Deep Cascading Filter Dropdown */}
          <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:max-w-[290px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search services, hosts, IPs, tech..."
                className="w-full rounded-[5px] border border-white/[0.08] bg-[#212735] py-[6px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
              />
            </div>

            <UnifiedCascadeFilter
              tree={filterTree}
              filters={filters}
              onSelectLeaf={handleSelectFilterLeaf}
              onReset={() => setFilters(DEFAULT_ACTIVE_FILTERS)}
            />
          </div>

          <DataTable
            key={`${search}-${JSON.stringify(filters)}`}
            data={filteredServices}
            columns={serviceColumns}
            getRowKey={(row) => row.id}
            onRowClick={(row) => setSelectedAsset(row)}
          />
        </>
      )}

      {/* TECHNOLOGIES TAB */}
      {activeTab === "Technologies" && (
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {techCounts.map(([tech, info]) => (
              <button
                key={tech}
                type="button"
                onClick={() => drillIntoServices(tech)}
                className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4 text-left transition-colors hover:border-[#85A5C8]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-medium text-[#F4F6FA]">{tech}</span>
                  <span className="rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[11px] text-[#4C92D4]">
                    {info.count} services
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-[12px] text-[#98A0B2]">
                  <span>{info.hosts.size} unique hosts</span>
                  <span className={info.critical > 0 ? "text-[#D16B74]" : "text-[#838C9E]"}>
                    {info.critical} Critical/High
                  </span>
                </div>
                <div className="mt-3 h-[3px] w-full rounded-full bg-gradient-to-r from-[#1E2D4C] via-[#4458B8] to-[#B56183]" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* IPs TAB */}
      {activeTab === "IPs" && (
        <DataTable
          data={ipGroups}
          getRowKey={([ip]) => ip}
          onRowClick={([ip]) => drillIntoServices(ip)}
          columns={[
            {
              key: "ip",
              header: "IP Address",
              cellClassName: "font-mono text-[12.5px] font-medium text-[#85A5C8]",
              render: ([ip]) => ip,
            },
            {
              key: "ports",
              header: "Exposed Ports",
              cellClassName: "text-[12.5px] text-[#EEF1F7]",
              render: ([, recs]) => recs.map((r) => r.port).join(", "),
            },
            {
              key: "hosts",
              header: "Mapped Hosts",
              cellClassName: "text-[12.5px] text-[#BCC3D1]",
              render: ([, recs]) => Array.from(new Set(recs.map((r) => r.host))).join(", "),
            },
            {
              key: "risk",
              header: "Highest Risk",
              render: ([, recs]) => <RiskBadge risk={recs[0].riskLevel} />,
            },
            {
              key: "time",
              header: "Last Probed",
              headerClassName: "text-right",
              cellClassName: "text-right text-[12px] text-[#98A0B2]",
              render: ([, recs]) => recs[0].time,
            },
          ]}
        />
      )}

      {/* PORTS TAB */}
      {activeTab === "Ports" && (
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {portGroups.map(([port, recs]) => (
              <button
                key={port}
                type="button"
                onClick={() => drillIntoServices(`:${port}`)}
                className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4 text-left hover:border-[#85A5C8]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[18px] font-semibold text-[#F4F6FA]">Port {port}</span>
                  <span className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[11px] text-[#85A5C8]">
                    {recs.length} services
                  </span>
                </div>
                <div className="mt-1.5 text-[12px] text-[#98A0B2]">{recs[0].protocol}</div>
                <div className="mt-2 truncate text-[11px] text-[#7B8498]">
                  e.g. {recs[0].host}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* HOSTS TAB */}
      {activeTab === "Hosts" && (
        <DataTable
          data={hostGroups}
          getRowKey={([host]) => host}
          onRowClick={([host]) => drillIntoServices(host)}
          columns={[
            {
              key: "host",
              header: "Hostname",
              cellClassName: "text-[12.5px] font-medium text-[#F4F6FA]",
              render: ([host]) => host,
            },
            {
              key: "ip",
              header: "IP",
              cellClassName: "font-mono text-[12.5px] text-[#BCC3D1]",
              render: ([, recs]) => recs[0].ip,
            },
            {
              key: "ports",
              header: "Services / Ports",
              cellClassName: "text-[12.5px] text-[#85A5C8]",
              render: ([, recs]) => recs.map((r) => r.port).join(", "),
            },
            {
              key: "tech",
              header: "Technologies",
              cellClassName: "text-[12.5px] text-[#98A0B2]",
              render: ([, recs]) =>
                Array.from(new Set(recs.flatMap((r) => r.technologies))).join(", ") || "—",
            },
            {
              key: "risk",
              header: "Risk",
              render: ([, recs]) => <RiskBadge risk={recs[0].riskLevel} />,
            },
          ]}
        />
      )}

      {/* DOMAINS TAB */}
      {activeTab === "Domains" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {domainGroups.map(([domain, recs]) => (
            <button
              key={domain}
              type="button"
              onClick={() => drillIntoServices(domain)}
              className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-5 text-left hover:border-[#85A5C8]"
            >
              <div className="text-[17px] font-medium text-[#F4F6FA]">{domain}</div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[12px] text-[#98A0B2]">
                <div>Services: <strong className="text-[#EEF1F7]">{recs.length}</strong></div>
                <div>Unique Hosts: <strong className="text-[#EEF1F7]">{new Set(recs.map((r) => r.host)).size}</strong></div>
                <div>Critical: <strong className="text-[#D16B74]">{recs.filter((r) => r.riskLevel === "Critical").length}</strong></div>
                <div>TLS Certs: <strong className="text-[#4CD4A9]">{recs.filter((r) => r.certificate).length}</strong></div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* STATUS CODES TAB */}
      {activeTab === "Status codes" && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {statusGroups.map(([code, recs]) => (
            <div key={code} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
              <div className="flex items-center justify-between">
                <StatusCodePill code={code} />
                <span className="text-[12px] text-[#98A0B2]">{recs.length} endpoints</span>
              </div>
              <div className="mt-3 space-y-1 text-[11.5px] text-[#BCC3D1]">
                {recs.slice(0, 3).map((r) => (
                  <div key={r.id} className="truncate">{r.host}:{r.port}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TITLES TAB */}
      {activeTab === "Titles" && (
        <DataTable
          data={ASM_SERVICES.filter((s) => s.title)}
          getRowKey={(s) => s.id}
          onRowClick={(s) => drillIntoServices(s.host)}
          columns={[
            {
              key: "title",
              header: "HTTP Page Title",
              cellClassName: "text-[12.5px] font-medium text-[#F4F6FA]",
              render: (s) => s.title,
            },
            {
              key: "service",
              header: "Service",
              cellClassName: "text-[12.5px] text-[#85A5C8]",
              render: (s) => `${s.host}:${s.port}`,
            },
            {
              key: "status",
              header: "Status",
              render: (s) => (s.statusCode ? <StatusCodePill code={s.statusCode} /> : "—"),
            },
            {
              key: "risk",
              header: "Risk",
              render: (s) => <RiskBadge risk={s.riskLevel} />,
            },
          ]}
        />
      )}

      {/* WEB SERVERS TAB */}
      {activeTab === "Web servers" && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {webServerGroups.map(([srv, recs]) => (
            <div key={srv} className="rounded-[6px] border border-white/[0.04] bg-[#212735] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium text-[#F4F6FA]">{srv}</span>
                <span className="rounded-[3px] bg-[#161C2A] px-2 py-0.5 text-[11px] text-[#4C92D4]">
                  {recs.length} instances
                </span>
              </div>
              <div className="mt-2.5 space-y-1 text-[11.5px] text-[#98A0B2]">
                {recs.map((r) => (
                  <div key={r.id} className="truncate">{r.host}:{r.port}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TLS TAB */}
      {activeTab === "TLS" && (
        <DataTable
          data={ASM_SERVICES.filter((s) => s.certificate)}
          getRowKey={(s) => s.id}
          onRowClick={(s) => drillIntoServices(s.host)}
          columns={[
            {
              key: "subject",
              header: "Subject / SAN",
              cellClassName: "text-[12.5px] font-medium text-[#F4F6FA]",
              render: (s) => s.certificate!.subject,
            },
            {
              key: "issuer",
              header: "Issuer",
              cellClassName: "text-[12.5px] text-[#BCC3D1]",
              render: (s) => s.certificate!.issuer,
            },
            {
              key: "validity",
              header: "Validity",
              render: (s) => (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    s.certificate!.daysLeft < 30
                      ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
                      : "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
                  }`}
                >
                  SSL {s.certificate!.daysLeft}d
                </span>
              ),
            },
            {
              key: "cipher",
              header: "Protocol & Cipher",
              cellClassName: "text-[11.5px] text-[#98A0B2]",
              render: (s) => `${s.certificate!.tlsVersion} · ${s.certificate!.cipher}`,
            },
            {
              key: "service",
              header: "Service",
              cellClassName: "text-[12.5px] text-[#85A5C8]",
              render: (s) => `${s.host}:${s.port}`,
            },
          ]}
        />
      )}

      {/* DNS TAB */}
      {activeTab === "DNS" && (
        <DataTable
          data={ASM_SERVICES}
          getRowKey={(s) => s.id}
          onRowClick={(s) => drillIntoServices(s.host)}
          columns={[
            {
              key: "record",
              header: "Record",
              render: (s) => (
                <span className="rounded-full border border-white/[0.08] bg-[#161C2A] px-2 py-0.5 text-[11px] font-semibold text-[#85A5C8]">
                  {s.dnsType}
                </span>
              ),
            },
            {
              key: "host",
              header: "Host",
              cellClassName: "text-[12.5px] font-medium text-[#F4F6FA]",
              render: (s) => s.host,
            },
            {
              key: "target",
              header: "Resolved Target",
              cellClassName: "font-mono text-[12.5px] text-[#CBD2DF]",
              render: (s) => s.dnsValue,
            },
            {
              key: "domain",
              header: "Domain",
              cellClassName: "text-[12.5px] text-[#98A0B2]",
              render: (s) => s.domain,
            },
            {
              key: "time",
              header: "Last Verified",
              headerClassName: "text-right",
              cellClassName: "text-right text-[12px] text-[#98A0B2]",
              render: (s) => s.time,
            },
          ]}
        />
      )}

      {/* SCREENSHOTS GALLERY TAB */}
      {activeTab === "Screenshots" && (
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {ASM_SERVICES.filter((s) => s.screenshot).map((s) => (
              <div
                key={s.id}
                onClick={() => openScreenshotDialog(s)}
                className="cursor-zoom-in rounded-[6px] border border-white/[0.05] bg-[#212735] p-3.5 transition-colors hover:border-[#5B7CFA]/50"
              >
                <div className="flex justify-center">
                  <ScreenshotThumbnail shot={s.screenshot} onClick={() => openScreenshotDialog(s)} />
                </div>
                <div className="mt-3 truncate text-[13px] font-medium text-[#F4F6FA]">
                  {s.host}:{s.port}
                </div>
                <div className="mt-0.5 truncate text-[11.5px] text-[#98A0B2]">
                  {s.screenshot!.subtitle}
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <RiskBadge risk={s.riskLevel} />
                  <span className="text-[11px] text-[#838C9E]">{s.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

        </>
      )}

      {/* Asset Right Slide-Over Detail Panel */}
      {selectedAsset && (() => {
        const asset = selectedAsset
        const isHttps = asset.port === 443 || asset.port === 8443 || asset.bannerChip?.toLowerCase().includes("https")
        const webAddress = `${isHttps ? "https" : "http"}://${asset.host}${asset.port === 80 || asset.port === 443 ? "" : `:${asset.port}`}`
        const tlsStatus = !asset.certificate
          ? "None"
          : asset.certificate.daysLeft <= 0
            ? "Expired"
            : asset.certificate.daysLeft < 30
              ? "Expiring"
              : "Valid"
        const certEndDate = asset.certificate
          ? new Date(Date.UTC(2026, 11, 23 + asset.certificate.daysLeft)).toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
              timeZone: "UTC",
            })
          : "—"
        const shot = asset.screenshot
        const isShotLight = shot?.theme === "light"
        const isShotConsole = shot?.theme === "console"

        return (
          <div className="fixed inset-0 z-40 flex justify-end">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
              onClick={() => setSelectedAsset(null)}
            />

            {/* Slide-Over Drawer */}
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={`Details for ${asset.host}:${asset.port}`}
              className="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-border bg-card text-foreground shadow-2xl animate-in slide-in-from-right-4 duration-200"
            >
              {/* Sticky Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                <h2 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-foreground">
                  {asset.host}:{asset.port}
                </h2>
                <button
                  type="button"
                  aria-label="Close asset details"
                  onClick={() => setSelectedAsset(null)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Sections */}
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                {/* General Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    General
                  </div>
                  <div className="space-y-2.5 p-4 text-[12.5px]">
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Host</span>
                      <span className="truncate font-medium text-foreground">{asset.host}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">HTTP status</span>
                      <span>
                        {asset.statusCode ? (
                          <StatusCodePill code={asset.statusCode} />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">IP addresses</span>
                      <span className="font-medium tabular-nums text-foreground">{asset.ip}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Title</span>
                      <span className="truncate font-medium text-foreground">{asset.title || "—"}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Web server</span>
                      <span className="font-medium text-foreground">
                        {asset.webServer || asset.technologies[0] || "—"}
                      </span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">TLS certificate</span>
                      <span className="font-medium text-foreground">{tlsStatus}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Last seen</span>
                      <span className="font-medium tabular-nums text-foreground">{asset.time}</span>
                    </div>

                    {/* Screenshot Preview */}
                    {shot && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => openScreenshotDialog(asset)}
                          title={`Screenshot of ${asset.host}:${asset.port} — click to zoom`}
                          className={`group relative flex h-[196px] w-full cursor-zoom-in flex-col overflow-hidden rounded-[6px] border border-border text-left transition-all hover:border-primary ${
                            isShotLight ? "bg-[#F4F6FA]" : isShotConsole ? "bg-[#0F1523]" : "bg-[#192030]"
                          }`}
                        >
                          <div
                            className={`flex h-6 shrink-0 items-center gap-1.5 border-b px-3 ${
                              isShotLight
                                ? "border-[#E2E8F0] bg-[#E8EDF4]"
                                : "border-white/[0.06] bg-[#121726]"
                            }`}
                          >
                            <span className="h-2 w-2 rounded-full bg-[#D16B74]/85" />
                            <span className="h-2 w-2 rounded-full bg-[#E0975C]/85" />
                            <span className="h-2 w-2 rounded-full bg-[#4CD4A9]/85" />
                            <span
                              className={`ml-2 truncate text-[10px] ${
                                isShotLight ? "text-[#475569]" : "text-[#8B95AA]"
                              }`}
                            >
                              {shot.urlBar}
                            </span>
                          </div>
                          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                            <span
                              className={`text-[10px] font-medium uppercase tracking-wider ${
                                isShotLight ? "text-[#3B5BFE]" : "text-[#85A5C8]"
                              }`}
                            >
                              {shot.brand}
                            </span>
                            <div
                              className={`mt-1.5 text-[24px] font-semibold tracking-tight ${
                                isShotLight
                                  ? "text-[#1E293B]/60"
                                  : isShotConsole
                                    ? "text-[#7D9BFF]"
                                    : "text-[#F4F6FA]"
                              }`}
                            >
                              {shot.title}
                            </div>
                            <div
                              className={`mt-1 max-w-xs text-[11px] ${
                                isShotLight ? "text-[#64748B]" : "text-[#94A3B8]"
                              }`}
                            >
                              {shot.subtitle}
                            </div>
                          </div>
                          <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded bg-background/85 px-2 py-0.5 text-[10px] font-medium text-foreground opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" />
                            Zoom
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                {/* Network Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    Network
                  </div>
                  <div className="space-y-2.5 p-4 text-[12.5px]">
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Port</span>
                      <span className="font-medium tabular-nums text-foreground">{asset.port}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Protocol</span>
                      <span className="font-medium text-foreground">{asset.protocol}</span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Service</span>
                      <span className="font-medium text-foreground">
                        {asset.bannerChip || `${isHttps ? "https" : "http"} ${asset.webServer || asset.protocol}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Web address</span>
                      <a
                        href={webAddress}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate font-medium text-primary hover:underline"
                      >
                        {webAddress}
                      </a>
                    </div>
                  </div>
                </section>

                {/* Certificate Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    Certificate
                  </div>
                  {asset.certificate ? (
                    <div className="space-y-2.5 p-4 text-[12.5px]">
                      <div className="grid grid-cols-[118px_1fr] items-start gap-2">
                        <span className="text-muted-foreground">Issuer</span>
                        <span className="font-medium text-foreground">{asset.certificate.issuer}</span>
                      </div>
                      <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Names</span>
                        <span className="truncate font-medium text-foreground">{asset.certificate.subject}</span>
                      </div>
                      <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Ends</span>
                        <span className="font-medium tabular-nums text-foreground">{certEndDate}</span>
                      </div>
                      <div className="grid grid-cols-[118px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Days left</span>
                        <span className="font-medium tabular-nums text-foreground">{asset.certificate.daysLeft}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 text-[12.5px] text-muted-foreground">
                      No TLS certificate detected for this service.
                    </div>
                  )}
                </section>

                {/* Technologies Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    Technologies
                  </div>
                  <div className="p-4">
                    {asset.technologies.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {asset.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-muted/60 px-2.5 py-1 text-[11.5px] font-medium text-foreground"
                          >
                            <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                            <span>{tech}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[12.5px] text-muted-foreground">—</span>
                    )}
                  </div>
                </section>

                {/* DNS Records Card */}
                <section className="overflow-hidden rounded-[8px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2.5 text-[12.5px] font-semibold text-foreground">
                    DNS records
                  </div>
                  <div className="flex items-center gap-3 p-4 text-[12.5px]">
                    <span className="inline-flex min-w-[26px] items-center justify-center rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                      {asset.dnsType}
                    </span>
                    <span className="truncate font-medium tabular-nums text-foreground">
                      {asset.dnsValue}
                    </span>
                  </div>
                </section>
              </div>

              {/* Sticky Footer */}
              <div className="flex shrink-0 items-center justify-end border-t border-border bg-card px-5 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAsset(null)
                    setFullPageAsset(asset)
                  }}
                  className="inline-flex items-center justify-center rounded-[6px] bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  View full page
                </button>
              </div>
            </aside>
          </div>
        )
      })()}

      {/* Screenshot Zoom-In Dialog Box */}
      {lightboxShot && lightboxShot.screenshot && (() => {
        const shot = lightboxShot.screenshot
        const isLight = shot.theme === "light"
        const isConsole = shot.theme === "console"

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Screenshot preview for ${lightboxShot.host}:${lightboxShot.port}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px] animate-in fade-in duration-150"
            onClick={() => setLightboxShot(null)}
          >
            <div
              className="w-full max-w-3xl overflow-hidden rounded-[8px] border border-border bg-card text-foreground shadow-2xl animate-in zoom-in-95 fade-in duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Dialog Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/50 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15.5px] font-medium text-foreground">
                      {lightboxShot.host}:{lightboxShot.port}
                    </span>
                    <RiskBadge risk={lightboxShot.riskLevel} />
                    {lightboxShot.statusCode && <StatusCodePill code={lightboxShot.statusCode} />}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
                    <span className="font-mono">{lightboxShot.ip}</span>
                    <span>·</span>
                    <span>{shot.subtitle}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Interactive Zoom Controls */}
                  <div className="flex items-center gap-1 rounded-[5px] border border-border bg-background p-1">
                    <button
                      type="button"
                      aria-label="Zoom out screenshot"
                      onClick={() => setShotZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <ZoomOut className="h-[14px] w-[14px]" />
                    </button>
                    <span className="min-w-[42px] text-center text-[11px] font-medium tabular-nums text-foreground">
                      {Math.round(shotZoom * 100)}%
                    </span>
                    <button
                      type="button"
                      aria-label="Zoom in screenshot"
                      onClick={() => setShotZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <ZoomIn className="h-[14px] w-[14px]" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Close screenshot dialog"
                    onClick={() => setLightboxShot(null)}
                    className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-background px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Zoomable Browser Screenshot Stage */}
              <div className="max-h-[70vh] overflow-auto bg-muted/30 p-5">
                <div
                  onClick={() => setShotZoom((z) => (z >= 1.5 ? 1 : Number((z + 0.25).toFixed(2))))}
                  title="Click screenshot to toggle zoom"
                  style={{
                    transform: `scale(${shotZoom})`,
                    transformOrigin: "top center",
                  }}
                  className={`mx-auto max-w-[640px] cursor-zoom-in overflow-hidden rounded-[7px] border border-border shadow-2xl transition-transform duration-200 ${
                    isLight ? "bg-[#EFF3F8]" : isConsole ? "bg-[#0E1320]" : "bg-[#192030]"
                  }`}
                >
                  {/* Realistic Browser Address Bar */}
                  <div
                    className={`flex items-center gap-2 border-b px-3.5 py-2.5 text-[11.5px] ${
                      isLight
                        ? "border-[#CFD7E3] bg-[#DEE5EF] text-[#4A5568]"
                        : "border-white/[0.06] bg-[#111725] text-[#98A0B2]"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D16B74]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E0975C]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#4CD4A9]" />
                    <div
                      className={`ml-2 flex-1 truncate rounded-[4px] px-2.5 py-1 font-mono text-[11px] ${
                        isLight ? "bg-white/80 text-[#1E2534]" : "bg-[#1A2132] text-[#CBD2DF]"
                      }`}
                    >
                      https://{shot.urlBar}
                    </div>
                  </div>

                  {/* Expanded Captured Page Viewport */}
                  <div className="flex min-h-[290px] flex-col items-center justify-center p-8 text-center">
                    <div
                      className={`rounded-[5px] border px-3 py-1 text-[10.5px] font-medium uppercase tracking-wider ${
                        isLight
                          ? "border-[#CBD5E1] bg-white text-[#364EE4]"
                          : "border-[#2D3D6B] bg-[#16203A] text-[#85A5C8]"
                      }`}
                    >
                      {shot.brand}
                    </div>

                    <div
                      className={`mt-4 text-[26px] font-semibold tracking-tight ${
                        isLight ? "text-[#1A202C]" : isConsole ? "text-[#7D9BFF]" : "text-[#F4F6FA]"
                      }`}
                    >
                      {shot.title}
                    </div>

                    <div
                      className={`mt-2 max-w-md text-[13px] leading-relaxed ${
                        isLight ? "text-[#4A5568]" : "text-[#98A0B2]"
                      }`}
                    >
                      {shot.subtitle}
                    </div>

                    {/* Mock Interface Wireframe Elements matching captured page */}
                    <div
                      className={`mt-6 w-full max-w-[300px] space-y-2.5 rounded-[6px] border p-4 ${
                        isLight
                          ? "border-[#D5DDE8] bg-white/90"
                          : "border-white/[0.06] bg-[#121826]/85"
                      }`}
                    >
                      <div
                        className={`h-2.5 w-2/3 rounded ${
                          isLight ? "bg-[#CBD5E1]" : "bg-[#2A334A]"
                        }`}
                      />
                      <div
                        className={`h-8 w-full rounded border ${
                          isLight
                            ? "border-[#CBD5E1] bg-[#F8FAFC]"
                            : "border-white/[0.06] bg-[#192134]"
                        }`}
                      />
                      <div className="flex gap-2">
                        <div className="h-7 flex-1 rounded bg-primary" />
                        <div
                          className={`h-7 w-20 rounded ${
                            isLight ? "bg-[#E2E8F0]" : "bg-[#242D42]"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dialog Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/50 px-5 py-2.5 text-[11.5px] text-muted-foreground">
                <span>Captured: {lightboxShot.time} · Stack: {lightboxShot.technologies.join(", ") || lightboxShot.protocol}</span>
                <span>Click preview to zoom or press Esc to close</span>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
