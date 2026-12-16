import { useMemo, useState } from "react"
import { Ban, Check, Pencil, Play, Plus, Search, Trash2, X } from "lucide-react"
import {
  TARGET_INVENTORY_ROWS,
  TARGET_PROPOSALS,
  type TargetInventoryRow,
  type TargetProposal,
} from "@/data/asmData"
import { DataTable, type DataTableColumn } from "@/components/DataTable"
import { UnifiedCascadeFilter, type ActiveFilterMap, type FilterNode } from "@/components/UnifiedCascadeFilter"

interface TargetsFilterState {
  type: string | null
  status: string | null
  aiAdvice: string | null
}

export function TargetsPanel() {
  const [proposals, setProposals] = useState<TargetProposal[]>(TARGET_PROPOSALS)
  const [selectedProposals, setSelectedProposals] = useState<string[]>([])
  const [inventory, setInventory] = useState<TargetInventoryRow[]>(TARGET_INVENTORY_ROWS)
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [search, setSearch] = useState("")
  const [tFilters, setTFilters] = useState<TargetsFilterState>({
    type: null,
    status: null,
    aiAdvice: null,
  })
  const [showAddModal, setShowAddModal] = useState(false)
  const [newSeedValue, setNewSeedValue] = useState("")
  const [newSeedType, setNewSeedType] = useState<TargetInventoryRow["type"]>("Root domain")

  const toggleProposal = (id: string) =>
    setSelectedProposals((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const handleApproveProposals = () => {
    const approved = proposals.filter((p) => selectedProposals.includes(p.id))
    if (approved.length === 0) return
    const newEntries: TargetInventoryRow[] = approved.map((p) => ({
      id: `TI-${Date.now()}-${p.id}`,
      value: p.value,
      type: p.type,
      status: "In scope",
      ownership: "Attested by Admin User",
      ownershipTime: "Dec 15, 2026 05:45 PM",
      addedBy: "Admin User",
      addedDetail: "Approved from proposal · Dec 15, 2026",
      aiAdvice: p.aiAdvice === "Not reviewed" ? "Verified Match" : p.aiAdvice,
    }))
    setInventory((prev) => [...newEntries, ...prev])
    setProposals((prev) => prev.filter((p) => !selectedProposals.includes(p.id)))
    setSelectedProposals([])
  }

  const handleRejectProposals = () => {
    if (selectedProposals.length === 0) return
    setProposals((prev) => prev.filter((p) => !selectedProposals.includes(p.id)))
    setSelectedProposals([])
  }

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSeedValue.trim()) return
    const created: TargetInventoryRow = {
      id: `TI-${Date.now()}`,
      value: newSeedValue.trim(),
      type: newSeedType,
      status: "In scope",
      ownership: "Attested by Admin User",
      ownershipTime: "Dec 15, 2026 05:50 PM",
      addedBy: "Admin User",
      addedDetail: "Added by hand · Dec 15, 2026",
      aiAdvice: "Verified Match",
    }
    setInventory((prev) => [created, ...prev])
    setNewSeedValue("")
    setShowAddModal(false)
  }

  const filterTree = useMemo<FilterNode[]>(() => {
    const types = Array.from(new Set(inventory.map((i) => i.type)))
    const statuses = ["In scope", "Proposed", "Out of scope"]
    const advices = Array.from(new Set(inventory.map((i) => i.aiAdvice)))
    return [
      {
        id: "t-type",
        label: "Target Type",
        children: [
          {
            id: "t-type-sub",
            label: "Asset Seed Class",
            children: types.map((t) => ({
              id: `tp-${t}`,
              label: t,
              count: inventory.filter((i) => i.type === t).length,
              filterKey: "type",
              value: t,
            })),
          },
        ],
      },
      {
        id: "t-status",
        label: "Scope Status",
        children: [
          {
            id: "t-status-sub",
            label: "Attestation State",
            children: statuses.map((s) => ({
              id: `st-${s}`,
              label: s,
              count: inventory.filter((i) => i.status === s).length,
              filterKey: "status",
              value: s,
            })),
          },
        ],
      },
      {
        id: "t-ai",
        label: "AI Advice",
        children: [
          {
            id: "t-ai-sub",
            label: "Model Verdict",
            children: advices.map((a) => ({
              id: `ai-${a}`,
              label: a,
              count: inventory.filter((i) => i.aiAdvice === a).length,
              filterKey: "aiAdvice",
              value: a,
            })),
          },
        ],
      },
    ]
  }, [inventory])

  const mappedCascadeFilters: ActiveFilterMap = {
    risk: tFilters.status,
    shadowOnly: false,
    dataSource: tFilters.aiAdvice,
    port: null,
    dnsType: null,
    domain: null,
    tech: tFilters.type,
    statusCode: null,
    certWindow: null,
    tlsVersion: null,
    certIssuer: null,
    screenshot: null,
    shotTheme: null,
    sortBy: "HostAZ",
  }

  const handleCascadeSelect = (key: string, val: string) => {
    setTFilters((prev) => {
      if (key === "type" || key === "tech") return { ...prev, type: prev.type === val ? null : val }
      if (key === "status" || key === "risk") return { ...prev, status: prev.status === val ? null : val }
      if (key === "aiAdvice" || key === "dataSource") return { ...prev, aiAdvice: prev.aiAdvice === val ? null : val }
      return prev
    })
  }

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase()
    return inventory.filter((row) => {
      if (tFilters.type && row.type !== tFilters.type) return false
      if (tFilters.status && row.status !== tFilters.status) return false
      if (tFilters.aiAdvice && row.aiAdvice !== tFilters.aiAdvice) return false
      if (!q) return true
      return (
        row.value.toLowerCase().includes(q) ||
        row.type.toLowerCase().includes(q) ||
        row.ownership.toLowerCase().includes(q)
      )
    })
  }, [inventory, search, tFilters])

  const proposalColumns: DataTableColumn<TargetProposal>[] = [
    {
      key: "select",
      header: "",
      headerClassName: "w-[36px]",
      render: (p) => (
        <input
          type="checkbox"
          checked={selectedProposals.includes(p.id)}
          onChange={() => toggleProposal(p.id)}
          className="h-[14px] w-[14px] rounded border-white/20 bg-[#161C2A] accent-[#364EE4]"
        />
      ),
    },
    {
      key: "value",
      header: "Value",
      render: (p) => (
        <div>
          <div className="text-[13px] font-medium text-[#F4F6FA]">{p.value}</div>
          <div className="text-[11px] text-[#838C9E]">{p.foundFrom}</div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      cellClassName: "text-[12.5px] text-[#BCC3D1]",
      render: (p) => p.type,
    },
    {
      key: "confidence",
      header: "Confidence",
      render: (p) => (
        <span className="rounded-full border border-[#543A28] bg-[#2E2219] px-2.5 py-[1.5px] text-[11px] font-medium text-[#E0975C]">
          {p.confidence}%
        </span>
      ),
    },
    {
      key: "why",
      header: "Why",
      cellClassName: "text-[12px] text-[#98A0B2]",
      render: (p) => p.why,
    },
    {
      key: "ai",
      header: "AI Advice",
      cellClassName: "text-[12px] text-[#85A5C8]",
      render: (p) => p.aiAdvice,
    },
  ]

  const inventoryColumns: DataTableColumn<TargetInventoryRow>[] = [
    {
      key: "select",
      header: "",
      headerClassName: "w-[36px]",
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedRows.includes(row.id)}
          onChange={() =>
            setSelectedRows((prev) =>
              prev.includes(row.id) ? prev.filter((x) => x !== row.id) : [...prev, row.id]
            )
          }
          className="h-[14px] w-[14px] rounded border-white/20 bg-[#161C2A] accent-[#364EE4]"
        />
      ),
    },
    {
      key: "value",
      header: "Value",
      cellClassName: "text-[13px] font-medium text-[#F4F6FA]",
      render: (row) => row.value,
    },
    {
      key: "type",
      header: "Type",
      cellClassName: "text-[12.5px] text-[#BCC3D1]",
      render: (row) => row.type,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-[1.5px] text-[11px] font-medium ${
            row.status === "In scope"
              ? "border-[#1C473C] bg-[#132B25] text-[#4CD4A9]"
              : row.status === "Proposed"
                ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
                : "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: "ownership",
      header: "Ownership",
      render: (row) => (
        <div>
          <div className="text-[12px] text-[#DCE2EE]">{row.ownership}</div>
          {row.ownershipTime && <div className="text-[10.5px] text-[#838C9E]">{row.ownershipTime}</div>}
        </div>
      ),
    },
    {
      key: "added",
      header: "Added",
      render: (row) => (
        <div>
          <div className="text-[12px] text-[#DCE2EE]">{row.addedBy}</div>
          <div className="text-[10.5px] text-[#838C9E]">{row.addedDetail}</div>
        </div>
      ),
    },
    {
      key: "ai",
      header: "AI Advice",
      cellClassName: "text-[12px] text-[#85A5C8]",
      render: (row) => row.aiAdvice,
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            title={row.status === "In scope" ? "Run discovery scan" : "Approve into scope"}
            onClick={() =>
              setInventory((prev) =>
                prev.map((x) =>
                  x.id === row.id
                    ? { ...x, status: "In scope", ownership: "Attested by Admin User" }
                    : x
                )
              )
            }
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:border-[#85A5C8] hover:text-white"
          >
            {row.status === "In scope" ? <Play className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            title="Exclude from scope"
            onClick={() =>
              setInventory((prev) =>
                prev.map((x) => (x.id === row.id ? { ...x, status: "Out of scope" } : x))
              )
            }
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:border-[#D16B74] hover:text-[#D16B74]"
          >
            <Ban className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Edit ownership"
            onClick={() =>
              setInventory((prev) =>
                prev.map((x) =>
                  x.id === row.id ? { ...x, ownership: "Attested by SecOps Team" } : x
                )
              )
            }
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Remove target"
            onClick={() => setInventory((prev) => prev.filter((x) => x.id !== row.id))}
            className="rounded border border-white/[0.08] bg-[#161C2A] p-1 text-[#98A0B2] hover:border-[#D16B74] hover:text-[#D16B74]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Pinned Header Row */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[#F4F6FA]">Targets</h1>
          <p className="mt-0.5 text-[12.5px] text-[#98A0B2]">
            What the attack surface is mapped from, and what must never be touched.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#364EE4] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#465DF2]"
        >
          <Plus className="h-4 w-4" />
          Add value
        </button>
      </div>

      {showAddModal && (
        <form
          onSubmit={handleAddTarget}
          className="flex flex-wrap items-center gap-2.5 rounded-[6px] border border-[#353D52] bg-[#212735] p-3.5"
        >
          <input
            autoFocus
            value={newSeedValue}
            onChange={(e) => setNewSeedValue(e.target.value)}
            placeholder="Enter domain, IPv4, CIDR, or ASN (e.g. corp-edge.io or 203.0.113.0/24)..."
            className="min-w-[260px] flex-1 rounded-[5px] border border-white/[0.08] bg-[#161C2A] px-3 py-1.5 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
          />
          <select
            value={newSeedType}
            onChange={(e) => setNewSeedType(e.target.value as TargetInventoryRow["type"])}
            className="rounded-[5px] border border-white/[0.08] bg-[#161C2A] px-3 py-1.5 text-[12.5px] text-[#DCE2EE] focus:outline-none"
          >
            <option value="Root domain">Root domain</option>
            <option value="IP address">IP address</option>
            <option value="CIDR block">CIDR block</option>
            <option value="ASN">ASN</option>
            <option value="M&A Subsidiary">M&amp;A Subsidiary</option>
          </select>
          <button
            type="submit"
            className="rounded-[5px] bg-[#364EE4] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#465DF2]"
          >
            Save &amp; Attest
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(false)}
            className="rounded p-1.5 text-[#98A0B2] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* Proposals to Review Section */}
      <div className="shrink-0 rounded-[6px] border border-white/[0.05] bg-[#212735] p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-[#F4F6FA]">
              Proposals to review ({proposals.length})
            </h2>
            <p className="text-[12px] text-[#98A0B2]">
              Found during discovery and likely to belong to the organization. Only passive steps look at them until they are approved and attested.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedProposals.length === 0}
              onClick={handleRejectProposals}
              className="rounded-[5px] border border-white/[0.08] bg-[#161C2A] px-3 py-1.5 text-[12px] font-medium text-[#BCC3D1] hover:border-[#D16B74] hover:text-[#D16B74] disabled:opacity-45"
            >
              Reject ({selectedProposals.length})
            </button>
            <button
              type="button"
              disabled={selectedProposals.length === 0}
              onClick={handleApproveProposals}
              className="rounded-[5px] bg-[#364EE4] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#465DF2] disabled:opacity-45"
            >
              Approve and attest ({selectedProposals.length})
            </button>
          </div>
        </div>

        <DataTable
          data={proposals}
          columns={proposalColumns}
          getRowKey={(p) => p.id}
          defaultPerPage={5}
          perPageOptions={[5, 10]}
          scrollHeightClass="max-h-[145px]"
          emptyMessage="All discovered proposals have been reviewed."
        />
      </div>

      {/* Main Targets Search + Unified Cascading Filter */}
      <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] sm:w-[260px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[14px] w-[14px] -translate-y-1/2 text-[#7B8498]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search values..."
            className="w-full rounded-[5px] border border-white/[0.08] bg-[#212735] py-[6px] pr-3 pl-8 text-[12.5px] text-[#F2F5FA] placeholder-[#7B8498] focus:border-[#5B7CFA] focus:outline-none"
          />
        </div>

        <UnifiedCascadeFilter
          tree={filterTree}
          filters={mappedCascadeFilters}
          onSelectLeaf={handleCascadeSelect}
          onReset={() => setTFilters({ type: null, status: null, aiAdvice: null })}
        />
      </div>

      {/* Targets Inventory Global Flex-Fill DataTable */}
      <DataTable
        key={`${search}-${JSON.stringify(tFilters)}`}
        data={filteredInventory}
        columns={inventoryColumns}
        getRowKey={(row) => row.id}
        defaultPerPage={25}
        perPageOptions={[10, 25, 50]}
      />
    </div>
  )
}
