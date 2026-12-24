import { useEffect, useMemo, useRef, useState } from "react"
import {
  Bell,
  Building2,
  Check,
  CheckCheck,
  ChevronDown,
  CreditCard,
  Headphones,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  X,
} from "lucide-react"

import { AcmeTechLogo, ClientAvatarIcon } from "@/components/icons"
import { useTheme, type ColorTheme } from "@/components/theme-provider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ASM_FINDINGS, ASM_SERVICES, DISCOVERED_URLS } from "@/data/asmData"
import { THREAT_COLUMNS } from "@/data/threatLandscape"

export interface TopBarProps {
  activeOrg: string
  onOrgChange: (org: string) => void
  onNavigate: (navId: string) => void
}

type OpenMenu = "search" | "notifications" | null
type SearchScope = "all" | "findings" | "assets" | "urls" | "actors"
type NotifFilter = "all" | "critical" | "asm" | "ti"

interface NotificationItem {
  id: string
  title: string
  detail: string
  time: string
  severity: "Critical" | "High" | "Medium"
  category: "asm" | "ti"
  nav: string
  unread: boolean
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "CVE-2024-3400 detected on vpn.eu.acme-fin.com",
    detail: "PAN-OS GlobalProtect endpoint matched CVSS 10.0 signature",
    time: "2m ago",
    severity: "Critical",
    category: "asm",
    nav: "findings",
    unread: true,
  },
  {
    id: "n2",
    title: "Shadow IT PostgreSQL (5432) opened on paybridge-eu.io",
    detail: "Unauthenticated database port exposed to 0.0.0.0/0",
    time: "18m ago",
    severity: "Critical",
    category: "asm",
    nav: "assets",
    unread: true,
  },
  {
    id: "n3",
    title: "LummaC2 stealer cookie matched m.alvarez@acme-fin.com",
    detail: "Active corporate SSO session artifact spotted in stealer log",
    time: "1h ago",
    severity: "High",
    category: "ti",
    nav: "compromised",
    unread: true,
  },
  {
    id: "n4",
    title: "TLS certificate expires in 9d on jenkins-legacy.acme-fin.com",
    detail: "Deprecated TLS 1.1 cipher suite also flagged on port 8080",
    time: "3h ago",
    severity: "Medium",
    category: "asm",
    nav: "exposure",
    unread: false,
  },
  {
    id: "n5",
    title: "3 discovery target proposals awaiting ownership attestation",
    detail: "106.51.154.132, 106.51.153.42, 195.229.105.44 via WHOIS/ASN",
    time: "5h ago",
    severity: "Medium",
    category: "asm",
    nav: "targets",
    unread: false,
  },
]

const ORGS = [
  { id: "Acme Tech HQ", code: "ACME-GLOBAL-ASM", assets: "4,812 assets" },
  { id: "PayBridge EU", code: "PAYBRIDGE-EU", assets: "940 assets" },
  { id: "CloudScale Lab", code: "CLOUDSCALE-DEV", assets: "310 assets" },
]

export function TopBarControls({ activeOrg, onOrgChange, onNavigate }: TopBarProps) {
  const { resolvedTheme, setTheme, colorTheme, setColorTheme } = useTheme()
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchScope, setSearchScope] = useState<SearchScope>("all")
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS)
  const [notifFilter, setNotifFilter] = useState<NotifFilter>("all")
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)

  const headerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpenMenu("search")
        setTimeout(() => searchInputRef.current?.focus(), 0)
      } else if (e.key === "Escape") {
        setOpenMenu(null)
      }
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  const unreadCount = notifications.filter((n) => n.unread).length

  const searchItems = useMemo(() => {
    const allActors = THREAT_COLUMNS.flatMap((c) => c.actors)
    const items = [
      ...ASM_FINDINGS.map((f) => ({
        id: `f-${f.id}`,
        scope: "findings" as const,
        badge: "Finding",
        title: `${f.cveOrRule} · ${f.title}`,
        subtitle: `${f.asset} · CVSS ${f.cvss.toFixed(1)} · ${f.severity}`,
        nav: "findings",
      })),
      ...ASM_SERVICES.map((s) => ({
        id: `s-${s.id}`,
        scope: "assets" as const,
        badge: "Asset",
        title: `${s.host}:${s.port}`,
        subtitle: `${s.ip} · ${s.technologies.join(", ") || s.protocol} · Risk: ${s.riskLevel}`,
        nav: "assets",
      })),
      ...DISCOVERED_URLS.map((u) => ({
        id: `u-${u.id}`,
        scope: "urls" as const,
        badge: "URL",
        title: u.webAddress,
        subtitle: `${u.foundIn} · HTTP ${u.statusCode} · ${u.lastSeen}`,
        nav: "urls",
      })),
      ...allActors.map((a) => ({
        id: `a-${a.id}`,
        scope: "actors" as const,
        badge: "Actor",
        title: a.name,
        subtitle: `${a.type} · ${a.attacks} Attacks · ${a.ioc} IoCs`,
        nav: "threats",
      })),
    ]

    const q = searchQuery.trim().toLowerCase()
    return items
      .filter((item) => searchScope === "all" || item.scope === searchScope)
      .filter(
        (item) =>
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [searchQuery, searchScope])

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (notifFilter === "critical") return n.severity === "Critical"
      if (notifFilter === "asm") return n.category === "asm"
      if (notifFilter === "ti") return n.category === "ti"
      return true
    })
  }, [notifications, notifFilter])

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  const handleOpenNotif = (item: NotificationItem) => {
    setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n)))
    onNavigate(item.nav)
    setOpenMenu(null)
  }

  const toggleMenu = (menu: Exclude<OpenMenu, null>) => {
    setOpenMenu((prev) => {
      const next = prev === menu ? null : menu
      if (next === "search") {
        setTimeout(() => searchInputRef.current?.focus(), 0)
      }
      return next
    })
  }

  return (
    <header
      ref={headerRef}
      className="relative z-40 flex h-[48px] shrink-0 items-center justify-between border-b border-white/[0.05] bg-[#030919] px-[22px]"
    >
      {/* Left Brand */}
      <button
        type="button"
        onClick={() => {
          onNavigate("dashboard")
          setOpenMenu(null)
        }}
        className="flex items-center transition-opacity hover:opacity-90"
      >
        <AcmeTechLogo colorTheme={colorTheme} />
      </button>

      {/* Right Interactive Search, Notifications, Profile Controls */}
      <div className="flex items-center gap-2.5">
        {/* Global Command Search Trigger & Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-label="Search"
            onClick={() => toggleMenu("search")}
            className={`flex h-[32px] items-center gap-2 rounded-[5px] border px-2.5 text-[12px] transition-colors ${
              openMenu === "search"
                ? "border-[#5B7CFA] bg-[#161E34] text-[#F4F6FA]"
                : "border-white/[0.06] bg-[#111829] text-[#8F9BB3] hover:border-white/[0.12] hover:text-[#E2E8F5]"
            }`}
          >
            <Search className="h-[14px] w-[14px] text-[#85A5C8]" strokeWidth={1.9} />
            <span className="hidden w-[168px] truncate text-left md:inline">
              {searchQuery ? searchQuery : "Search assets, CVEs, actors..."}
            </span>
            <kbd className="hidden items-center gap-0.5 rounded-[4px] border border-border bg-background px-1.5 py-[1px] font-sans text-[10px] font-medium text-muted-foreground lg:inline-flex">
              <span>Ctrl</span>
              <span className="opacity-60">+</span>
              <span>K</span>
            </kbd>
          </button>

          {openMenu === "search" && (
            <div className="absolute right-0 mt-2 w-[390px] overflow-hidden rounded-[6px] border border-[#35394A] bg-[#212735] shadow-2xl">
              <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[#161C2A] px-3 py-2.5">
                <Search className="h-[15px] w-[15px] shrink-0 text-[#5B7CFA]" />
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter findings, hosts, URLs, threat actors..."
                  className="w-full bg-transparent text-[12.5px] text-[#F4F6FA] placeholder-[#7B8498] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="rounded p-0.5 text-[#838C9E] hover:bg-white/[0.06] hover:text-white"
                  >
                    <X className="h-[13px] w-[13px]" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 border-b border-white/[0.05] px-3 py-1.5 text-[11px]">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "findings", label: "Findings" },
                    { id: "assets", label: "Assets" },
                    { id: "urls", label: "URLs" },
                    { id: "actors", label: "Actors" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchScope(tab.id)}
                    className={`rounded-[3px] px-2 py-0.5 transition-colors ${
                      searchScope === tab.id
                        ? "bg-[#364EE4] font-medium text-white"
                        : "text-[#8D96A8] hover:bg-white/[0.05] hover:text-[#E2E8F5]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="max-h-[290px] divide-y divide-white/[0.04] overflow-y-auto">
                {searchItems.length === 0 ? (
                  <div className="px-4 py-6 text-center text-[12px] text-[#838C9E]">
                    No matching items for &ldquo;{searchQuery}&rdquo;
                  </div>
                ) : (
                  searchItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.nav)
                        setOpenMenu(null)
                      }}
                      className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#293142]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[12.5px] font-medium text-[#EEF1F7]">
                          {item.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#8D96A8]">
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-[3px] border border-[#1C3554] bg-[#132238] px-1.5 py-[1px] text-[10px] font-medium text-[#85A5C8]">
                        {item.badge}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => toggleMenu("notifications")}
            className={`relative flex h-[32px] w-[32px] items-center justify-center rounded-[5px] border transition-colors ${
              openMenu === "notifications"
                ? "border-[#5B7CFA] bg-[#161E34] text-white"
                : "border-white/[0.06] bg-[#111829] text-[#94A0B8] hover:border-white/[0.12] hover:text-white"
            }`}
          >
            <Bell className="h-[15.5px] w-[15.5px]" strokeWidth={1.85} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#D16B74] px-1 text-[9.5px] font-semibold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {openMenu === "notifications" && (
            <div className="absolute right-0 mt-2 w-[360px] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl">
              <div className="flex items-center justify-between border-b border-border bg-muted/60 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-[15px] w-[15px] text-destructive" />
                  <span className="text-[12.5px] font-medium text-foreground">Security Alerts</span>
                  {unreadCount > 0 && (
                    <span
                      data-severity="Critical"
                      className="rounded-[4px] border px-1.5 py-[1px] text-[10px] font-medium"
                    >
                      {unreadCount} Unread
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <CheckCheck className="h-[13px] w-[13px]" />
                  Mark all read
                </button>
              </div>

              <div className="flex items-center gap-1 border-b border-border bg-popover px-3 py-1.5 text-[11px]">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "critical", label: "Critical" },
                    { id: "asm", label: "Attack Surface" },
                    { id: "ti", label: "Threat Intel" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setNotifFilter(tab.id)}
                    className={`rounded-[4px] px-2 py-0.5 transition-colors ${
                      notifFilter === tab.id
                        ? "bg-primary font-medium text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="max-h-[300px] divide-y divide-border overflow-y-auto bg-popover">
                {filteredNotifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleOpenNotif(n)}
                    className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-accent ${
                      n.unread ? "bg-muted/70" : "bg-popover"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-[7px] w-[7px] shrink-0 rounded-full ${
                        n.unread
                          ? n.severity === "Critical"
                            ? "bg-[#EF5350]"
                            : n.severity === "High"
                              ? "bg-[#F97316]"
                              : "bg-[#3B82F6]"
                          : "bg-transparent"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          data-severity={n.severity}
                          className="rounded-[4px] border px-1.5 py-[1px] text-[10px] font-medium"
                        >
                          {n.severity}
                        </span>
                        <span className="text-[10.5px] text-muted-foreground">{n.time}</span>
                      </div>
                      <div className="mt-1 text-[12px] leading-snug font-medium text-foreground">
                        {n.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">{n.detail}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-border bg-muted/60 px-3.5 py-2 text-[11px]">
                <span className="text-muted-foreground">Streaming live perimeter telemetry</span>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("changes")
                    setOpenMenu(null)
                  }}
                  className="font-medium text-foreground hover:underline"
                >
                  Change log →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Official shadcn Profile & Theme Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Account profile menu"
            onClick={() => setOpenMenu(null)}
            className="flex h-[34px] items-center gap-2 rounded-[5px] border border-white/[0.06] bg-[#111829] px-2 text-[#BAC5D8] transition-colors outline-none hover:border-white/[0.12] hover:text-white data-popup-open:border-ring data-popup-open:text-foreground"
          >
            <ClientAvatarIcon className="h-[22px] w-[22px] shrink-0" />
            <div className="hidden text-left leading-tight sm:block">
              <div className="text-[12px] font-medium text-[#F4F6FA]">Alex Mercer</div>
              <div className="text-[10px] text-[#7F8BA2]">Acme SecOps</div>
            </div>
            <ChevronDown className="h-[13px] w-[13px] text-[#8E9AAF]" strokeWidth={2} />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-[276px] rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-2xl"
          >
            {/* Analyst Identity Header */}
            <div className="mb-1 rounded-lg border border-border/60 bg-muted/60 px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <ClientAvatarIcon className="h-[30px] w-[30px] shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-foreground">
                    Alex Mercer
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    a.mercer@acmetech.io
                  </div>
                </div>
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded border border-border bg-background/70 px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                Principal ASM Lead · Okta MFA Active
              </div>
            </div>

            {/* Theme Controls: Dark/Light Toggle + Inner Color Theme Dropdown */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2 py-1 text-[10px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                Appearance
              </DropdownMenuLabel>

              <DropdownMenuItem
                closeOnClick={false}
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-[12.5px]"
              >
                <div className="flex items-center gap-2">
                  {resolvedTheme === "dark" ? (
                    <Moon className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Sun className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span>{resolvedTheme === "dark" ? "Dark mode" : "Light mode"}</span>
                </div>
                <span
                  aria-hidden="true"
                  className={`inline-flex h-[18px] w-[32px] items-center rounded-full border border-border p-0.5 transition-colors ${
                    resolvedTheme === "dark" ? "bg-primary justify-end" : "bg-muted justify-start"
                  }`}
                >
                  <span className="h-3 w-3 rounded-full bg-background shadow-sm" />
                </span>
              </DropdownMenuItem>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="cursor-pointer rounded-lg px-2.5 py-2 text-[12.5px]">
                  <Palette className="h-4 w-4 text-muted-foreground" />
                  <span>Color theme</span>
                  <span className="ml-auto mr-1 text-[11px] text-muted-foreground capitalize">
                    {colorTheme === "mono"
                      ? "B&W"
                      : colorTheme === "marine"
                        ? "Marine"
                        : "Gradient"}
                  </span>
                </DropdownMenuSubTrigger>

                <DropdownMenuSubContent
                  sideOffset={6}
                  className="w-[215px] rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-2xl"
                >
                  <DropdownMenuLabel className="px-2 py-1 text-[10px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Select Color Theme
                  </DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={colorTheme}
                    onValueChange={(val) => setColorTheme(val as ColorTheme)}
                  >
                    <DropdownMenuRadioItem
                      value="gradient"
                      className="cursor-pointer rounded-lg py-2 pl-2.5 pr-8 text-[12.5px]"
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                        style={{
                          background:
                            "linear-gradient(135deg, #3B5BFE 0%, #745AA1 55%, #D16B74 100%)",
                        }}
                      />
                      <div className="min-w-0">
                        <div className="font-medium leading-tight">Primary Gradient</div>
                        <div className="text-[10px] text-muted-foreground">
                          Cobalt, violet &amp; rose
                        </div>
                      </div>
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      value="mono"
                      className="cursor-pointer rounded-lg py-2 pl-2.5 pr-8 text-[12.5px]"
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-border"
                        style={{
                          background: "linear-gradient(135deg, #09090b 50%, #fafafa 50%)",
                        }}
                      />
                      <div className="min-w-0">
                        <div className="font-medium leading-tight">Pure Black &amp; White</div>
                        <div className="text-[10px] text-muted-foreground">
                          Monochrome shadcn UI
                        </div>
                      </div>
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      value="marine"
                      className="cursor-pointer rounded-lg py-2 pl-2.5 pr-8 text-[12.5px]"
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#38A3B6]/40"
                        style={{
                          background:
                            "linear-gradient(135deg, #020C10 0%, #1B7289 55%, #84D8E4 100%)",
                        }}
                      />
                      <div className="min-w-0">
                        <div className="font-medium leading-tight">Marine Foundations</div>
                        <div className="text-[10px] text-muted-foreground">
                          Deep teal &amp; marine cyan
                        </div>
                      </div>
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuGroup>

            <DropdownMenuSeparator className="my-1 bg-border/70" />

            {/* Organization Scope Switcher */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2 py-1 text-[10px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                Organization Scope
              </DropdownMenuLabel>
              {ORGS.map((org) => {
                const isCurrent = org.id === activeOrg
                return (
                  <DropdownMenuItem
                    key={org.id}
                    onClick={() => {
                      onOrgChange(org.id)
                      setSessionNotice(null)
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] ${
                      isCurrent ? "bg-accent text-accent-foreground" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                      <div>
                        <div className="font-medium leading-tight">{org.id}</div>
                        <div className="text-[10px] text-muted-foreground">{org.assets}</div>
                      </div>
                    </div>
                    {isCurrent && <Check className="h-3.5 w-3.5 text-foreground" />}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuGroup>

            <DropdownMenuSeparator className="my-1 bg-border/70" />

            {/* Quick Navigation Actions */}
            <DropdownMenuGroup>
              {[
                { label: "Plan & Quotas", nav: "plan", Icon: CreditCard },
                { label: "Integrations & API Keys", nav: "integrations", Icon: KeyRound },
                { label: "Service Desk", nav: "service-desk", Icon: Headphones },
                { label: "Workspace Settings", nav: "settings", Icon: Settings },
              ].map(({ label, nav, Icon }) => (
                <DropdownMenuItem
                  key={nav}
                  onClick={() => onNavigate(nav)}
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-[12px]"
                >
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{label}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>

            <DropdownMenuSeparator className="my-1 bg-border/70" />

            {/* Footer Session Control */}
            <div className="px-2.5 py-1.5">
              {sessionNotice ? (
                <div className="text-[11px] text-muted-foreground">{sessionNotice}</div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] text-muted-foreground">SSO · Expires in 8h</span>
                  <button
                    type="button"
                    onClick={() => setSessionNotice("Session token rotated & audit logged")}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-destructive transition-opacity hover:opacity-80"
                  >
                    <LogOut className="h-3 w-3" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
