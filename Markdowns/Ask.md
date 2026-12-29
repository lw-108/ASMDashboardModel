# Ask Page

## Dependencies
```bash
npm install lucide-react use-stick-to-bottom react-markdown remark-gfm remark-breaks marked shiki class-variance-authority clsx tailwind-merge @base-ui/react
```

## Files to Copy
- `src/components/AskAiChat.tsx`



- `src/components/slash.tsx`
- `src/components/TechIcon.tsx` *(optional — tech `@mentions`)*
- `src/components/icons.tsx` *(or replace `SidebarCollapseIcon` with `PanelLeft`)*
- `src/components/ui/chat-container.tsx`
- `src/components/ui/message.tsx`
- `src/components/ui/prompt-input.tsx`
- `src/components/ui/scroll-button.tsx`
- `src/components/ui/markdown.tsx`
- `src/components/ui/code-block.tsx`
- `src/components/ui/avatar.tsx`, `button.tsx`, `dropdown-menu.tsx`, `textarea.tsx`, `tooltip.tsx`
- `src/lib/utils.ts`

## Mock / Hardcoded Data to Replace
- `ASM_SERVICES` import (`mentionAssets` prop)
- `SLASH_COMMANDS` (`slashCommands` prop)
- `TECH_CATALOG` (`mentionTags` prop)
- `generateAssistantReply()` (`onSendMessage` async callback)
- `INITIAL_THREADS` / folders (`initialThreads` / `initialFolders` props)

## Key Sections
- Collapsible threads & folders sidebar
- Chat stream with markdown, code blocks, message versioning & actions
- Prompt input with attachments, `/` slash commands, and `@` mentions

## Code Paste Area

### `src/components/AskAiChat.tsx`
```tsx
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
import { TechIcon } from "@/components/TechIcon"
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
  return <TechIcon name={name} className="h-3.5 w-3.5 shrink-0" />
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
                    <Bot className="h-5 w-5" />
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

```

### `src/components/slash.tsx`
```tsx
import { createLucideIcon } from "lucide-react";

export const Slash = createLucideIcon("slash", [
  ["path",{"d":"M16 2 8 22","key":"j6pkey"}]
]);
```

### `src/components/TechIcon.tsx`
```tsx
import { useState } from "react"
import {
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Monitor,
  Server,
  Shield,
  Terminal,
  Wrench,
} from "lucide-react"

interface TechMeta {
  src?: string
  invertDark?: boolean
  slug?: string
  color?: string
  fallback: "cloud" | "code" | "cpu" | "db" | "globe" | "key" | "lock" | "mail" | "monitor" | "server" | "shield" | "terminal" | "wrench"
}

const TECH_RULES: Array<[RegExp, TechMeta]> = [
  [/nginx/i, { slug: "nginx", color: "009639", fallback: "server" }],
  [/openresty/i, { src: "/openresty.svg", fallback: "server" }],
  [/express/i, { src: "/express.svg", invertDark: true, fallback: "code" }],
  [/hsts/i, { src: "/hsts.svg", fallback: "lock" }],
  [/apache/i, { slug: "apache", color: "D22128", fallback: "server" }],
  [/argocd/i, { slug: "argo", color: "EF7B4D", fallback: "cpu" }],
  [/asp\.net/i, { slug: "dotnet", color: "512BD4", fallback: "code" }],
  [/aws\s*s3|\bs3\b/i, { src: "/aws-s3.svg", fallback: "cloud" }],
  [/aws/i, { slug: "amazonaws", color: "FF9900", fallback: "cloud" }],
  [/cloudflare/i, { slug: "cloudflare", color: "F38020", fallback: "cloud" }],
  [/docusaurus/i, { slug: "docusaurus", color: "3ECC5F", fallback: "code" }],
  [/envoy/i, { slug: "envoyproxy", color: "AC6199", fallback: "server" }],
  [/fastly/i, { slug: "fastly", color: "FF282D", fallback: "cloud" }],
  [/\bgo\b/i, { slug: "go", color: "00ADD8", fallback: "code" }],
  [/grafana/i, { slug: "grafana", color: "F46800", fallback: "monitor" }],
  [/graphql/i, { slug: "graphql", color: "E10098", fallback: "code" }],
  [/grpc/i, { slug: "grpc", color: "244C5A", fallback: "cpu" }],
  [/java\b/i, { slug: "openjdk", color: "ED8B00", fallback: "code" }],
  [/jenkins/i, { slug: "jenkins", color: "D24939", fallback: "wrench" }],
  [/jetty/i, { slug: "eclipsejetty", color: "F7941E", fallback: "server" }],
  [/jquery/i, { slug: "jquery", color: "0769AD", fallback: "code" }],
  [/keycloak/i, { slug: "keycloak", color: "4D9FDB", fallback: "key" }],
  [/kong/i, { slug: "kong", color: "003459", fallback: "server" }],
  [/kubernetes/i, { slug: "kubernetes", color: "326CE5", fallback: "cpu" }],
  [/laravel/i, { slug: "laravel", color: "FF2D20", fallback: "code" }],
  [/iis|windows server/i, { slug: "windows", color: "0078D6", fallback: "monitor" }],
  [/next\.js/i, { slug: "nextdotjs", color: "808080", fallback: "code" }],
  [/node\.js/i, { slug: "nodedotjs", color: "339933", fallback: "code" }],
  [/okta/i, { slug: "okta", color: "007DC1", fallback: "key" }],
  [/openssh/i, { slug: "gnubash", color: "4EAA25", fallback: "terminal" }],
  [/openssl/i, { slug: "openssl", color: "721412", fallback: "lock" }],
  [/openvpn/i, { slug: "openvpn", color: "EA7E20", fallback: "shield" }],
  [/pan-os|globalprotect/i, { slug: "paloaltonetworks", color: "FA582D", fallback: "shield" }],
  [/php/i, { slug: "php", color: "777BB4", fallback: "code" }],
  [/postfix|spf|dmarc/i, { fallback: "mail" }],
  [/postgresql/i, { slug: "postgresql", color: "4169E1", fallback: "db" }],
  [/prometheus/i, { slug: "prometheus", color: "E6522C", fallback: "monitor" }],
  [/react/i, { slug: "react", color: "61DAFB", fallback: "code" }],
  [/redis/i, { slug: "redis", color: "FF4438", fallback: "db" }],
  [/stripe/i, { slug: "stripe", color: "635BFF", fallback: "globe" }],
  [/swagger/i, { slug: "swagger", color: "85EA2D", fallback: "code" }],
  [/tailwind/i, { slug: "tailwindcss", color: "06B6D4", fallback: "code" }],
  [/ubuntu/i, { slug: "ubuntu", color: "E95420", fallback: "terminal" }],
  [/http\/3/i, { fallback: "globe" }],
  [/rdp/i, { fallback: "monitor" }],
  [/listacl/i, { fallback: "shield" }],
  [/tr-069/i, { fallback: "cpu" }],
]

function resolveTechMeta(name: string): TechMeta {
  for (const [re, meta] of TECH_RULES) {
    if (re.test(name)) return meta
  }
  return { fallback: "code" }
}

function FallbackIcon({
  kind,
  className,
}: {
  kind: TechMeta["fallback"]
  className: string
}) {
  switch (kind) {
    case "cloud":
      return <Cloud className={className} />
    case "cpu":
      return <Cpu className={className} />
    case "db":
      return <Database className={className} />
    case "globe":
      return <Globe className={className} />
    case "key":
      return <KeyRound className={className} />
    case "lock":
      return <Lock className={className} />
    case "mail":
      return <Mail className={className} />
    case "monitor":
      return <Monitor className={className} />
    case "server":
      return <Server className={className} />
    case "shield":
      return <Shield className={className} />
    case "terminal":
      return <Terminal className={className} />
    case "wrench":
      return <Wrench className={className} />
    default:
      return <Code2 className={className} />
  }
}

export function TechIcon({
  name,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  name: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const meta = resolveTechMeta(name)

  if ((!meta.src && !meta.slug) || failed) {
    return <FallbackIcon kind={meta.fallback} className={`${className} text-muted-foreground`} />
  }

  const src =
    meta.src ??
    (meta.color
      ? `https://cdn.simpleicons.org/${meta.slug}/${meta.color}`
      : `https://cdn.simpleicons.org/${meta.slug}`)

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} object-contain${meta.invertDark ? " dark:invert" : ""}`}
    />
  )
}

```

### `src/components/icons.tsx`
```tsx
import type { SVGProps } from "react"

const THEME_LOGO_SRC: Record<"gradient" | "mono" | "marine", string> = {
  gradient: "/Logogradient.svg",
  mono: "/Logoshadcn.svg",
  marine: "/Logomarine.svg",
}

export function AcmeTechLogo({
  className = "",
  colorTheme = "gradient",
}: {
  className?: string
  colorTheme?: "gradient" | "mono" | "marine"
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`} aria-label="Acme Tech">
      <img
        src={THEME_LOGO_SRC[colorTheme]}
        alt=""
        className="h-[24px] w-[24px] shrink-0 rounded-[6px]"
        aria-hidden="true"
      />
      <div className="flex items-baseline gap-1.5 leading-none">
        <span className="text-[16px] font-semibold tracking-[0.04em] text-[#FFFFFF]">ACME</span>
        <span className="text-[15px] font-normal tracking-[0.06em] text-[#85A5C8]">TECH</span>
      </div>
    </div>
  )
}

export type ExposureVectorIconKey = "cve" | "ports" | "cloud" | "web" | "tls"

export function ExposureVectorIcon({
  vector,
  className = "h-[24px] w-[24px]",
}: {
  vector: ExposureVectorIconKey
  className?: string
}) {
  if (vector === "cve") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className}>
        <path
          d="M14 3.5L22 6.6V13.4C22 18.6 18.5 22.8 14 24.5C9.5 22.8 6 18.6 6 13.4V6.6L14 3.5Z"
          fill="#C9585A"
          stroke="#F4F7FC"
          strokeWidth="1.3"
        />
        <rect x="13" y="8.8" width="2" height="6.2" rx="1" fill="#F4F7FC" />
        <circle cx="14" cy="18.2" r="1.25" fill="#F4F7FC" />
      </svg>
    )
  }

  if (vector === "ports") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className}>
        <rect x="4" y="5" width="20" height="7" rx="1.8" fill="#3E4F8F" stroke="#F4F7FC" strokeWidth="1.2" />
        <rect x="4" y="15.5" width="20" height="7" rx="1.8" fill="#5B7CFA" stroke="#F4F7FC" strokeWidth="1.2" />
        <circle cx="8" cy="8.5" r="1.3" fill="#F4F7FC" />
        <circle cx="8" cy="19" r="1.3" fill="#212735" />
        <rect x="12" y="7.7" width="8.5" height="1.6" rx="0.8" fill="#CBD5F5" />
        <rect x="12" y="18.2" width="6.5" height="1.6" rx="0.8" fill="#212735" />
      </svg>
    )
  }

  if (vector === "cloud") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className}>
        <path
          d="M8.5 21H19.8C22.2 21 24 19.2 24 16.9C24 14.8 22.4 13.1 20.3 12.9C19.7 9.5 16.8 7 13.3 7C9.4 7 6.3 10.1 6.3 14C6.3 14.3 6.3 14.5 6.4 14.8C4.9 15.4 4 16.8 4 18.4C4 19.9 5.3 21 8.5 21Z"
          fill="#3E4F8F"
          stroke="#F4F7FC"
          strokeWidth="1.25"
        />
        <rect x="11.5" y="13" width="5" height="5" rx="1.2" fill="#F4F7FC" />
        <circle cx="14" cy="15.5" r="1" fill="#364EE4" />
      </svg>
    )
  }

  if (vector === "web") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className}>
        <rect x="3.5" y="5.5" width="21" height="17" rx="2.5" fill="#3E4F8F" stroke="#F4F7FC" strokeWidth="1.25" />
        <rect x="3.5" y="5.5" width="21" height="4.8" rx="2" fill="#F4F7FC" />
        <path d="M10.5 14.5L8 16.8L10.5 19.1M17.5 14.5L20 16.8L17.5 19.1M15 13.8L13 19.8" stroke="#F4F7FC" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="6.5" y="12.5" width="15" height="11" rx="2.4" fill="#5B7CFA" stroke="#F4F7FC" strokeWidth="1.25" />
      <path d="M9.8 12.5V9.5C9.8 7.2 11.7 5.3 14 5.3C16.3 5.3 18.2 7.2 18.2 9.5V12.5" stroke="#F4F7FC" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="14" cy="17.8" r="1.7" fill="#212735" />
      <rect x="13.2" y="18.2" width="1.6" height="2.6" rx="0.8" fill="#212735" />
    </svg>
  )
}

export function GroupIbLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 112 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="GROUP-IB"
      {...props}
    >
      <path
        d="M11.6 5.6C10.9 4.5 9.6 3.9 7.8 3.9C4.7 3.9 2.7 5.8 2.7 10C2.7 14.2 4.7 16.1 7.8 16.1C10.3 16.1 11.9 14.8 12.1 12.4H7.6V10.1H14.8V11.8C14.8 16.1 12.2 18.6 7.8 18.6C3.1 18.6 0 15.5 0 10C0 4.5 3.1 1.4 7.8 1.4C11 1.4 13.3 2.8 14.3 5.1L11.6 5.6Z"
        fill="#FFFFFF"
      />
      <path
        d="M17.2 1.8H23.7C26.9 1.8 28.8 3.4 28.8 6.4C28.8 8.6 27.6 10.2 25.5 10.7L29.1 18.2H26L22.8 11.1H20V18.2H17.2V1.8ZM20 8.8H23.4C25.1 8.8 26 7.9 26 6.4C26 4.9 25.1 4.1 23.4 4.1H20V8.8Z"
        fill="#FFFFFF"
      />
      <path
        d="M38.3 1.4C43 1.4 46 4.5 46 10C46 15.5 43 18.6 38.3 18.6C33.6 18.6 30.6 15.5 30.6 10C30.6 4.5 33.6 1.4 38.3 1.4ZM38.3 16.1C41.4 16.1 43.2 14.1 43.2 10C43.2 5.9 41.4 3.9 38.3 3.9C35.2 3.9 33.4 5.9 33.4 10C33.4 14.1 35.2 16.1 38.3 16.1Z"
        fill="#FFFFFF"
      />
      <path
        d="M48.4 1.8H51.2V11.8C51.2 14.6 52.5 16.1 55 16.1C57.5 16.1 58.8 14.6 58.8 11.8V1.8H61.6V11.8C61.6 16.2 59.1 18.6 55 18.6C50.9 18.6 48.4 16.2 48.4 11.8V1.8Z"
        fill="#FFFFFF"
      />
      <path
        d="M64.4 1.8H70.7C74 1.8 75.9 3.5 75.9 6.7C75.9 9.9 74 11.6 70.7 11.6H67.2V18.2H64.4V1.8ZM67.2 9.3H70.4C72.2 9.3 73.1 8.4 73.1 6.7C73.1 5 72.2 4.1 70.4 4.1H67.2V9.3Z"
        fill="#FFFFFF"
      />
      <rect x="78.2" y="9" width="6.2" height="2.4" fill="#FFFFFF" />
      <rect x="87.2" y="1.8" width="2.8" height="16.4" fill="#FFFFFF" />
      <path
        d="M93.3 1.8H99.8C102.7 1.8 104.5 3.3 104.5 5.9C104.5 7.7 103.5 9 101.9 9.5C103.9 10 105.1 11.5 105.1 13.7C105.1 16.5 103.1 18.2 100 18.2H93.3V1.8ZM96.1 8.6H99.4C100.9 8.6 101.8 7.8 101.8 6.4C101.8 5 100.9 4.2 99.4 4.2H96.1V8.6ZM96.1 15.8H99.7C101.4 15.8 102.3 14.9 102.3 13.4C102.3 11.8 101.3 10.9 99.6 10.9H96.1V15.8Z"
        fill="#FFFFFF"
      />
    </svg>
  )
}

export function ClientAvatarIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <defs>
        <linearGradient id="clientWaveGrad" x1="5" y1="8" x2="23" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D86182" />
          <stop offset="48%" stopColor="#8563C2" />
          <stop offset="100%" stopColor="#4285F4" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="13" fill="#F4F7FC" />
      <path
        d="M6.5 17.5C6.5 13 8.2 9.5 10.2 9.5C12.2 9.5 12.2 16.5 14.2 16.5C16.2 16.5 16.3 10 18.4 10C20.5 10 21.5 13.5 21.5 17.5"
        stroke="url(#clientWaveGrad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/* =========================================================================
   GROUP-IB DUOTONE SIDEBAR ICONS (Strict shared color & depth language)
   Primary: #A6B0C3 (inactive) / #FFFFFF (active)
   Secondary: #3E4F8F (inactive) / #5B7CFA (active)
   Cutout: #212735
   ========================================================================= */

type IconProps = { active?: boolean; className?: string }

export function SidebarDashboardIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#FFFFFF" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="4" y="4" width="9" height="9" rx="1.8" fill={main} />
      <rect x="15" y="4" width="9" height="9" rx="1.8" fill={accent} />
      <path d="M17.5 10.5C17.5 8.8 18.8 7.5 20.5 7.5" stroke="#CBD5F5" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="4" y="15" width="9" height="9" rx="1.8" fill={accent} />
      <path d="M6.5 21V19M8.5 21V17.5M10.5 21V18.5" stroke="#CBD5F5" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="15" y="15" width="9" height="9" rx="1.8" fill={main} />
      <path d="M17 18.2H22M17 20.8H20.5" stroke="#212735" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export function SidebarAskIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#F4F7FC" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        d="M4.5 8C4.5 6.1 6 4.5 8 4.5H20C22 4.5 23.5 6.1 23.5 8V16.8C23.5 18.8 22 20.3 20 20.3H12.5L7.5 24V20.3H8C6 20.3 4.5 18.8 4.5 16.8V8Z"
        fill={accent}
      />
      <rect x="7" y="7" width="14" height="10.8" rx="2.2" fill={main} />
      <circle cx="10.5" cy="12.4" r="1.2" fill="#212735" />
      <circle cx="14" cy="12.4" r="1.2" fill={accent} />
      <circle cx="17.5" cy="12.4" r="1.2" fill="#212735" />
    </svg>
  )
}

export function SidebarTargetsIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#F4F7FC" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <circle cx="14" cy="14" r="9.2" fill={accent} />
      <ellipse cx="14" cy="14" rx="4.2" ry="9" stroke={main} strokeWidth="1.35" />
      <path d="M5 14H23M6.5 9.6H21.5M6.5 18.4H21.5" stroke={main} strokeWidth="1.3" />
      <circle cx="14" cy="14" r="9.2" stroke={main} strokeWidth="1.4" />
    </svg>
  )
}

export function SidebarAssetsIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const top = active ? "#FFFFFF" : "#C5CDE0"
  const left = active ? "#9AB0F5" : "#8894B0"
  const right = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path d="M14 4L22.5 8.8L14 13.6L5.5 8.8L14 4Z" fill={top} />
      <path d="M5.5 8.8L14 13.6V23.8L5.5 19V8.8Z" fill={left} />
      <path d="M22.5 8.8L14 13.6V23.8L22.5 19V8.8Z" fill={right} />
      <path d="M9.6 6.4L18.1 11.2" stroke="#212735" strokeWidth="1.1" />
    </svg>
  )
}

export function SidebarUrlsIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#F4F7FC" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="4" y="4" width="20" height="20" rx="4" fill={accent} fillOpacity="0.45" />
      <path
        d="M11.8 16.2L16.2 11.8M10.2 12.6L8.4 14.4C6.8 16 6.8 18.6 8.4 20.2C10 21.8 12.6 21.8 14.2 20.2L16 18.4M12 9.6L13.8 7.8C15.4 6.2 18 6.2 19.6 7.8C21.2 9.4 21.2 12 19.6 13.6L17.8 15.4"
        stroke={main}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="14" cy="14" r="1.6" fill={active ? "#7D9BFF" : "#5B7CFA"} />
    </svg>
  )
}

export function SidebarTopologyIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const line = active ? "#DCE4FA" : "#8F99B0"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  const main = active ? "#FFFFFF" : "#B6C0D4"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path d="M8.5 14L19.5 7.8M8.5 14L19.5 20.2M19.5 7.8V20.2" stroke={line} strokeWidth="1.6" />
      <circle cx="7.5" cy="14" r="3.4" fill={accent} stroke={main} strokeWidth="1.3" />
      <circle cx="19.5" cy="7.5" r="3" fill={main} />
      <circle cx="19.5" cy="20.5" r="3" fill={accent} stroke={main} strokeWidth="1.2" />
    </svg>
  )
}

export function SidebarFindingsIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const shield = active ? "#5B7CFA" : "#3E4F8F"
  const check = active ? "#FFFFFF" : "#C5CDE0"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        d="M14 3.5L22 6.6V13.4C22 18.6 18.5 22.8 14 24.5C9.5 22.8 6 18.6 6 13.4V6.6L14 3.5Z"
        fill={shield}
        stroke={check}
        strokeWidth="1.3"
      />
      <path
        d="M10.2 13.8L12.8 16.4L18.2 10.8"
        stroke={check}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SidebarExposureIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const shield = active ? "#C9585A" : "#4A3B5E"
  const border = active ? "#F4F7FC" : "#A6B0C3"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        d="M14 3.5L22 6.6V13.4C22 18.6 18.5 22.8 14 24.5C9.5 22.8 6 18.6 6 13.4V6.6L14 3.5Z"
        fill={shield}
        stroke={border}
        strokeWidth="1.3"
      />
      <rect x="13" y="9" width="2" height="6.2" rx="1" fill="#F4F7FC" />
      <circle cx="14" cy="18.2" r="1.2" fill="#F4F7FC" />
    </svg>
  )
}

export function SidebarChangesIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#FFFFFF" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="4.5" y="6.5" width="19" height="16.5" rx="2.2" fill={accent} />
      <rect x="4.5" y="6.5" width="19" height="5.2" rx="2" fill={main} />
      <path d="M9.5 4.5V7.5M18.5 4.5V7.5" stroke={main} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9.5 16H18.5M15.8 13.5L18.5 16L15.8 18.5" stroke="#F4F7FC" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SidebarReportExportIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#F4F7FC" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path d="M6.5 4H16.5L21.5 9V23.5H6.5V4Z" fill={accent} stroke={main} strokeWidth="1.2" />
      <path d="M16.5 4V9H21.5" fill={main} />
      <rect x="9.5" y="12.2" width="9" height="1.8" rx="0.9" fill={main} />
      <rect x="9.5" y="15.8" width="6.5" height="1.8" rx="0.9" fill={main} />
      <rect x="9.5" y="19.4" width="8" height="1.8" rx="0.9" fill="#CBD5F5" />
    </svg>
  )
}

export function SidebarEnginesIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#FFFFFF" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="4" y="4" width="20" height="20" rx="4" fill={accent} fillOpacity="0.4" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.5 5.2C12.7 4.5 13.3 4 14 4C14.7 4 15.3 4.5 15.5 5.2L15.9 6.6C16.4 6.8 16.9 7.1 17.3 7.4L18.6 6.9C19.2 6.6 19.9 6.9 20.3 7.4L21.2 8.9C21.5 9.5 21.4 10.2 20.8 10.7L19.8 11.6C19.9 12.2 19.9 12.8 19.8 13.4L20.8 14.3C21.4 14.8 21.5 15.5 21.2 16.1L20.3 17.6C19.9 18.1 19.2 18.4 18.6 18.1L17.3 17.6C16.9 17.9 16.4 18.2 15.9 18.4L15.5 19.8C15.3 20.5 14.7 21 14 21C13.3 21 12.7 20.5 12.5 19.8L12.1 18.4C11.6 18.2 11.1 17.9 10.7 17.6L9.4 18.1C8.8 18.4 8.1 18.1 7.7 17.6L6.8 16.1C6.5 15.5 6.6 14.8 7.2 14.3L8.2 13.4C8.1 12.8 8.1 12.2 8.2 11.6L7.2 10.7C6.6 10.2 6.5 9.5 6.8 8.9L7.7 7.4C8.1 6.9 8.8 6.6 9.4 6.9L10.7 7.4C11.1 7.1 11.6 6.8 12.1 6.6L12.5 5.2ZM14 15.5C15.7 15.5 17 14.2 17 12.5C17 10.8 15.7 9.5 14 9.5C12.3 9.5 11 10.8 11 12.5C11 14.2 12.3 15.5 14 15.5Z"
        transform="translate(0 1.5)"
        fill={main}
      />
      <circle cx="14" cy="14" r="2.2" fill={accent} />
    </svg>
  )
}

export function SidebarScansIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const top = active ? "#FFFFFF" : "#C4CCE0"
  const mid = active ? "#8AA4FF" : "#5E72BA"
  const bot = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path d="M14 4.5L23 9L14 13.5L5 9L14 4.5Z" fill={top} />
      <path d="M5 14L14 18.5L23 14" stroke={mid} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 19L14 23.5L23 19" stroke={bot} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SidebarJobRegistryIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#FFFFFF" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="6" y="5.5" width="16" height="18.5" rx="2.2" fill={accent} stroke={main} strokeWidth="1.2" />
      <rect x="10.2" y="3.5" width="7.6" height="3.6" rx="1.2" fill={main} />
      <path d="M10 14.5L12.8 17.2L18 11.8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SidebarIntegrationsIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#FFFFFF" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="4.5" y="4.5" width="8.5" height="8.5" rx="2" fill={main} />
      <rect x="15" y="4.5" width="8.5" height="8.5" rx="2" fill={accent} />
      <rect x="4.5" y="15" width="8.5" height="8.5" rx="2" fill={accent} />
      <rect x="15" y="15" width="8.5" height="8.5" rx="4.25" fill={main} />
    </svg>
  )
}

export function SidebarPlanIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const main = active ? "#FFFFFF" : "#A6B0C3"
  const accent = active ? "#5B7CFA" : "#3E4F8F"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path d="M6.5 4H16.5L21.5 9V23.5H6.5V4Z" fill={main} />
      <path d="M16.5 4V9H21.5" fill={accent} />
      <rect x="9.5" y="11.5" width="8.5" height="2" rx="1" fill={accent} />
      <rect x="9.5" y="15.5" width="8.5" height="2" rx="1" fill="#212735" />
      <rect x="9.5" y="19.5" width="5.5" height="2" rx="1" fill="#212735" />
    </svg>
  )
}

export function SidebarThreatsIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const hood = active ? "#F5F7FC" : "#B8C0D2"
  const visor = active ? "#273363" : "#2D3659"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        d="M14 3.5C10.2 3.5 7.4 6.4 7.4 10.2V14.2C7.4 16 9.5 17.8 14 17.8C18.5 17.8 20.6 16 20.6 14.2V10.2C20.6 6.4 17.8 3.5 14 3.5Z"
        fill={hood}
      />
      <rect x="8.6" y="9.2" width="10.8" height="3.6" rx="1.6" fill={visor} />
      <circle cx="11.6" cy="11" r="0.95" fill="#FFFFFF" />
      <circle cx="16.4" cy="11" r="0.95" fill="#FFFFFF" />
      <path
        d="M4.5 24.2C4.9 20.4 8.5 18.5 14 18.5C19.5 18.5 23.1 20.4 23.5 24.2H4.5Z"
        fill={active ? "#465896" : "#3E4A75"}
      />
      <path d="M10.5 18.8L14 23.2L17.5 18.8" fill={hood} />
    </svg>
  )
}

export function SidebarCompromisedIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const plate = active ? "#E2E8F5" : "#9BA5B8"
  const accent = active ? "#5D7BF6" : "#4A5A96"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <rect x="5" y="4.5" width="16" height="4.5" rx="1.2" fill={plate} />
      <rect x="5" y="10.8" width="16" height="4.5" rx="1.2" fill={accent} />
      <rect x="5" y="17.1" width="16" height="4.5" rx="1.2" fill={plate} />
      <circle cx="8" cy="6.75" r="0.9" fill="#212735" />
      <circle cx="8" cy="13.05" r="0.9" fill="#D5DDF7" />
      <circle cx="8" cy="19.35" r="0.9" fill="#212735" />
      <circle cx="21" cy="19" r="4" fill="#3B54A8" stroke="#212735" strokeWidth="1.2" />
      <path d="M21 17.3V19.2M21 20.6V20.8" stroke="#F8FAFC" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export function SidebarMalwareIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const outer = active ? "#DCE3F5" : "#99A4BC"
  const inner = active ? "#5A6FC4" : "#4B568A"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        d="M14 3.5L22 6.6V13.4C22 18.6 18.5 22.8 14 24.5C9.5 22.8 6 18.6 6 13.4V6.6L14 3.5Z"
        fill={inner}
      />
      <ellipse cx="14" cy="14.5" rx="3.8" ry="4.6" fill={outer} />
      <circle cx="14" cy="9.2" r="2" fill={outer} />
      <path
        d="M10.2 12.5L7.5 11.2M10 15L7 15M10.5 17.5L8 19.2M17.8 12.5L20.5 11.2M18 15L21 15M17.5 17.5L20 19.2"
        stroke={outer}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path d="M14 10.5V18.8" stroke="#212735" strokeWidth="1.1" />
    </svg>
  )
}

export function SidebarAttacksIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const ring = active ? "#E2E8F6" : "#9BA5BA"
  const core = active ? "#5B7CFA" : "#485696"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <circle cx="14" cy="14" r="8.5" stroke={ring} strokeWidth="1.6" />
      <circle cx="14" cy="14" r="5" stroke={core} strokeWidth="1.6" />
      <circle cx="14" cy="14" r="2" fill={core} />
      <path
        d="M14 3.5V7M14 21V24.5M3.5 14H7M21 14H24.5"
        stroke={ring}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function SidebarSuspiciousIpIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const circle = active ? "#4A66C9" : "#32447E"
  const stroke = active ? "#DCE5FA" : "#9BA7C0"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <circle cx="12.5" cy="12.5" r="7.5" fill={circle} stroke={stroke} strokeWidth="1.5" />
      <text
        x="12.5"
        y="15.2"
        textAnchor="middle"
        fill="#E5ECF8"
        fontSize="7.8"
        fontWeight="700"
        fontFamily="Inter Variable, sans-serif"
      >
        IP
      </text>
      <path d="M18 18L23.2 23.2" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function SidebarGraphIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const line = active ? "#A3B1CE" : "#6F7B94"
  const node = active ? "#E2E8F5" : "#929DB4"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        d="M14 14L8 7.5M14 14L20.5 8M14 14L22 15.5M14 14L17 21.5M14 14L7.5 19.5M14 14L14 5.5"
        stroke={line}
        strokeWidth="1.2"
      />
      <circle cx="14" cy="14" r="2.6" fill="#5D7CF5" />
      <circle cx="8" cy="7.5" r="1.7" fill={node} />
      <circle cx="20.5" cy="8" r="1.7" fill="#D7B257" />
      <circle cx="22" cy="15.5" r="1.6" fill={node} />
      <circle cx="17" cy="21.5" r="1.7" fill="#5D7CF5" />
      <circle cx="7.5" cy="19.5" r="1.7" fill="#D7B257" />
      <circle cx="14" cy="5.5" r="1.5" fill={node} />
    </svg>
  )
}

export function SidebarServiceDeskIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const bubble = active ? "#4A66C9" : "#25366B"
  const fig = active ? "#F0F4FC" : "#B6C1D8"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        d="M5 7.5C5 5.8 6.3 4.5 8 4.5H20C21.7 4.5 23 5.8 23 7.5V17.5C23 19.2 21.7 20.5 20 20.5H12L7.5 24V20.5H8C6.3 20.5 5 19.2 5 17.5V7.5Z"
        fill={bubble}
        stroke={active ? "#9CB0EE" : "#4E619A"}
        strokeWidth="1.2"
      />
      <circle cx="14" cy="10.4" r="2.2" fill={fig} />
      <path d="M9.8 16.8C10.2 14.5 11.8 13.5 14 13.5C16.2 13.5 17.8 14.5 18.2 16.8H9.8Z" fill={fig} />
    </svg>
  )
}

export function SidebarSettingsIcon({ active, className = "h-[24px] w-[24px]" }: IconProps) {
  const fill = active ? "#F4F7FC" : "#B4BFCF"
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.3 4.2C12.5 3.5 13.2 3 14 3C14.8 3 15.5 3.5 15.7 4.2L16.1 5.8C16.7 6 17.2 6.3 17.7 6.7L19.2 6.1C19.9 5.8 20.7 6.1 21.1 6.7L22.1 8.4C22.5 9.1 22.3 9.9 21.7 10.4L20.5 11.5C20.6 12.1 20.6 12.9 20.5 13.5L21.7 14.6C22.3 15.1 22.5 15.9 22.1 16.6L21.1 18.3C20.7 18.9 19.9 19.2 19.2 18.9L17.7 18.3C17.2 18.7 16.7 19 16.1 19.2L15.7 20.8C15.5 21.5 14.8 22 14 22C13.2 22 12.5 21.5 12.3 20.8L11.9 19.2C11.3 19 10.8 18.7 10.3 18.3L8.8 18.9C8.1 19.2 7.3 18.9 6.9 18.3L5.9 16.6C5.5 15.9 5.7 15.1 6.3 14.6L7.5 13.5C7.4 12.9 7.4 12.1 7.5 11.5L6.3 10.4C5.7 9.9 5.5 9.1 5.9 8.4L6.9 6.7C7.3 6.1 8.1 5.8 8.8 6.1L10.3 6.7C10.8 6.3 11.3 6 11.9 5.8L12.3 4.2ZM14 15.5C15.7 15.5 17 14.2 17 12.5C17 10.8 15.7 9.5 14 9.5C12.3 9.5 11 10.8 11 12.5C11 14.2 12.3 15.5 14 15.5Z"
        transform="translate(0 1.5)"
        fill={fill}
      />
    </svg>
  )
}

export function SidebarCollapseIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-[20px] w-[20px]">
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="3"
        style={{ fill: "var(--muted)", stroke: "var(--border)" }}
        strokeWidth="1.3"
      />
      <rect
        x="4.2"
        y="5.2"
        width="5"
        height="13.6"
        rx="1.6"
        style={{ fill: "var(--primary)" }}
      />
      {collapsed ? (
        <path
          d="M12.5 9L15.5 12L12.5 15"
          style={{ stroke: "var(--foreground)" }}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M15.5 9L12.5 12L15.5 15"
          style={{ stroke: "var(--foreground)" }}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

/* Actor Type Icons */

export function CybercriminalIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path
        d="M5.8 8.2L6.9 4.3C7.1 3.7 7.6 3.4 8.2 3.6L10 4.1L11.8 3.6C12.4 3.4 12.9 3.7 13.1 4.3L14.2 8.2H5.8Z"
        fill="#C9585A"
      />
      <path d="M3.2 8.8C6 7.9 14 7.9 16.8 8.8C17.2 8.9 17.2 9.6 16.7 9.7C13.8 10.3 6.2 10.3 3.3 9.7C2.8 9.6 2.8 8.9 3.2 8.8Z" fill="#DF6B6D" />
      <path
        d="M6.2 10.3H13.8V12.5C13.8 14.7 12.1 16.5 10 16.5C7.9 16.5 6.2 14.7 6.2 12.5V10.3Z"
        fill="#A84246"
      />
      <path d="M7.6 11.7L9.3 12.1L7.8 12.6L7.6 11.7Z" fill="#212735" />
      <path d="M12.4 11.7L10.7 12.1L12.2 12.6L12.4 11.7Z" fill="#212735" />
      <path d="M7.2 16.6L10 17.8L12.8 16.6" stroke="#C9585A" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function NationStateIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M3.2 7.2L10 4.5L16.8 7.2L14.8 11.2H5.2L3.2 7.2Z" fill="#2586DF" />
      <rect x="5" y="10.8" width="10" height="2.3" rx="0.5" fill="#175FA8" />
      <circle cx="10" cy="8.2" r="1.2" fill="#7AC0FF" />
      <path d="M5 13.1C7.6 15.2 12.4 15.2 15 13.1H5Z" fill="#114C8A" />
    </svg>
  )
}

/* Country Flags */

export type CountryCode = "NG" | "KP" | "PK" | "RU" | "CN" | "IR" | "US"

export function FlagIcon({ country, className = "" }: { country: CountryCode; className?: string }) {
  if (country === "NG") {
    return (
      <svg viewBox="0 0 21 14" className={`h-[13px] w-[19px] shrink-0 rounded-[1px] ${className}`} aria-label="Nigeria">
        <rect width="7" height="14" x="0" y="0" fill="#0D8B41" />
        <rect width="7" height="14" x="7" y="0" fill="#F2F4F7" />
        <rect width="7" height="14" x="14" y="0" fill="#0D8B41" />
      </svg>
    )
  }

  if (country === "KP") {
    return (
      <svg viewBox="0 0 21 14" className={`h-[13px] w-[19px] shrink-0 rounded-[1px] ${className}`} aria-label="North Korea">
        <rect width="21" height="14" fill="#1650A8" />
        <rect y="2.3" width="21" height="9.4" fill="#F4F6FA" />
        <rect y="3" width="21" height="8" fill="#D52B36" />
        <circle cx="7.4" cy="7" r="2.7" fill="#F4F6FA" />
        <path
          d="M7.4 4.8L7.95 6.35H9.6L8.25 7.3L8.75 8.85L7.4 7.9L6.05 8.85L6.55 7.3L5.2 6.35H6.85L7.4 4.8Z"
          fill="#D52B36"
        />
      </svg>
    )
  }

  if (country === "PK") {
    return (
      <svg viewBox="0 0 21 14" className={`h-[13px] w-[19px] shrink-0 rounded-[1px] ${className}`} aria-label="Pakistan">
        <rect width="5.5" height="14" x="0" y="0" fill="#F2F4F7" />
        <rect width="15.5" height="14" x="5.5" y="0" fill="#0A6633" />
        <circle cx="13.1" cy="7" r="3.4" fill="#F2F4F7" />
        <circle cx="14.1" cy="6.4" r="2.8" fill="#0A6633" />
        <path
          d="M14.7 4.9L15 5.8L15.9 5.8L15.2 6.3L15.4 7.2L14.7 6.7L14 7.2L14.2 6.3L13.5 5.8L14.4 5.8L14.7 4.9Z"
          fill="#F2F4F7"
        />
      </svg>
    )
  }

  if (country === "RU") {
    return (
      <svg viewBox="0 0 21 14" className={`h-[13px] w-[19px] shrink-0 rounded-[1px] ${className}`} aria-label="Russia">
        <rect width="21" height="4.7" y="0" fill="#F2F4F7" />
        <rect width="21" height="4.7" y="4.7" fill="#1E4FB8" />
        <rect width="21" height="4.6" y="9.4" fill="#D4333B" />
      </svg>
    )
  }

  if (country === "CN") {
    return (
      <svg viewBox="0 0 21 14" className={`h-[13px] w-[19px] shrink-0 rounded-[1px] ${className}`} aria-label="China">
        <rect width="21" height="14" fill="#D32B2E" />
        <path d="M4.2 2.4L4.7 3.9H6.2L5 4.8L5.4 6.3L4.2 5.4L3 6.3L3.4 4.8L2.2 3.9H3.7L4.2 2.4Z" fill="#F6D142" />
      </svg>
    )
  }

  if (country === "IR") {
    return (
      <svg viewBox="0 0 21 14" className={`h-[13px] w-[19px] shrink-0 rounded-[1px] ${className}`} aria-label="Iran">
        <rect width="21" height="4.7" y="0" fill="#1C8C48" />
        <rect width="21" height="4.7" y="4.7" fill="#F2F4F7" />
        <rect width="21" height="4.6" y="9.4" fill="#D52B36" />
        <circle cx="10.5" cy="7" r="1.4" fill="#D52B36" />
      </svg>
    )
  }

  // US
  return (
    <svg viewBox="0 0 21 14" className={`h-[13px] w-[19px] shrink-0 rounded-[1px] ${className}`} aria-label="United States">
      <rect width="21" height="14" fill="#F2F4F7" />
      <rect width="21" height="2" y="0" fill="#C9343E" />
      <rect width="21" height="2" y="4" fill="#C9343E" />
      <rect width="21" height="2" y="8" fill="#C9343E" />
      <rect width="21" height="2" y="12" fill="#C9343E" />
      <rect width="9" height="8" fill="#21428E" />
    </svg>
  )
}

```

### `src/components/ui/chat-container.tsx`
```tsx
import { cn } from "@/lib/utils"
import { StickToBottom } from "use-stick-to-bottom"

export type ChatContainerRootProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLAttributes<HTMLDivElement>

export type ChatContainerContentProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLAttributes<HTMLDivElement>

export type ChatContainerScrollAnchorProps = {
  className?: string
  ref?: React.RefObject<HTMLDivElement>
} & React.HTMLAttributes<HTMLDivElement>

function ChatContainerRoot({
  children,
  className,
  ...props
}: ChatContainerRootProps) {
  return (
    <StickToBottom
      className={cn("flex overflow-y-auto", className)}
      resize="smooth"
      initial="instant"
      role="log"
      {...props}
    >
      {children}
    </StickToBottom>
  )
}

function ChatContainerContent({
  children,
  className,
  ...props
}: ChatContainerContentProps) {
  return (
    <StickToBottom.Content
      className={cn("flex w-full flex-col", className)}
      {...props}
    >
      {children}
    </StickToBottom.Content>
  )
}

function ChatContainerScrollAnchor({
  className,
  ...props
}: ChatContainerScrollAnchorProps) {
  return (
    <div
      className={cn("h-px w-full shrink-0 scroll-mt-4", className)}
      aria-hidden="true"
      {...props}
    />
  )
}

export { ChatContainerRoot, ChatContainerContent, ChatContainerScrollAnchor }

```

### `src/components/ui/message.tsx`
```tsx
import * as React from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { Markdown } from "./markdown"

export type MessageProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLProps<HTMLDivElement>

const Message = ({ children, className, ...props }: MessageProps) => (
  <div className={cn("flex gap-3", className)} {...props}>
    {children}
  </div>
)

export type MessageAvatarProps = {
  src: string
  alt: string
  fallback?: string
  delayMs?: number
  className?: string
}

const MessageAvatar = ({
  src,
  alt,
  fallback,
  delayMs,
  className,
}: MessageAvatarProps) => {
  return (
    <Avatar className={cn("h-8 w-8 shrink-0", className)}>
      <AvatarImage src={src} alt={alt} />
      {fallback && (
        <AvatarFallback delay={delayMs}>{fallback}</AvatarFallback>
      )}
    </Avatar>
  )
}

export type MessageContentProps = {
  children: React.ReactNode
  markdown?: boolean
  className?: string
} & React.ComponentProps<typeof Markdown> &
  React.HTMLProps<HTMLDivElement>

const MessageContent = ({
  children,
  markdown = false,
  className,
  ...props
}: MessageContentProps) => {
  const classNames = cn(
    "rounded-lg p-2 text-foreground bg-secondary prose break-words whitespace-normal",
    className
  )

  return markdown ? (
    <Markdown className={classNames} {...props}>
      {children as string}
    </Markdown>
  ) : (
    <div className={classNames} {...props}>
      {children}
    </div>
  )
}

export type MessageActionsProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLProps<HTMLDivElement>

const MessageActions = ({
  children,
  className,
  ...props
}: MessageActionsProps) => (
  <div
    className={cn("text-muted-foreground flex items-center gap-2", className)}
    {...props}
  >
    {children}
  </div>
)

export type MessageActionProps = {
  className?: string
  tooltip: React.ReactNode
  children: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
} & React.ComponentProps<typeof Tooltip>

const MessageAction = ({
  tooltip,
  children,
  className,
  side = "top",
  ...props
}: MessageActionProps) => {
  return (
    <TooltipProvider>
      <Tooltip {...props}>
        {React.isValidElement(children) ? (
          <TooltipTrigger render={children} />
        ) : (
          <TooltipTrigger>{children}</TooltipTrigger>
        )}
        <TooltipContent side={side} className={className}>
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export { Message, MessageAvatar, MessageContent, MessageActions, MessageAction }

```

### `src/components/ui/prompt-input.tsx`
```tsx
"use client"

import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

type PromptInputContextType = {
  isLoading: boolean
  value: string
  setValue: (value: string) => void
  maxHeight: number | string
  onSubmit?: () => void
  disabled?: boolean
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
}

const PromptInputContext = createContext<PromptInputContextType>({
  isLoading: false,
  value: "",
  setValue: () => {},
  maxHeight: 240,
  onSubmit: undefined,
  disabled: false,
  textareaRef: React.createRef<HTMLTextAreaElement>(),
})

function usePromptInput() {
  return useContext(PromptInputContext)
}

export type PromptInputProps = {
  isLoading?: boolean
  value?: string
  onValueChange?: (value: string) => void
  maxHeight?: number | string
  onSubmit?: () => void
  children: React.ReactNode
  className?: string
  disabled?: boolean
} & React.ComponentProps<"div">

function PromptInput({
  className,
  isLoading = false,
  maxHeight = 240,
  value,
  onValueChange,
  onSubmit,
  children,
  disabled = false,
  onClick,
  ...props
}: PromptInputProps) {
  const [internalValue, setInternalValue] = useState(value || "")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleChange = (newValue: string) => {
    setInternalValue(newValue)
    onValueChange?.(newValue)
  }

  const handleClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (!disabled) textareaRef.current?.focus()
    onClick?.(e)
  }

  return (
    <TooltipProvider>
      <PromptInputContext.Provider
        value={{
          isLoading,
          value: value ?? internalValue,
          setValue: onValueChange ?? handleChange,
          maxHeight,
          onSubmit,
          disabled,
          textareaRef,
        }}
      >
        <div
          onClick={handleClick}
          className={cn(
            "border-input bg-background cursor-text rounded-3xl border p-2 shadow-xs",
            disabled && "cursor-not-allowed opacity-60",
            className
          )}
          {...props}
        >
          {children}
        </div>
      </PromptInputContext.Provider>
    </TooltipProvider>
  )
}

export type PromptInputTextareaProps = {
  disableAutosize?: boolean
} & React.ComponentProps<typeof Textarea>

function PromptInputTextarea({
  className,
  onKeyDown,
  disableAutosize = false,
  ...props
}: PromptInputTextareaProps) {
  const { value, setValue, maxHeight, onSubmit, disabled, textareaRef } =
    usePromptInput()

  const adjustHeight = (el: HTMLTextAreaElement | null) => {
    if (!el || disableAutosize) return

    el.style.height = "auto"

    if (typeof maxHeight === "number") {
      el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`
    } else {
      el.style.height = `min(${el.scrollHeight}px, ${maxHeight})`
    }
  }

  const handleRef = (el: HTMLTextAreaElement | null) => {
    textareaRef.current = el
    adjustHeight(el)
  }

  useLayoutEffect(() => {
    if (!textareaRef.current || disableAutosize) return

    const el = textareaRef.current
    el.style.height = "auto"

    if (typeof maxHeight === "number") {
      el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`
    } else {
      el.style.height = `min(${el.scrollHeight}px, ${maxHeight})`
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, maxHeight, disableAutosize])

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    adjustHeight(e.target)
    setValue(e.target.value)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      onSubmit?.()
    }
    onKeyDown?.(e)
  }

  return (
    <Textarea
      ref={handleRef}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      className={cn(
        "text-primary min-h-[44px] w-full resize-none border-none bg-transparent shadow-none outline-none focus-visible:ring-0 focus-visible:ring-offset-0",
        className
      )}
      rows={1}
      disabled={disabled}
      {...props}
    />
  )
}

export type PromptInputActionsProps = React.HTMLAttributes<HTMLDivElement>

function PromptInputActions({
  children,
  className,
  ...props
}: PromptInputActionsProps) {
  return (
    <div className={cn("flex items-center gap-2", className)} {...props}>
      {children}
    </div>
  )
}

export type PromptInputActionProps = {
  className?: string
  tooltip: React.ReactNode
  children: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
} & React.ComponentProps<typeof Tooltip>

function PromptInputAction({
  tooltip,
  children,
  className,
  side = "top",
  ...props
}: PromptInputActionProps) {
  const { disabled } = usePromptInput()

  return (
    <Tooltip {...props}>
      {React.isValidElement(children) ? (
        <TooltipTrigger
          disabled={disabled}
          onClick={(event) => event.stopPropagation()}
          render={children}
        />
      ) : (
        <TooltipTrigger
          disabled={disabled}
          onClick={(event) => event.stopPropagation()}
        >
          {children}
        </TooltipTrigger>
      )}
      <TooltipContent side={side} className={className}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}

export {
  PromptInput,
  PromptInputTextarea,
  PromptInputActions,
  PromptInputAction,
}

```

### `src/components/ui/scroll-button.tsx`
```tsx
"use client"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { type VariantProps } from "class-variance-authority"
import { ChevronDown } from "lucide-react"
import { useStickToBottomContext } from "use-stick-to-bottom"

export type ScrollButtonProps = {
  className?: string
  variant?: VariantProps<typeof buttonVariants>["variant"]
  size?: VariantProps<typeof buttonVariants>["size"]
} & React.ButtonHTMLAttributes<HTMLButtonElement>

function ScrollButton({
  className,
  variant = "outline",
  size = "sm",
  ...props
}: ScrollButtonProps) {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext()

  return (
    <Button
      variant={variant}
      size={size}
      className={cn(
        "h-10 w-10 rounded-full transition-all duration-150 ease-out",
        !isAtBottom
          ? "translate-y-0 scale-100 opacity-100"
          : "pointer-events-none translate-y-4 scale-95 opacity-0",
        className
      )}
      onClick={() => scrollToBottom()}
      {...props}
    >
      <ChevronDown className="h-5 w-5" />
    </Button>
  )
}

export { ScrollButton }

```

### `src/components/ui/markdown.tsx`
```tsx
import { cn } from "@/lib/utils"
import { marked } from "marked"
import { memo, useId, useMemo } from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import remarkBreaks from "remark-breaks"
import remarkGfm from "remark-gfm"
import { CodeBlock, CodeBlockCode } from "./code-block"

export type MarkdownProps = {
  children: string
  id?: string
  className?: string
  components?: Partial<Components>
}

function parseMarkdownIntoBlocks(markdown: string): string[] {
  const tokens = marked.lexer(markdown)
  return tokens.map((token) => token.raw)
}

function extractLanguage(className?: string): string {
  if (!className) return "plaintext"
  const match = className.match(/language-(\w+)/)
  return match ? match[1] : "plaintext"
}

const INITIAL_COMPONENTS: Partial<Components> = {
  code: function CodeComponent({ className, children, ...props }) {
    const isInline =
      !props.node?.position?.start.line ||
      props.node?.position?.start.line === props.node?.position?.end.line

    if (isInline) {
      return (
        <span
          className={cn(
            "rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[12px] text-foreground",
            className
          )}
          {...props}
        >
          {children}
        </span>
      )
    }

    const language = extractLanguage(className)

    return (
      <CodeBlock className={className}>
        <CodeBlockCode code={children as string} language={language} />
      </CodeBlock>
    )
  },
  pre: function PreComponent({ children }) {
    return <>{children}</>
  },
}

const MemoizedMarkdownBlock = memo(
  function MarkdownBlock({
    content,
    components = INITIAL_COMPONENTS,
  }: {
    content: string
    components?: Partial<Components>
  }) {
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    )
  },
  function propsAreEqual(prevProps, nextProps) {
    return prevProps.content === nextProps.content
  }
)

MemoizedMarkdownBlock.displayName = "MemoizedMarkdownBlock"

function MarkdownComponent({
  children,
  id,
  className,
  components = INITIAL_COMPONENTS,
}: MarkdownProps) {
  const generatedId = useId()
  const blockId = id ?? generatedId
  const blocks = useMemo(() => parseMarkdownIntoBlocks(children), [children])

  return (
    <div className={className}>
      {blocks.map((block, index) => (
        <MemoizedMarkdownBlock
          key={`${blockId}-block-${index}`}
          content={block}
          components={components}
        />
      ))}
    </div>
  )
}

const Markdown = memo(MarkdownComponent)
Markdown.displayName = "Markdown"

export { Markdown }

```

### `src/components/ui/code-block.tsx`
```tsx
import { cn } from "@/lib/utils"
import React, { useEffect, useState } from "react"
import { createHighlighterCore, type HighlighterCore } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"

const SUPPORTED_LANGS = {
  bash: () => import("shiki/langs/bash.mjs"),
  sh: () => import("shiki/langs/bash.mjs"),
  shell: () => import("shiki/langs/bash.mjs"),
  shellscript: () => import("shiki/langs/bash.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
  yml: () => import("shiki/langs/yaml.mjs"),
  ts: () => import("shiki/langs/typescript.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  js: () => import("shiki/langs/javascript.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  py: () => import("shiki/langs/python.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  xml: () => import("shiki/langs/xml.mjs"),
  md: () => import("shiki/langs/markdown.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
} as const

type SupportedLang = keyof typeof SUPPORTED_LANGS

const SUPPORTED_THEMES = {
  "github-light": () => import("shiki/themes/github-light.mjs"),
  "github-dark": () => import("shiki/themes/github-dark.mjs"),
} as const

type SupportedTheme = keyof typeof SUPPORTED_THEMES

let highlighterPromise: Promise<HighlighterCore> | null = null

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [SUPPORTED_THEMES["github-light"], SUPPORTED_THEMES["github-dark"]],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    })
  }
  return highlighterPromise
}

export type CodeBlockProps = {
  children?: React.ReactNode
  className?: string
} & React.HTMLProps<HTMLDivElement>

function CodeBlock({ children, className, ...props }: CodeBlockProps) {
  return (
    <div
      className={cn(
        "not-prose flex w-full flex-col overflow-clip border",
        "border-border bg-card text-card-foreground rounded-xl",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export type CodeBlockCodeProps = {
  code: string
  language?: string
  theme?: string
  className?: string
} & React.HTMLProps<HTMLDivElement>

function CodeBlockCode({
  code,
  language = "tsx",
  theme = "github-light",
  className,
  ...props
}: CodeBlockCodeProps) {
  const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function highlight() {
      if (!code) {
        if (!cancelled) setHighlightedHtml("<pre><code></code></pre>")
        return
      }

      const normalizedLang = language.toLowerCase()
      const langLoader =
        normalizedLang in SUPPORTED_LANGS
          ? SUPPORTED_LANGS[normalizedLang as SupportedLang]
          : null

      if (!langLoader) {
        if (!cancelled) setHighlightedHtml(null)
        return
      }

      const safeTheme: SupportedTheme =
        theme in SUPPORTED_THEMES ? (theme as SupportedTheme) : "github-light"

      try {
        const highlighter = await getHighlighter()
        const loadedLangs = highlighter.getLoadedLanguages()
        if (!loadedLangs.includes(normalizedLang)) {
          await highlighter.loadLanguage(langLoader)
        }
        const html = highlighter.codeToHtml(code, {
          lang: normalizedLang,
          theme: safeTheme,
        })
        if (!cancelled) setHighlightedHtml(html)
      } catch {
        if (!cancelled) setHighlightedHtml(null)
      }
    }

    highlight()
    return () => {
      cancelled = true
    }
  }, [code, language, theme])

  const classNames = cn(
    "w-full overflow-x-auto text-[13px] [&>pre]:px-4 [&>pre]:py-4",
    className
  )

  return highlightedHtml ? (
    <div
      className={classNames}
      dangerouslySetInnerHTML={{ __html: highlightedHtml }}
      {...props}
    />
  ) : (
    <div className={classNames} {...props}>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  )
}

export type CodeBlockGroupProps = React.HTMLAttributes<HTMLDivElement>

function CodeBlockGroup({
  children,
  className,
  ...props
}: CodeBlockGroupProps) {
  return (
    <div
      className={cn("flex items-center justify-between", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export { CodeBlockGroup, CodeBlockCode, CodeBlock }

```

### `src/components/ui/avatar.tsx`
```tsx
import * as React from "react"
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar"
import { cn } from "cn"

function Avatar({
  className,
  size = "default",
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: "default" | "sm" | "lg"
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(
        "group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten",
        className
      )}
      {...props}
    />
  )
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "aspect-square size-full rounded-full object-cover",
        className
      )}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs",
        className
      )}
      {...props}
    />
  )
}

function AvatarBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        "absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none",
        "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
        "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2",
        "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroupCount({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className
      )}
      {...props}
    />
  )
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
}

```

### `button.tsx`
```tsx
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-2xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-8",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

```

### `dropdown-menu.tsx`
```tsx
import * as React from "react"
import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { cn } from "cn"
import { ChevronRightIcon, CheckIcon } from "lucide-react"

function DropdownMenu({ ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuPortal({ ...props }: MenuPrimitive.Portal.Props) {
  return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

function DropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn("z-50 max-h-(--available-height) w-(--anchor-width) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-2xl bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95", className )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(
        "px-2 py-1 text-xs text-muted-foreground data-inset:pl-7",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean
  variant?: "default" | "destructive"
}) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "group/dropdown-menu-item relative flex min-h-7 cursor-default items-center gap-2 rounded-xl px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuSub({ ...props }: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "flex min-h-7 cursor-default items-center gap-2 rounded-xl px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-popup-open:bg-accent data-popup-open:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "right",
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cn("w-auto min-w-[96px] rounded-2xl bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", className )}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        "relative flex min-h-7 cursor-default items-center gap-2 rounded-xl py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <MenuPrimitive.CheckboxItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: MenuPrimitive.RadioItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        "relative flex min-h-7 cursor-default items-center gap-2 rounded-xl py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <MenuPrimitive.RadioItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border/50", className)}
      {...props}
    />
  )
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}

```

### `textarea.tsx`
```tsx
import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full resize-none rounded-2xl border border-transparent bg-input/50 px-2.5 py-2 text-base transition-[color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }

```

### `tooltip.tsx`
```tsx
"use client"

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { cn } from "cn"

function TooltipProvider({
  delay = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      {...props}
    />
  )
}

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 6,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-md data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="flex items-center justify-center data-[side=bottom]:-top-[5px] data-[side=bottom]:rotate-180 data-[side=left]:-right-[7px] data-[side=left]:-rotate-90 data-[side=right]:-left-[7px] data-[side=right]:rotate-90 data-[side=top]:-bottom-[5px]">
            <svg
              width="10"
              height="5"
              viewBox="0 0 10 5"
              className="fill-foreground"
              aria-hidden="true"
            >
              <path d="M0 0L5 5L10 0H0Z" />
            </svg>
          </TooltipPrimitive.Arrow>
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }

```

### `src/lib/utils.ts`
```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

```
