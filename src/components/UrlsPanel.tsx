import { useMemo, useState } from "react"
import { Download, Search } from "lucide-react"
import { DISCOVERED_URLS, type DiscoveredUrlRow, type UrlSourceType } from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { UnifiedCascadeFilter, type ActiveFilterMap, type FilterNode } from "@/components/UnifiedCascadeFilter"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

const URL_TABS: Array<{ id: "All" | UrlSourceType; label: string }> = [
  { id: "All", label: "All" },
  { id: "Wayback Machine", label: "Wayback Machine" },
  { id: "Indexed", label: "Indexed" },
  { id: "Crawled", label: "Crawled" },
  { id: "In scripts", label: "In scripts" },
]

function downloadUrlCsv(rows: DiscoveredUrlRow[], ext: "csv" | "xls") {
  const header = ["Web Address", "Found In", "Status Code", "Parameters", "First Seen", "Last Seen", "Exposure"]
  const body = rows.map((u) => [
    u.webAddress,
    u.foundIn,
    u.statusCode,
    u.parameters,
    u.firstSeen,
    u.lastSeen,
    u.riskFlag ?? "",
  ])
  const csv = [header, ...body]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n")
  const blob = new Blob([csv], {
    type: ext === "csv" ? "text/csv;charset=utf-8;" : "application/vnd.ms-excel",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `asm-urls.${ext}`
  a.click()
  URL.revokeObjectURL(url)
}

export function UrlsPanel() {
  const [activeTab, setActiveTab] = useState<"All" | UrlSourceType>("All")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const [paramFilter, setParamFilter] = useState<"With" | "Without" | null>(null)
  const [riskOnly, setRiskOnly] = useState(false)
  const [sortBy, setSortBy] = useState<"Newest" | "Oldest" | "AZ">("Newest")

  const tabCounts = useMemo(
    () => ({
      All: DISCOVERED_URLS.length,
      "Wayback Machine": DISCOVERED_URLS.filter((u) => u.foundIn === "Wayback Machine").length,
      Indexed: DISCOVERED_URLS.filter((u) => u.foundIn === "Indexed").length,
      Crawled: DISCOVERED_URLS.filter((u) => u.foundIn === "Crawled").length,
      "In scripts": DISCOVERED_URLS.filter((u) => u.foundIn === "In scripts").length,
    }),
    []
  )

  const filterTree = useMemo<FilterNode[]>(() => {
    const codes = Array.from(new Set(DISCOVERED_URLS.map((u) => u.statusCode))).sort((a, b) => a - b)
    return [
      {
        id: "u-http",
        label: "HTTP Status",
        children: [
          {
            id: "u-http-sub",
            label: "Response Code",
            children: codes.map((c) => ({
              id: `code-${c}`,
              label: `HTTP ${c}`,
              count: DISCOVERED_URLS.filter((u) => u.statusCode === c).length,
              filterKey: "statusCode",
              value: String(c),
            })),
          },
        ],
      },
      {
        id: "u-params",
        label: "Parameters & Risk",
        children: [
          {
            id: "u-param-sub",
            label: "Query Parameters",
            children: [
              {
                id: "p-with",
                label: "Has Parameters",
                count: DISCOVERED_URLS.filter((u) => u.parameters !== "—").length,
                filterKey: "paramFilter",
                value: "With",
              },
              {
                id: "p-without",
                label: "No Parameters",
                count: DISCOVERED_URLS.filter((u) => u.parameters === "—").length,
                filterKey: "paramFilter",
                value: "Without",
              },
            ],
          },
          {
            id: "u-risk-sub",
            label: "Sensitive Endpoints",
            children: [
              {
                id: "r-only",
                label: "Flagged Exposure Only",
                count: DISCOVERED_URLS.filter((u) => Boolean(u.riskFlag)).length,
                filterKey: "riskOnly",
                value: "true",
              },
            ],
          },
        ],
      },
      {
        id: "u-sort",
        label: "Sort Order",
        children: [
          {
            id: "u-sort-sub",
            label: "Order Endpoints By",
            children: [
              { id: "us-new", label: "Newest first", filterKey: "sortBy", value: "Newest" },
              { id: "us-old", label: "Oldest first", filterKey: "sortBy", value: "Oldest" },
              { id: "us-az", label: "Web Address A to Z", filterKey: "sortBy", value: "AZ" },
            ],
          },
        ],
      },
    ]
  }, [])

  const mappedCascadeFilters: ActiveFilterMap = {
    risk: riskOnly ? "Flagged" : null,
    shadowOnly: false,
    dataSource: paramFilter ? `Params: ${paramFilter}` : null,
    port: null,
    dnsType: null,
    domain: null,
    tech: null,
    statusCode: statusFilter,
    certWindow: null,
    tlsVersion: null,
    certIssuer: null,
    screenshot: null,
    shotTheme: null,
    sortBy: "HostAZ",
  }

  const handleCascadeSelect = (key: string, val: string) => {
    if (key === "statusCode") setStatusFilter((p) => (p === val ? null : val))
    else if (key === "paramFilter" || key === "dataSource")
      setParamFilter((p) => (p === val ? null : (val as "With" | "Without")))
    else if (key === "riskOnly" || key === "risk") setRiskOnly((v) => !v)
    else if (key === "sortBy") setSortBy(val as "Newest" | "Oldest" | "AZ")
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = DISCOVERED_URLS.filter((u) => {
      if (activeTab !== "All" && u.foundIn !== activeTab) return false
      if (statusFilter && String(u.statusCode) !== statusFilter) return false
      if (paramFilter === "With" && u.parameters === "—") return false
      if (paramFilter === "Without" && u.parameters !== "—") return false
      if (riskOnly && !u.riskFlag) return false
      if (!q) return true
      return (
        u.webAddress.toLowerCase().includes(q) ||
        u.parameters.toLowerCase().includes(q) ||
        (u.riskFlag ?? "").toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === "AZ") return a.webAddress.localeCompare(b.webAddress)
      if (sortBy === "Oldest") return a.firstSeen.localeCompare(b.firstSeen)
      return b.lastSeen.localeCompare(a.lastSeen)
    })
  }, [activeTab, search, statusFilter, paramFilter, riskOnly, sortBy])

  const columns: DataTableColumn<DiscoveredUrlRow>[] = [
    {
      key: "webAddress",
      header: "Web Address",
      render: (u) => (
        <div className="flex items-center">
          <Tooltip>
            <TooltipTrigger
              render={
                <span className="max-w-[340px] cursor-default truncate font-mono text-[12px] text-[#DCE2EE] underline-offset-2 hover:underline">
                  {u.webAddress}
                </span>
              }
            />
            <TooltipContent
              side="top"
              align="center"
              className="max-w-[520px] break-all font-mono text-[11.5px]"
            >
              {u.webAddress}
            </TooltipContent>
          </Tooltip>
        </div>
      ),
    },
    {
      key: "foundIn",
      header: "Found In",
      render: (u) => (
        <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#161C2A] px-2.5 py-[1.5px] text-[11px] font-medium text-[#CBD2DF]">
          {u.foundIn}
        </span>
      ),
    },
    {
      key: "statusCode",
      header: "Status Code",
      render: (u) => (
        <span
          className={`inline-flex items-center rounded-full border px-2 py-[1px] text-[11px] font-semibold tabular-nums ${u.statusCode >= 500
              ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
              : u.statusCode >= 400
                ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
                : u.statusCode >= 300
                  ? "border-[#2D3D6B] bg-[#182342] text-[#7D9BFF]"
                  : "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
            }`}
        >
          {u.statusCode}
        </span>
      ),
    },
    {
      key: "parameters",
      header: "Parameters",
      headerClassName: "w-[120px] max-w-[120px]",
      cellClassName: "w-[120px] max-w-[120px] font-mono text-[11.5px] text-[#98A0B2]",
      render: (u) =>
        u.parameters === "—" ? (
          <span>—</span>
        ) : (
          <div className="flex items-center justify-center">
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="max-w-[105px] cursor-default truncate font-mono text-[11.5px] text-[#98A0B2] underline-offset-2 hover:underline">
                    {u.parameters}
                  </span>
                }
              />
              <TooltipContent
                side="top"
                align="center"
                className="max-w-[420px] break-all font-mono text-[11.5px]"
              >
                {u.parameters}
              </TooltipContent>
            </Tooltip>
          </div>
        ),
    },
    {
      key: "firstSeen",
      header: "First Seen",
      cellClassName: "whitespace-nowrap text-[11.5px] text-[#BCC3D1]",
      render: (u) => u.firstSeen,
    },
    {
      key: "lastSeen",
      header: "Last Seen",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap text-[11.5px] text-[#BCC3D1]",
      render: (u) => u.lastSeen,
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Header + Sub-tabs + Export */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-1">
        <div className="flex flex-wrap items-center gap-x-[24px] gap-y-2">
          {URL_TABS.map((t) => {
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative flex items-center gap-2 pb-[9px] text-[13.5px] transition-colors ${active
                    ? "font-medium text-[#F4F6FA]"
                    : "font-normal text-[#9099AC] hover:text-[#D1D7E4]"
                  }`}
              >
                <span>{t.label}</span>
                <span className="rounded-full bg-[#1C2230] px-2 py-[0.5px] text-[11px] tabular-nums text-[#85A5C8]">
                  {tabCounts[t.id]}
                </span>
                {active && (
                  <span className="absolute right-0 bottom-[-1px] left-0 h-[2px] rounded-full bg-[#85A5C8]" />
                )}
              </button>
            )
          })}
        </div>

        <div className="mb-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadUrlCsv(filtered, "csv")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => downloadUrlCsv(filtered, "xls")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#212735] px-3 py-1.5 text-[12px] font-medium text-[#D1D7E4] hover:border-[#85A5C8] hover:text-white"
          >
            <Download className="h-[13px] w-[13px]" />
            XLSX
          </button>
        </div>
      </div>

      {/* Search + Unified Cascading Filters */}
      <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] sm:w-[270px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search web addresses..."
            className="w-full rounded-[5px] border border-white/[0.08] bg-[#212735] py-[6px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
          />
        </div>

        <UnifiedCascadeFilter
          tree={filterTree}
          filters={mappedCascadeFilters}
          onSelectLeaf={handleCascadeSelect}
          onReset={() => {
            setStatusFilter(null)
            setParamFilter(null)
            setRiskOnly(false)
            setSortBy("Newest")
          }}
        />
      </div>

      {/* Global Flex-Fill DataTable */}
      <TooltipProvider delay={150}>
        <DataTable
          key={`${activeTab}-${search}-${statusFilter}-${paramFilter}-${riskOnly}-${sortBy}`}
          data={filtered}
          columns={columns}
          getRowKey={(u) => u.id}
          defaultPerPage={25}
          perPageOptions={[10, 25, 50]}
        />
      </TooltipProvider>
    </div>
  )
}
