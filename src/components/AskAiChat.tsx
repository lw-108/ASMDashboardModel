import { useMemo, useRef, useState } from "react"
import {
  ArrowUp,
  AtSign,
  Bot,
  Boxes,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Code2,
  Copy,
  CopyPlus,
  Database,
  Download,
  File as FileIcon,
  FileArchive,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  Globe,
  Layers,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Server,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trash2,
  X,
} from "lucide-react"

import { ASM_SERVICES } from "@/data/asmData"
import { SidebarCollapseIcon } from "@/components/icons"
import { Slash } from "@/components/slash"
import {
  ChatContainerContent,
  ChatContainerRoot,
  ChatContainerScrollAnchor,
} from "@/components/ui/chat-container"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
} from "@/components/ui/message"
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from "@/components/ui/prompt-input"
import { ScrollButton } from "@/components/ui/scroll-button"

/* ==========================================================================
   Types
   ========================================================================== */

type AttachmentKind = "image" | "archive" | "document" | "spreadsheet" | "code" | "other"

interface ChatAttachment {
  id: string
  name: string
  size: string
  kind: AttachmentKind
  previewUrl?: string
  previewText?: string
}

interface ChatMention {
  id: string
  label: string
  kind: "asset" | "tech"
  meta?: string
}

interface MessageVersion {
  id: string
  content: string
  createdAt: string
  attachments?: ChatAttachment[]
  mentions?: ChatMention[]
  referencedAssets?: string[]
}

interface ChatMessage {
  id: string
  role: "user" | "assistant"
  versions: MessageVersion[]
  activeVersionIdx: number
}

interface ChatFolder {
  id: string
  name: string
}

interface ChatThread {
  id: string
  title: string
  updatedAt: string
  agent?: string
  folderId?: string
  messages: ChatMessage[]
}

interface SlashCommandItem {
  command: string
  label: string
  description: string
  template: string
  Icon: typeof ShieldAlert
}

/* ==========================================================================
   Static Catalogs (Slash Commands, Technologies, File Icons)
   ========================================================================== */

const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    command: "/cve",
    label: "CVE Analysis",
    description: "Correlate CVEs with active APT exploitation & EPSS",
    template: "/cve Analyze active critical CVEs impacting our external perimeter",
    Icon: ShieldAlert,
  },
  {
    command: "/shadow-it",
    label: "Shadow IT Audit",
    description: "Find unmanaged cloud VMs, databases, and subdomains",
    template: "/shadow-it List newly discovered shadow IT assets from the last 7 days",
    Icon: Cloud,
  },
  {
    command: "/tls",
    label: "TLS & Certs",
    description: "Inspect certificates expiring < 30d and weak ciphers",
    template: "/tls Audit expiring TLS certificates and weak TLS 1.1 endpoints",
    Icon: Lock,
  },
  {
    command: "/scan",
    label: "Run Targeted Scan",
    description: "Queue passive/active checks on selected assets",
    template: "/scan Queue a deep port & technology fingerprint scan for ",
    Icon: Terminal,
  },
  {
    command: "/mitigate",
    label: "Remediation Plan",
    description: "Generate prioritized fix steps for engineering teams",
    template: "/mitigate Provide step-by-step remediation for ",
    Icon: Sparkles,
  },
  {
    command: "/report",
    label: "Executive Report",
    description: "Draft a concise board-ready security posture summary",
    template: "/report Generate an executive summary of our current external risk posture",
    Icon: FileText,
  },
]

const TECH_CATALOG: Array<{ id: string; name: string; category: string; Icon: typeof Server }> = [
  { id: "tech-nginx", name: "Nginx", category: "Web Server", Icon: Server },
  { id: "tech-openresty", name: "OpenResty", category: "Edge Proxy", Icon: Globe },
  { id: "tech-postgres", name: "PostgreSQL", category: "Database", Icon: Database },
  { id: "tech-redis", name: "Redis", category: "Cache / Store", Icon: Database },
  { id: "tech-panos", name: "PAN-OS", category: "VPN Gateway", Icon: ShieldAlert },
  { id: "tech-jenkins", name: "Jenkins", category: "CI/CD", Icon: Boxes },
  { id: "tech-s3", name: "AWS S3", category: "Cloud Storage", Icon: Cloud },
  { id: "tech-node", name: "Node.js", category: "Runtime", Icon: Code2 },
  { id: "tech-react", name: "React", category: "Frontend", Icon: Layers },
]

function detectFileKind(filename: string): AttachmentKind {
  const ext = filename.split(".").pop()?.toLowerCase() ?? ""
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"].includes(ext)) return "image"
  if (["zip", "tar", "gz", "7z", "rar", "tgz"].includes(ext)) return "archive"
  if (["pdf", "doc", "docx", "txt", "md", "rtf"].includes(ext)) return "document"
  if (["csv", "xlsx", "xls"].includes(ext)) return "spreadsheet"
  if (["json", "js", "ts", "tsx", "py", "yaml", "yml", "xml", "log", "sh", "sql"].includes(ext)) {
    return "code"
  }
  return "other"
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FileTypeIcon({ kind, className = "h-3.5 w-3.5" }: { kind: AttachmentKind; className?: string }) {
  switch (kind) {
    case "image":
      return <FileImage className={`${className} text-sky-400`} />
    case "archive":
      return <FileArchive className={`${className} text-amber-400`} />
    case "document":
      return <FileText className={`${className} text-rose-400`} />
    case "spreadsheet":
      return <FileSpreadsheet className={`${className} text-emerald-400`} />
    case "code":
      return <FileCode className={`${className} text-violet-400`} />
    default:
      return <FileIcon className={`${className} text-muted-foreground`} />
  }
}

function TechIconBadge({ name }: { name: string }) {
  const match = TECH_CATALOG.find((t) => t.name.toLowerCase() === name.toLowerCase())
  const Icon = match?.Icon ?? Layers
  return <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
}

function generateAssistantReply(
  prompt: string,
  mentions: ChatMention[],
  attachments: ChatAttachment[]
): { content: string; referencedAssets: string[] } {
  const assetRefs = mentions.filter((m) => m.kind === "asset").map((m) => m.label)
  const techRefs = mentions.filter((m) => m.kind === "tech").map((m) => m.label)

  const headerNote = [
    assetRefs.length ? `**Targeted Assets:** ${assetRefs.map((a) => `\`${a}\``).join(", ")}` : "",
    techRefs.length ? `**Technologies:** ${techRefs.map((t) => `\`${t}\``).join(", ")}` : "",
    attachments.length ? `**Attachments Analyzed:** ${attachments.map((f) => f.name).join(", ")}` : "",
  ]
    .filter(Boolean)
    .join(" · ")

  let body = ""
  if (prompt.startsWith("/cve")) {
    body = `### Critical CVE Exposure Summary\n\n1. **\`vpn.eu.acme-fin.com\`** — **CVE-2024-3400** (CVSS **10.0**, EPSS **97.4%**): Active Lockbit affiliate targeting detected on PAN-OS 10.2.\n2. **\`jenkins-legacy.acme-fin.com:8080\`** — **CVE-2024-23897** (CVSS **9.8**): Exposed CLI & Groovy script console on unmanaged Azure VM.\n\n**Recommended Action:** Apply PAN-OS hotfix immediately and restrict port \`8080\` behind corporate SSO.`
  } else if (prompt.startsWith("/tls")) {
    body = `### TLS & Certificate Hygiene Audit\n\n- **Already Expired:** \`2\` certificates (internal staging endpoints)\n- **Expiring < 30 days:** \`9\` certificates — urgent: \`jenkins-legacy.acme-fin.com\` (**9d remaining**, weak **TLS 1.1** cipher)\n- **Expiring < 90 days:** \`14\` certificates scheduled for ACME auto-renewal\n\nEnforce **TLS 1.2+** globally and rotate deprecated RSA key pairs.`
  } else if (prompt.startsWith("/shadow-it")) {
    body = `### Unmanaged Shadow IT Assets (Last 7 Days)\n\n- **\`staging-db-02.paybridge-eu.io:5432\`** — Open PostgreSQL database reachable from \`0.0.0.0/0\`.\n- **\`redis-cache-03.acme-fin.com:6379\`** — Unauthenticated Redis instance detected via new A record.\n- **\`dev-portal.paybridge-eu.io\`** — Exposed \`.env\` and \`.git\` artifacts discovered during crawl.\n\nIsolate all three security groups and assign ownership in **Targets**.`
  } else if (prompt.startsWith("/report")) {
    body = `### Executive External Risk Posture\n\n- **Total Assets:** \`66\` active services (\`2\` root targets)\n- **Timeline Velocity:** \`66\` new & \`33\` changed endpoints discovered on **Dec 11, 2026**\n- **Top Tech Stack:** Nginx (\`13\`), OpenResty (\`9\`), HSTS (\`2\`), Express (\`1\`), Node.js (\`1\`), React (\`1\`)\n- **Immediate Priority:** Remediating the top 3 critical vectors cuts external exposure by **43%**.`
  } else {
    body = `Analyzed **66 active assets**, **226 unconfirmed signals**, and **15 tracked threat actors** for your request.\n\n- Highest-risk path remains **\`vpn.eu.acme-fin.com\`** → **\`staging-db-02.paybridge-eu.io\`**.\n- Cross-referencing technology fingerprints (**Nginx**, **OpenResty**, **PostgreSQL**) indicates 2 immediate misconfigurations worth triaging first.\n\nUse \`/mitigate\` for a step-by-step fix checklist or attach scan logs (\`.zip\`, \`.csv\`, \`.json\`) for deeper correlation.`
  }

  return {
    content: headerNote ? `${headerNote}\n\n${body}` : body,
    referencedAssets:
      assetRefs.length > 0
        ? assetRefs
        : ["vpn.eu.acme-fin.com", "staging-db-02.paybridge-eu.io", "jenkins-legacy.acme-fin.com"],
  }
}

const INITIAL_THREADS: ChatThread[] = [
  {
    id: "thread-1",
    title: "CVE-2024-3400 Exposure Audit",
    updatedAt: "2m ago",
    agent: "Report writer",
    messages: [
      {
        id: "m-1",
        role: "user",
        activeVersionIdx: 0,
        versions: [
          {
            id: "v-1a",
            content: "/cve Which exposed assets are actively targeted by tracked threat actors?",
            createdAt: "10:42 AM",
            mentions: [
              { id: "ast-vpn", label: "vpn.eu.acme-fin.com", kind: "asset", meta: "Critical" },
              { id: "tech-panos", label: "PAN-OS", kind: "tech" },
            ],
            attachments: [
              { id: "att-1", name: "perimeter-scan-dec23.zip", size: "4.2 MB", kind: "archive" },
            ],
          },
        ],
      },
      {
        id: "m-2",
        role: "assistant",
        activeVersionIdx: 1,
        versions: [
          {
            id: "v-2a",
            content:
              "Found **2 critical assets** intersecting active threat actor campaigns: `vpn.eu.acme-fin.com` (CVE-2024-3400) and `staging-db-02.paybridge-eu.io` (open PostgreSQL 5432).",
            createdAt: "10:42 AM",
            referencedAssets: ["vpn.eu.acme-fin.com", "staging-db-02.paybridge-eu.io"],
          },
          {
            id: "v-2b",
            content:
              "### Active Threat Actor Intersections\n\n1. **`vpn.eu.acme-fin.com`** — Vulnerable to **CVE-2024-3400** (CVSS **10.0**), actively leveraged by **Lockbit** affiliates.\n2. **`staging-db-02.paybridge-eu.io:5432`** — Unauthenticated PostgreSQL exposed to `0.0.0.0/0`, matching **ALPHV** targeting.\n3. **`sso.acme-fin.com`** — Correlated **LummaC2** stealer session cookie alert.\n\n**Next step:** Patch PAN-OS edge gateways first and enforce IP allowlisting on `5432/tcp`.",
            createdAt: "10:43 AM",
            referencedAssets: [
              "vpn.eu.acme-fin.com",
              "staging-db-02.paybridge-eu.io",
              "sso.acme-fin.com",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "thread-2",
    title: "TLS & Certificate Expiry Plan",
    updatedAt: "1h ago",
    agent: "Auto",
    messages: [
      {
        id: "m-3",
        role: "user",
        activeVersionIdx: 0,
        versions: [
          {
            id: "v-3a",
            content: "/tls Summarize expiring certificates and weak cipher suites",
            createdAt: "9:15 AM",
            attachments: [
              { id: "att-2", name: "tls-inventory.csv", size: "128 KB", kind: "spreadsheet" },
            ],
          },
        ],
      },
      {
        id: "m-4",
        role: "assistant",
        activeVersionIdx: 0,
        versions: [
          {
            id: "v-4a",
            content:
              "**27 TLS certificates** observed in the last 30 days:\n\n- **2** already expired\n- **9** expire within **30 days** (`jenkins-legacy.acme-fin.com` in **9d** with weak **TLS 1.1**)\n- **14** expire within **90 days**\n- **2** healthy (> 90 days)",
            createdAt: "9:15 AM",
            referencedAssets: ["jenkins-legacy.acme-fin.com"],
          },
        ],
      },
    ],
  },
  {
    id: "thread-3",
    title: "Shadow IT Database Review",
    updatedAt: "Yesterday",
    agent: "ASM analyst",
    messages: [
      {
        id: "m-5",
        role: "user",
        activeVersionIdx: 0,
        versions: [
          {
            id: "v-5a",
            content: "/shadow-it Check unmanaged databases and upload review screenshot",
            createdAt: "Yesterday",
            mentions: [{ id: "tech-postgres", label: "PostgreSQL", kind: "tech" }],
            attachments: [
              { id: "att-3", name: "postgres-banner.png", size: "312 KB", kind: "image" },
            ],
          },
        ],
      },
      {
        id: "m-6",
        role: "assistant",
        activeVersionIdx: 0,
        versions: [
          {
            id: "v-6a",
            content:
              "Detected **1 unmanaged PostgreSQL instance** (`staging-db-02.paybridge-eu.io:5432`) and **1 open Redis cache** (`redis-cache-03.acme-fin.com:6379`). Restrict inbound firewall rules to internal VPC CIDR blocks immediately.",
            createdAt: "Yesterday",
            referencedAssets: ["staging-db-02.paybridge-eu.io", "redis-cache-03.acme-fin.com"],
          },
        ],
      },
    ],
  },
]

/* ==========================================================================
   Main Component
   ========================================================================== */

export function AskAiChat() {
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS)
  const [activeThreadId, setActiveThreadId] = useState<string>(INITIAL_THREADS[0].id)
  const [historyOpen, setHistoryOpen] = useState<boolean>(true)
  const [renamingThreadId, setRenamingThreadId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState<string>("")
  const [turboMode, setTurboMode] = useState<boolean>(false)
  const [agentFilter, setAgentFilter] = useState<string>("All agents")
  const [selectMode, setSelectMode] = useState<boolean>(false)
  const [selectedThreadIds, setSelectedThreadIds] = useState<Set<string>>(() => new Set())
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set())
  const [folders, setFolders] = useState<ChatFolder[]>([])
  const [creatingFolder, setCreatingFolder] = useState<boolean>(false)
  const [newFolderName, setNewFolderName] = useState<string>("")
  const [draggingThreadId, setDraggingThreadId] = useState<string | null>(null)
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)

  const agentOptions = useMemo(() => {
    const names = Array.from(new Set(threads.map((t) => t.agent || "Auto")))
    return ["All agents", ...names]
  }, [threads])

  const filteredThreads = useMemo(() => {
    if (agentFilter === "All agents") return threads
    return threads.filter((t) => (t.agent || "Auto") === agentFilter)
  }, [threads, agentFilter])

  const ungroupedThreads = useMemo(
    () => filteredThreads.filter((t) => !t.folderId),
    [filteredThreads]
  )

  const handleCreateFolder = () => {
    const name = newFolderName.trim()
    if (!name) {
      setCreatingFolder(false)
      return
    }
    const id = nextId("folder")
    setFolders((prev) => [...prev, { id, name }])
    setNewFolderName("")
    setCreatingFolder(false)
  }

  const handleDeleteFolder = (folderId: string) => {
    setFolders((prev) => prev.filter((f) => f.id !== folderId))
    setThreads((prev) =>
      prev.map((t) => (t.folderId === folderId ? { ...t, folderId: undefined } : t))
    )
  }

  const handleNewThreadInFolder = (folderId: string) => {
    const id = `thread-${Date.now()}`
    const newThread: ChatThread = {
      id,
      title: "New conversation",
      updatedAt: "Just now",
      agent: agentFilter === "All agents" ? "Auto" : agentFilter,
      folderId,
      messages: [],
    }
    setThreads((prev) => [newThread, ...prev])
    setActiveThreadId(id)
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      next.delete(folderId)
      return next
    })
  }

  const handleMoveThreadToFolder = (threadId: string, folderId?: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, folderId } : t))
    )
    if (folderId) {
      setCollapsedGroups((prev) => {
        const next = new Set(prev)
        next.delete(folderId)
        return next
      })
    }
  }

  const toggleThreadSelection = (id: string) => {
    setSelectedThreadIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleGroupCollapsed = (group: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(group)) next.delete(group)
      else next.add(group)
      return next
    })
  }

  const handleBulkDeleteThreads = () => {
    if (selectedThreadIds.size === 0) return
    setThreads((prev) => {
      const remaining = prev.filter((t) => !selectedThreadIds.has(t.id))
      if (remaining.length === 0) {
        const fallback: ChatThread = {
          id: `thread-${Date.now()}`,
          title: "New conversation",
          updatedAt: "Just now",
          agent: "Auto",
          messages: [],
        }
        setActiveThreadId(fallback.id)
        return [fallback]
      }
      if (selectedThreadIds.has(activeThreadId)) {
        setActiveThreadId(remaining[0].id)
      }
      return remaining
    })
    setSelectedThreadIds(new Set())
    setSelectMode(false)
  }

  const [input, setInput] = useState<string>("")
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>([])
  const [pendingMentions, setPendingMentions] = useState<ChatMention[]>([])
  const [dragOver, setDragOver] = useState<boolean>(false)

  const [slashOpen, setSlashOpen] = useState<boolean>(false)
  const [mentionOpen, setMentionOpen] = useState<boolean>(false)
  const [mentionTab, setMentionTab] = useState<"all" | "asset" | "tech">("all")

  const [editingMsgId, setEditingMsgId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<string>("")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [previewAttachment, setPreviewAttachment] = useState<ChatAttachment | null>(null)
  const [previewMaximized, setPreviewMaximized] = useState<boolean>(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const idCounterRef = useRef<number>(100)
  const nextId = (prefix: string) => {
    idCounterRef.current += 1
    return `${prefix}-${idCounterRef.current}`
  }

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? null

  const filteredCommands = useMemo(() => {
    const q = input.startsWith("/") ? input.slice(1).split(" ")[0].toLowerCase() : ""
    return SLASH_COMMANDS.filter(
      (c) =>
        !q ||
        c.command.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q)
    )
  }, [input])

  const mentionCandidates = useMemo<ChatMention[]>(() => {
    const atIndex = input.lastIndexOf("@")
    const q =
      mentionOpen && atIndex !== -1
        ? input.slice(atIndex + 1).toLowerCase().trim()
        : ""

    const assets: ChatMention[] = ASM_SERVICES.slice(0, 12).map((s) => ({
      id: `ast-${s.id}`,
      label: `${s.host}`,
      kind: "asset",
      meta: s.riskLevel,
    }))
    const techs: ChatMention[] = TECH_CATALOG.map((t) => ({
      id: t.id,
      label: t.name,
      kind: "tech",
      meta: t.category,
    }))

    return [...assets, ...techs]
      .filter((m) => mentionTab === "all" || m.kind === mentionTab)
      .filter(
        (m) =>
          !q ||
          m.label.toLowerCase().includes(q) ||
          (m.meta?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 10)
  }, [input, mentionOpen, mentionTab])

  const handleInputChange = (val: string) => {
    setInput(val)
    if (val.startsWith("/") && !val.includes(" ")) {
      setSlashOpen(true)
      setMentionOpen(false)
    } else if (val.endsWith("@") || /@[a-zA-Z0-9._-]*$/.test(val)) {
      setMentionOpen(true)
      setSlashOpen(false)
    } else {
      setSlashOpen(false)
      setMentionOpen(false)
    }
  }

  const handleAddFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    Array.from(files).forEach((f) => {
      const kind = detectFileKind(f.name)
      const id = nextId("att")
      const previewUrl =
        kind === "image" || f.type === "application/pdf"
          ? URL.createObjectURL(f)
          : undefined
      const base: ChatAttachment = {
        id,
        name: f.name,
        size: formatBytes(f.size),
        kind,
        previewUrl,
      }
      if (kind === "document" || kind === "code" || kind === "spreadsheet") {
        f.text()
          .then((txt) => {
            setPendingAttachments((prev) => [
              ...prev,
              { ...base, previewText: txt.slice(0, 8000) },
            ])
          })
          .catch(() => setPendingAttachments((prev) => [...prev, base]))
      } else {
        setPendingAttachments((prev) => [...prev, base])
      }
    })
  }

  const handleInsertMention = (item: ChatMention) => {
    setPendingMentions((prev) =>
      prev.some((m) => m.id === item.id) ? prev : [...prev, item]
    )
    setInput((prev) => prev.replace(/@[a-zA-Z0-9._-]*$/, "").trimEnd() + (prev.length > 1 ? " " : ""))
    setMentionOpen(false)
  }

  const handleInsertSlash = (cmd: SlashCommandItem) => {
    setInput(cmd.template)
    setSlashOpen(false)
  }

  const handleNewThread = () => {
    const id = `thread-${Date.now()}`
    const newThread: ChatThread = {
      id,
      title: "New conversation",
      updatedAt: "Just now",
      agent: agentFilter === "All agents" ? "Auto" : agentFilter,
      messages: [],
    }
    setThreads((prev) => [newThread, ...prev])
    setActiveThreadId(id)
    setInput("")
    setPendingAttachments([])
    setPendingMentions([])
  }

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id)
      if (remaining.length === 0) {
        const fresh: ChatThread = {
          id: `thread-${Date.now()}`,
          title: "New security inquiry",
          updatedAt: "Just now",
          messages: [],
        }
        setActiveThreadId(fresh.id)
        return [fresh]
      }
      if (activeThreadId === id) {
        setActiveThreadId(remaining[0].id)
      }
      return remaining
    })
  }

  const handleDuplicateThread = (thread: ChatThread) => {
    const copy: ChatThread = {
      ...thread,
      id: nextId("thread"),
      title: `${thread.title} (Copy)`,
      updatedAt: "Just now",
      messages: thread.messages.map((m) => ({
        ...m,
        versions: m.versions.map((v) => ({ ...v })),
      })),
    }
    setThreads((prev) => [copy, ...prev])
    setActiveThreadId(copy.id)
  }

  const handleExportThread = (thread: ChatThread) => {
    const md = thread.messages
      .map((m) => {
        const v = m.versions[m.activeVersionIdx]
        return `## ${m.role === "user" ? "Analyst" : "Acme AI"} (${v.createdAt})\n\n${v.content}\n`
      })
      .join("\n---\n\n")
    const blob = new Blob([`# ${thread.title}\n\n${md}`], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${thread.title.toLowerCase().replace(/\s+/g, "-")}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed && pendingAttachments.length === 0) return
    if (!activeThread || isLoading) return

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: "user",
      activeVersionIdx: 0,
      versions: [
        {
          id: `ver-${Date.now()}-u`,
          content: trimmed || "Analyze attached files",
          createdAt: now,
          attachments: pendingAttachments.length > 0 ? [...pendingAttachments] : undefined,
          mentions: pendingMentions.length > 0 ? [...pendingMentions] : undefined,
        },
      ],
    }

    const usedMentions = [...pendingMentions]
    const usedAttachments = [...pendingAttachments]

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              title:
                t.messages.length === 0
                  ? (trimmed || usedAttachments[0]?.name || "New inquiry").slice(0, 34)
                  : t.title,
              updatedAt: "Just now",
              messages: [...t.messages, userMsg],
            }
          : t
      )
    )

    setInput("")
    setPendingAttachments([])
    setPendingMentions([])
    setSlashOpen(false)
    setMentionOpen(false)
    setIsLoading(true)

    setTimeout(() => {
      const reply = generateAssistantReply(trimmed, usedMentions, usedAttachments)
      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: "assistant",
        activeVersionIdx: 0,
        versions: [
          {
            id: `ver-${Date.now()}-a`,
            content: reply.content,
            createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            referencedAssets: reply.referencedAssets,
          },
        ],
      }
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? { ...t, updatedAt: "Just now", messages: [...t.messages, assistantMsg] }
            : t
        )
      )
      setIsLoading(false)
    }, 450)
  }

  const handleSaveEditMessage = (msgId: string) => {
    const trimmed = editDraft.trim()
    if (!trimmed || !activeThread) return
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeThread.id) return t
        return {
          ...t,
          updatedAt: "Just now",
          messages: t.messages.map((m) => {
            if (m.id !== msgId) return m
            const prevVer = m.versions[m.activeVersionIdx]
            const newVer: MessageVersion = {
              ...prevVer,
              id: `ver-${Date.now()}`,
              content: trimmed,
              createdAt: now,
            }
            const nextVersions = [...m.versions, newVer]
            return { ...m, versions: nextVersions, activeVersionIdx: nextVersions.length - 1 }
          }),
        }
      })
    )
    setEditingMsgId(null)
    setEditDraft("")
  }

  const handleRegenerate = (msgId: string, promptIdx: number) => {
    if (!activeThread) return
    const priorUser = activeThread.messages[promptIdx - 1]
    const priorText = priorUser?.versions[priorUser.activeVersionIdx]?.content ?? ""
    const reply = generateAssistantReply(
      priorText,
      priorUser?.versions[priorUser.activeVersionIdx]?.mentions ?? [],
      priorUser?.versions[priorUser.activeVersionIdx]?.attachments ?? []
    )

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeThread.id) return t
        return {
          ...t,
          messages: t.messages.map((m) => {
            if (m.id !== msgId) return m
            const nextVer: MessageVersion = {
              id: `ver-${Date.now()}`,
              content: `${reply.content}\n\n_Alternative synthesis v${m.versions.length + 1}_`,
              createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              referencedAssets: reply.referencedAssets,
            }
            const nextVersions = [...m.versions, nextVer]
            return { ...m, versions: nextVersions, activeVersionIdx: nextVersions.length - 1 }
          }),
        }
      })
    )
  }

  const handleSwitchVersion = (msgId: string, delta: number) => {
    if (!activeThread) return
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeThread.id) return t
        return {
          ...t,
          messages: t.messages.map((m) => {
            if (m.id !== msgId) return m
            const nextIdx = Math.max(0, Math.min(m.versions.length - 1, m.activeVersionIdx + delta))
            return { ...m, activeVersionIdx: nextIdx }
          }),
        }
      })
    )
  }

  const handleDeleteMessage = (msgId: string) => {
    if (!activeThread) return
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, messages: t.messages.filter((m) => m.id !== msgId) }
          : t
      )
    )
  }

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-card">
      {/* Collapsible Chat History Sidebar */}
      {historyOpen && (
        <aside className="flex w-[248px] shrink-0 flex-col border-r border-border bg-muted/30">
          {/* Top Sidebar Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <span className="text-[12px] font-semibold tracking-[-0.01em] text-foreground">
              Chat history
            </span>
            <button
              type="button"
              aria-label="Hide history"
              onClick={() => setHistoryOpen(false)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-opacity hover:opacity-90"
            >
              <SidebarCollapseIcon collapsed={false} />
            </button>
          </div>

          {/* New Conversation + Agent Filter + Count/Select Controls */}
          <div className="shrink-0 space-y-2 border-b border-border p-2.5">
            <button
              type="button"
              onClick={handleNewThread}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New conversation</span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Filter by agent"
                className="flex h-8 w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-accent/50 focus:border-ring focus:outline-none"
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <Bot className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{agentFilter}</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-[228px] rounded-xl border-border bg-popover p-1 text-popover-foreground shadow-lg"
              >
                {agentOptions.map((opt) => {
                  const selected = agentFilter === opt
                  return (
                    <DropdownMenuItem
                      key={opt}
                      onClick={() => setAgentFilter(opt)}
                      className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] ${
                        selected ? "bg-accent font-medium text-accent-foreground" : ""
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Bot className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{opt}</span>
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 text-primary" />}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex items-center justify-between px-0.5 pt-0.5 text-[11px] text-muted-foreground">
              <span className="tabular-nums">{filteredThreads.length} total</span>
              <div className="flex items-center gap-1.5">
                {selectMode && selectedThreadIds.size > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkDeleteThreads}
                    className="rounded px-1.5 py-0.5 text-[11px] font-medium text-destructive hover:bg-destructive/10"
                  >
                    Delete ({selectedThreadIds.size})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectMode((v) => !v)
                    setSelectedThreadIds(new Set())
                  }}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <ListChecks className="h-3 w-3" />
                  <span>{selectMode ? "Done" : "Select"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Top-to-Bottom Chat History List (Ungrouped by default + Drag-and-Drop Folders) */}
          <div
            className={`min-h-0 flex-1 space-y-2 overflow-y-auto p-2 transition-colors ${
              dropTargetId === "ungrouped" ? "bg-primary/5 ring-1 ring-primary/30 ring-inset" : ""
            }`}
            onDragOver={(e) => {
              if (!draggingThreadId) return
              e.preventDefault()
              setDropTargetId("ungrouped")
            }}
            onDragLeave={() => {
              if (dropTargetId === "ungrouped") setDropTargetId(null)
            }}
            onDrop={(e) => {
              e.preventDefault()
              const id = e.dataTransfer.getData("text/plain") || draggingThreadId
              if (id) handleMoveThreadToFolder(id, undefined)
              setDraggingThreadId(null)
              setDropTargetId(null)
            }}
          >
            {/* User-Created Folders / Groups */}
            {folders.map((folder) => {
              const items = filteredThreads.filter((t) => t.folderId === folder.id)
              const isCollapsed = collapsedGroups.has(folder.id)
              const isDropActive = dropTargetId === folder.id

              return (
                <div
                  key={folder.id}
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setDropTargetId(folder.id)
                  }}
                  onDragLeave={(e) => {
                    e.stopPropagation()
                    if (dropTargetId === folder.id) setDropTargetId(null)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    const id = e.dataTransfer.getData("text/plain") || draggingThreadId
                    if (id) handleMoveThreadToFolder(id, folder.id)
                    setDraggingThreadId(null)
                    setDropTargetId(null)
                  }}
                  className={`space-y-0.5 rounded-lg p-1 transition-all ${
                    isDropActive
                      ? "bg-primary/10 ring-2 ring-primary/50"
                      : "bg-muted/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 rounded-md px-1.5 py-1">
                    <button
                      type="button"
                      onClick={() => toggleGroupCollapsed(folder.id)}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[11.5px] font-medium text-foreground hover:text-primary"
                    >
                      <ChevronDown
                        className={`h-3 w-3 shrink-0 text-muted-foreground transition-transform ${
                          isCollapsed ? "-rotate-90" : ""
                        }`}
                      />
                      <Folder className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="truncate">{folder.name}</span>
                      <span className="text-[10px] tabular-nums text-muted-foreground">
                        {items.length}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        title="New chat in group"
                        aria-label={`New chat in ${folder.name}`}
                        onClick={() => handleNewThreadInFolder(folder.id)}
                        className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete group"
                        aria-label={`Delete ${folder.name}`}
                        onClick={() => handleDeleteFolder(folder.id)}
                        className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {!isCollapsed && (
                    <div className="space-y-0.5 pl-1.5">
                      {items.length === 0 ? (
                        <div className="rounded-md border border-dashed border-border/80 px-2.5 py-2 text-center text-[10.5px] text-muted-foreground">
                          Drag a chat here or click +
                        </div>
                      ) : (
                        items.map((thread) => {
                          const isActive = thread.id === activeThread?.id
                          const isRenaming = renamingThreadId === thread.id
                          const isSelected = selectedThreadIds.has(thread.id)

                          return (
                            <div
                              key={thread.id}
                              draggable={!isRenaming && !selectMode}
                              onDragStart={(e) => {
                                setDraggingThreadId(thread.id)
                                e.dataTransfer.setData("text/plain", thread.id)
                                e.dataTransfer.effectAllowed = "move"
                              }}
                              onDragEnd={() => {
                                setDraggingThreadId(null)
                                setDropTargetId(null)
                              }}
                              onClick={() => {
                                if (isRenaming) return
                                if (selectMode) {
                                  toggleThreadSelection(thread.id)
                                } else {
                                  setActiveThreadId(thread.id)
                                }
                              }}
                              className={`group flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2.5 py-2 transition-colors ${
                                isActive && !selectMode
                                  ? "bg-accent text-accent-foreground"
                                  : isSelected
                                    ? "bg-primary/12 text-foreground ring-1 ring-primary/30"
                                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                              }`}
                            >
                              {selectMode && (
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleThreadSelection(thread.id)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="h-3.5 w-3.5 shrink-0 accent-primary"
                                />
                              )}

                              <div className="min-w-0 flex-1">
                                {isRenaming ? (
                                  <input
                                    autoFocus
                                    value={renameDraft}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => setRenameDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        setThreads((prev) =>
                                          prev.map((t) =>
                                            t.id === thread.id
                                              ? { ...t, title: renameDraft.trim() || t.title }
                                              : t
                                          )
                                        )
                                        setRenamingThreadId(null)
                                      }
                                      if (e.key === "Escape") setRenamingThreadId(null)
                                    }}
                                    onBlur={() => setRenamingThreadId(null)}
                                    className="w-full rounded border border-border bg-background px-1.5 py-0.5 text-[12px] text-foreground focus:outline-none"
                                  />
                                ) : (
                                  <>
                                    <div className="truncate text-[12px] font-medium text-foreground">
                                      {thread.title}
                                    </div>
                                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                      <span>{thread.updatedAt}</span>
                                      <span className="opacity-60">#{thread.id.replace("thread-", "")}</span>
                                    </div>
                                  </>
                                )}
                              </div>

                              {!selectMode && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger
                                    aria-label="Conversation options"
                                    onClick={(e) => e.stopPropagation()}
                                    className="rounded p-1 text-muted-foreground opacity-70 transition-opacity hover:bg-background hover:text-foreground group-hover:opacity-100"
                                  >
                                    <MoreHorizontal className="h-3.5 w-3.5" />
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-40 rounded-xl border-border bg-popover p-1">
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setRenamingThreadId(thread.id)
                                        setRenameDraft(thread.title)
                                      }}
                                      className="cursor-pointer rounded-lg text-[12px]"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                      <span>Rename</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleDuplicateThread(thread)}
                                      className="cursor-pointer rounded-lg text-[12px]"
                                    >
                                      <CopyPlus className="h-3.5 w-3.5" />
                                      <span>Duplicate</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleMoveThreadToFolder(thread.id, undefined)}
                                      className="cursor-pointer rounded-lg text-[12px]"
                                    >
                                      <Folder className="h-3.5 w-3.5" />
                                      <span>Move out</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleExportThread(thread)}
                                      className="cursor-pointer rounded-lg text-[12px]"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                      <span>Export .md</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      variant="destructive"
                                      onClick={() => handleDeleteThread(thread.id)}
                                      className="cursor-pointer rounded-lg text-[12px]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      <span>Delete</span>
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Flat Ungrouped Chats List */}
            <div className="space-y-0.5">
              {ungroupedThreads.map((thread) => {
                const isActive = thread.id === activeThread?.id
                const isRenaming = renamingThreadId === thread.id
                const isSelected = selectedThreadIds.has(thread.id)

                return (
                  <div
                    key={thread.id}
                    draggable={!isRenaming && !selectMode}
                    onDragStart={(e) => {
                      setDraggingThreadId(thread.id)
                      e.dataTransfer.setData("text/plain", thread.id)
                      e.dataTransfer.effectAllowed = "move"
                    }}
                    onDragEnd={() => {
                      setDraggingThreadId(null)
                      setDropTargetId(null)
                    }}
                    onClick={() => {
                      if (isRenaming) return
                      if (selectMode) {
                        toggleThreadSelection(thread.id)
                      } else {
                        setActiveThreadId(thread.id)
                      }
                    }}
                    className={`group flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2.5 py-2 transition-colors ${
                      isActive && !selectMode
                        ? "bg-accent text-accent-foreground"
                        : isSelected
                          ? "bg-primary/12 text-foreground ring-1 ring-primary/30"
                          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                    } ${draggingThreadId === thread.id ? "opacity-50" : ""}`}
                  >
                    {selectMode && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleThreadSelection(thread.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-3.5 w-3.5 shrink-0 accent-primary"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      {isRenaming ? (
                        <input
                          autoFocus
                          value={renameDraft}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              setThreads((prev) =>
                                prev.map((t) =>
                                  t.id === thread.id
                                    ? { ...t, title: renameDraft.trim() || t.title }
                                    : t
                                )
                              )
                              setRenamingThreadId(null)
                            }
                            if (e.key === "Escape") setRenamingThreadId(null)
                          }}
                          onBlur={() => setRenamingThreadId(null)}
                          className="w-full rounded border border-border bg-background px-1.5 py-0.5 text-[12px] text-foreground focus:outline-none"
                        />
                      ) : (
                        <>
                          <div className="truncate text-[12px] font-medium text-foreground">
                            {thread.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                            <span>{thread.updatedAt}</span>
                            <span className="opacity-60">#{thread.id.replace("thread-", "")}</span>
                          </div>
                        </>
                      )}
                    </div>

                    {!selectMode && (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label="Conversation options"
                          onClick={(e) => e.stopPropagation()}
                          className="rounded p-1 text-muted-foreground opacity-70 transition-opacity hover:bg-background hover:text-foreground group-hover:opacity-100"
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40 rounded-xl border-border bg-popover p-1">
                          <DropdownMenuItem
                            onClick={() => {
                              setRenamingThreadId(thread.id)
                              setRenameDraft(thread.title)
                            }}
                            className="cursor-pointer rounded-lg text-[12px]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Rename</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDuplicateThread(thread)}
                            className="cursor-pointer rounded-lg text-[12px]"
                          >
                            <CopyPlus className="h-3.5 w-3.5" />
                            <span>Duplicate</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleExportThread(thread)}
                            className="cursor-pointer rounded-lg text-[12px]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Export .md</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => handleDeleteThread(thread.id)}
                            className="cursor-pointer rounded-lg text-[12px]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Bottom Create Group / Folder Control */}
          <div className="shrink-0 border-t border-border p-2.5">
            {creatingFolder ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleCreateFolder()
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setCreatingFolder(false)
                      setNewFolderName("")
                    }
                  }}
                  placeholder="Group name..."
                  className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-primary px-2.5 text-[11.5px] font-medium text-primary-foreground hover:opacity-90"
                >
                  Add
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setCreatingFolder(true)}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background/70 px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
              >
                <FolderPlus className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Create group</span>
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Main AI Chat Area */}
      <div
        className={`relative flex min-w-0 flex-1 flex-col ${
          dragOver ? "ring-2 ring-primary ring-inset" : ""
        }`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          handleAddFiles(e.dataTransfer.files)
        }}
      >
        {!historyOpen && (
          <button
            type="button"
            aria-label="Open history"
            onClick={() => setHistoryOpen(true)}
            className="absolute top-3 left-3 z-20 inline-flex h-7 w-7 items-center justify-center rounded-md bg-card/85 text-muted-foreground backdrop-blur transition-opacity hover:opacity-90"
          >
            <SidebarCollapseIcon collapsed={true} />
          </button>
        )}

        {/* Prompt Kit Scrollable Chat Thread */}
        <div className="relative min-h-0 flex-1">
          <ChatContainerRoot className="h-full px-5 py-6">
            <ChatContainerContent className="mx-auto max-w-3xl gap-7">
              {activeThread && activeThread.messages.length === 0 ? (
                <div className="flex min-h-[340px] flex-col items-center justify-center px-4 py-12 text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-muted/60 text-primary">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-foreground">
                    Ask about your attack surface
                  </h2>
                  <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-muted-foreground">
                    Assets, services, web addresses, certificates, findings, exposures and changes.
                  </p>
                  <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      "What needs attention first?",
                      "Which certificates are expired or ending soon?",
                      "Which risky ports are open to the internet?",
                      "What changed on the attack surface recently?",
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => setInput(prompt)}
                        className="rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-left text-[12.5px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeThread?.messages.map((msg, msgIdx) => {
                  const version = msg.versions[msg.activeVersionIdx]
                  const isUser = msg.role === "user"
                  const isEditing = editingMsgId === msg.id

                  return (
                    <Message
                      key={msg.id}
                      className={`group flex flex-col gap-1.5 ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div className={`flex w-full gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}>
                        {!isUser && (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
                            <Bot className="h-3.5 w-3.5 text-primary" />
                          </div>
                        )}

                        <div
                          className={`flex max-w-[85%] flex-col gap-1.5 ${
                            isUser ? "items-end" : "items-start"
                          }`}
                        >
                          {/* Mentions & File Attachment Chips above message */}
                          {((version.mentions?.length ?? 0) > 0 ||
                            (version.attachments?.length ?? 0) > 0) && (
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {version.mentions?.map((m) => (
                                <span
                                  key={m.id}
                                  className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground"
                                >
                                  {m.kind === "tech" ? (
                                    <TechIconBadge name={m.label} />
                                  ) : (
                                    <Globe className="h-3 w-3 text-primary" />
                                  )}
                                  @{m.label}
                                </span>
                              ))}
                              {version.attachments?.map((att) => (
                                <button
                                  key={att.id}
                                  type="button"
                                  onClick={() => {
                                    setPreviewMaximized(false)
                                    setPreviewAttachment(att)
                                  }}
                                  title="Open file preview"
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] text-foreground transition-colors hover:border-ring hover:bg-accent"
                                >
                                  <FileTypeIcon kind={att.kind} />
                                  <span className="max-w-[140px] truncate">{att.name}</span>
                                  <span className="text-[10px] text-muted-foreground">{att.size}</span>
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Inline Edit Mode for User Prompts */}
                          {isEditing ? (
                            <div className="w-full min-w-[260px] rounded-xl border border-border bg-muted p-2.5">
                              <textarea
                                autoFocus
                                rows={3}
                                value={editDraft}
                                onChange={(e) => setEditDraft(e.target.value)}
                                className="w-full resize-none bg-transparent text-[13px] text-foreground focus:outline-none"
                              />
                              <div className="mt-2 flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingMsgId(null)}
                                  className="rounded-md border border-border px-2.5 py-1 text-[11.5px] text-muted-foreground hover:text-foreground"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditMessage(msg.id)}
                                  className="rounded-md bg-primary px-2.5 py-1 text-[11.5px] font-medium text-primary-foreground"
                                >
                                  Save new version
                                </button>
                              </div>
                            </div>
                          ) : (
                            <MessageContent
                              markdown={!isUser}
                              className={
                                isUser
                                  ? "rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-[13.5px] leading-relaxed text-primary-foreground"
                                  : "w-full space-y-3 rounded-2xl rounded-tl-sm border border-border bg-muted/50 px-5 py-4 text-[13.5px] leading-7 text-foreground prose-sm dark:prose-invert [&_h1]:mt-4 [&_h2]:mt-4 [&_h3]:mt-3 [&_li]:leading-7 [&_ol]:my-3 [&_ol]:space-y-1.5 [&_p]:leading-7 [&_pre]:my-3 [&_ul]:my-3 [&_ul]:space-y-1.5"
                              }
                            >
                              {version.content}
                            </MessageContent>
                          )}

                          {/* Message Actions + Version Switcher + Three-Dots Menu */}
                          <MessageActions className="gap-0.5 text-[10.5px] opacity-75 transition-opacity group-hover:opacity-100">
                            {msg.versions.length > 1 && (
                              <div className="mr-1 inline-flex items-center gap-0.5 rounded border border-border bg-muted px-0.5 py-0.5 tabular-nums text-foreground">
                                <button
                                  type="button"
                                  aria-label="Prev"
                                  disabled={msg.activeVersionIdx === 0}
                                  onClick={() => handleSwitchVersion(msg.id, -1)}
                                  className="rounded p-0.5 hover:bg-background disabled:opacity-30"
                                >
                                  <ChevronLeft className="h-2.5 w-2.5" />
                                </button>
                                <span className="px-0.5 text-[10px]">
                                  {msg.activeVersionIdx + 1}/{msg.versions.length}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Next"
                                  disabled={msg.activeVersionIdx === msg.versions.length - 1}
                                  onClick={() => handleSwitchVersion(msg.id, 1)}
                                  className="rounded p-0.5 hover:bg-background disabled:opacity-30"
                                >
                                  <ChevronRight className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            )}

                            <MessageAction tooltip={copiedId === msg.id ? "Copied" : "Copy"} className="px-1.5 py-0.5 text-[10.5px]">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, version.content)}
                                className="rounded p-1 hover:bg-accent hover:text-foreground"
                              >
                                {copiedId === msg.id ? (
                                  <Check className="h-3 w-3 text-emerald-500" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </MessageAction>

                            {isUser ? (
                              <MessageAction tooltip="Edit" className="px-1.5 py-0.5 text-[10.5px]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMsgId(msg.id)
                                    setEditDraft(version.content)
                                  }}
                                  className="rounded p-1 hover:bg-accent hover:text-foreground"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                              </MessageAction>
                            ) : (
                              <MessageAction tooltip="Retry" className="px-1.5 py-0.5 text-[10.5px]">
                                <button
                                  type="button"
                                  onClick={() => handleRegenerate(msg.id, msgIdx)}
                                  className="rounded p-1 hover:bg-accent hover:text-foreground"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              </MessageAction>
                            )}

                            <MessageAction tooltip="Delete" className="px-1.5 py-0.5 text-[10.5px]">
                              <button
                                type="button"
                                aria-label="Delete"
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="rounded p-1 hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </MessageAction>

                            <span className="ml-1 text-[10px] text-muted-foreground">
                              {version.createdAt}
                            </span>
                          </MessageActions>
                        </div>
                      </div>
                    </Message>
                  )
                })
              )}
              <ChatContainerScrollAnchor />
            </ChatContainerContent>
            <div className="absolute right-4 bottom-3 z-10">
              <ScrollButton className="border-border bg-card text-foreground shadow-lg" />
            </div>
          </ChatContainerRoot>
        </div>

        {/* Borderless Seamless Prompt Kit Composer */}
        <div className="relative shrink-0 bg-card px-4 pt-1 pb-3">
          {/* Slash Commands Popover */}
          {slashOpen && (
            <div className="absolute right-4 bottom-full left-4 z-30 mx-auto mb-2 max-w-3xl overflow-hidden rounded-xl border border-border bg-popover shadow-2xl">
              <div className="flex items-center justify-between border-b border-border px-3 py-1.5 text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                <span>Slash Commands</span>
                <button
                  type="button"
                  onClick={() => setSlashOpen(false)}
                  className="rounded p-0.5 hover:bg-accent hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="grid max-h-[210px] grid-cols-1 gap-0.5 overflow-y-auto p-1.5 sm:grid-cols-2">
                {filteredCommands.map((cmd) => (
                  <button
                    key={cmd.command}
                    type="button"
                    onClick={() => handleInsertSlash(cmd)}
                    className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-accent"
                  >
                    <cmd.Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                        <span className="font-mono text-primary">{cmd.command}</span>
                        <span>· {cmd.label}</span>
                      </div>
                      <div className="truncate text-[11px] text-muted-foreground">
                        {cmd.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* @ Mentions Popover (Assets + Technologies with icons) */}
          {mentionOpen && (
            <div className="absolute right-4 bottom-full left-4 z-30 mx-auto mb-2 max-w-3xl overflow-hidden rounded-xl border border-border bg-popover shadow-2xl">
              <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
                <div className="flex items-center gap-1">
                  {(["all", "asset", "tech"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setMentionTab(tab)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                        mentionTab === tab
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      }`}
                    >
                      {tab === "all" ? "All" : tab === "asset" ? "Assets" : "Technologies"}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setMentionOpen(false)}
                  className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="max-h-[210px] space-y-0.5 overflow-y-auto p-1.5">
                {mentionCandidates.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleInsertMention(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors hover:bg-accent"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {item.kind === "tech" ? (
                        <TechIconBadge name={item.label} />
                      ) : (
                        <Globe className="h-3.5 w-3.5 shrink-0 text-primary" />
                      )}
                      <span className="truncate font-medium text-foreground">@{item.label}</span>
                    </div>
                    <span className="shrink-0 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {item.meta}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hidden Multi-File Input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              handleAddFiles(e.target.files)
              e.target.value = ""
            }}
          />

          <div className="mx-auto max-w-3xl">
            <PromptInput
              value={input}
              onValueChange={handleInputChange}
              isLoading={isLoading}
              onSubmit={handleSubmit}
              className="rounded-2xl border border-border bg-muted/40 p-2 shadow-sm focus-within:border-ring"
            >
              {/* Pending Attachment & Mention Chips */}
              {(pendingAttachments.length > 0 || pendingMentions.length > 0) && (
                <div className="mb-2 flex flex-wrap gap-1.5 px-1.5">
                  {pendingMentions.map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
                    >
                      {m.kind === "tech" ? (
                        <TechIconBadge name={m.label} />
                      ) : (
                        <Globe className="h-3 w-3 text-primary" />
                      )}
                      <span>@{m.label}</span>
                      <button
                        type="button"
                        onClick={() => setPendingMentions((prev) => prev.filter((x) => x.id !== m.id))}
                        className="ml-0.5 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {pendingAttachments.map((att) => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-foreground"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewMaximized(false)
                          setPreviewAttachment(att)
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 hover:underline"
                      >
                        <FileTypeIcon kind={att.kind} />
                        <span className="max-w-[140px] truncate">{att.name}</span>
                        <span className="text-[10px] text-muted-foreground">{att.size}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingAttachments((prev) => prev.filter((x) => x.id !== att.id))
                        }
                        className="ml-0.5 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <PromptInputTextarea
                placeholder="Ask about assets, CVEs, or type / for commands, @ for assets & tech..."
                className="min-h-[42px] bg-transparent px-2 text-[13px] text-foreground placeholder:text-muted-foreground"
              />

              <PromptInputActions className="mt-0.5 flex items-center justify-between px-1">
                <div className="flex items-center gap-0.5">
                  <PromptInputAction tooltip="Attach" className="px-1.5 py-0.5 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                    </button>
                  </PromptInputAction>

                  <PromptInputAction tooltip="Commands" className="px-1.5 py-0.5 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => {
                        setSlashOpen((v) => !v)
                        setMentionOpen(false)
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <Slash className="h-3.5 w-3.5" />
                    </button>
                  </PromptInputAction>

                  <PromptInputAction tooltip="Mentions" className="px-1.5 py-0.5 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => {
                        setMentionOpen((v) => !v)
                        setSlashOpen(false)
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <AtSign className="h-3.5 w-3.5" />
                    </button>
                  </PromptInputAction>

                  <PromptInputAction
                    tooltip={turboMode ? "Turbo: On" : "Turbo: Off"}
                    className="px-1.5 py-0.5 text-[10.5px]"
                  >
                    <button
                      type="button"
                      aria-label="Toggle Turbo mode"
                      aria-pressed={turboMode}
                      onClick={() => setTurboMode((v) => !v)}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                        turboMode
                          ? "border border-primary/40 bg-primary/15 text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      }`}
                    >
                      {/* Based on Zap by scarlab (MIT), https://github.com/la-moore/scarlab-icons - modified */}
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
                        <path
                          d="M14 1L5 14H11L10 23L19 10H13Z"
                          fill={turboMode ? "currentColor" : "none"}
                          stroke={turboMode ? "none" : "currentColor"}
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </PromptInputAction>
                </div>

                
                  <button
                    type="button"
                    disabled={isLoading || (!input.trim() && pendingAttachments.length === 0)}
                    onClick={handleSubmit}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
              </PromptInputActions>
            </PromptInput>
          </div>
        </div>
      </div>

      {/* Centered Attachment Reader Dialog with Maximize Toggle */}
      {previewAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewAttachment.name}`}
          onClick={() => setPreviewAttachment(null)}
          onKeyDown={(e) => e.key === "Escape" && setPreviewAttachment(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px] animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl transition-all duration-200 animate-in zoom-in-95 ${
              previewMaximized
                ? "h-[92vh] w-[94vw] max-w-none"
                : "h-[70vh] max-h-[620px] w-full max-w-2xl"
            }`}
          >
            {/* Dialog Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <FileTypeIcon kind={previewAttachment.kind} className="h-4 w-4 shrink-0" />
                <span className="truncate text-[13px] font-semibold text-foreground">
                  {previewAttachment.name}
                </span>
                <span className="shrink-0 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
                  {previewAttachment.size}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={previewMaximized ? "Restore dialog" : "Maximize dialog"}
                  title={previewMaximized ? "Restore" : "Maximize"}
                  onClick={() => setPreviewMaximized((v) => !v)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {previewMaximized ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Close preview"
                  title="Close"
                  onClick={() => setPreviewAttachment(null)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Reader Content Area */}
            <div className="min-h-0 flex-1 overflow-auto bg-muted/20 p-5">
              {previewAttachment.kind === "image" && previewAttachment.previewUrl ? (
                <div className="flex h-full items-center justify-center">
                  <img
                    src={previewAttachment.previewUrl}
                    alt={previewAttachment.name}
                    className="max-h-full max-w-full rounded-lg border border-border object-contain shadow-lg"
                  />
                </div>
              ) : previewAttachment.previewUrl && previewAttachment.name.toLowerCase().endsWith(".pdf") ? (
                <iframe
                  src={previewAttachment.previewUrl}
                  title={previewAttachment.name}
                  className="h-full w-full rounded-lg border border-border bg-white"
                />
              ) : (
                <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-4">
                  <div className="mb-2 flex items-center justify-between border-b border-border pb-2 text-[11px] text-muted-foreground">
                    <span>{previewAttachment.name}</span>
                    <span className="uppercase">{previewAttachment.kind} preview</span>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-foreground">
                    {previewAttachment.previewText ??
                      (previewAttachment.kind === "image"
                        ? "Sample captured image artifact ready for inspection.\nUpload a local PNG/JPG image to view full-resolution pixels inside this reader."
                        : previewAttachment.kind === "archive"
                          ? `Archive manifest: ${previewAttachment.name} (${previewAttachment.size})\n\n├── scan-results.json      (1.8 MB)\n├── open-ports.csv         (420 KB)\n├── tls-certificates.json  (310 KB)\n└── screenshots/\n    ├── vpn-portal.png\n    └── jenkins-console.png`
                          : previewAttachment.kind === "spreadsheet"
                            ? `host,port,tls_version,days_remaining,status\nvpn.eu.acme-fin.com,443,TLS 1.3,142,Healthy\njenkins-legacy.acme-fin.com,8080,TLS 1.1,9,Expiring\nstaging-db-02.paybridge-eu.io,5432,None,0,Open DB\napi-v1.acme-fin.com,443,TLS 1.2,18,Expiring`
                            : `File: ${previewAttachment.name}\nSize: ${previewAttachment.size}\n\nUpload a local PDF, TXT, MD, CSV, or JSON file to inspect its live contents inside this reader.`)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
