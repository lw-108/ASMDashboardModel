import { useEffect, useMemo, useRef, useState } from "react"
import {
  Bell,
  Building2,
  Check,
  CheckCheck,
  ChevronDown,
  Command,
  CreditCard,
  Headphones,
  KeyRound,
  LogOut,
  Search,
  Settings,
  ShieldAlert,
  X,
} from "lucide-react"

import { AcmeTechLogo, ClientAvatarIcon } from "@/components/icons"
import { ASM_FINDINGS, ASM_SERVICES, DISCOVERED_URLS } from "@/data/asmData"
import { THREAT_COLUMNS } from "@/data/threatLandscape"

export interface TopBarProps {
  activeOrg: string
  onOrgChange: (org: string) => void
  onNavigate: (navId: string) => void
}

type OpenMenu = "search" | "notifications" | "profile" | null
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
        <AcmeTechLogo />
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
            <span className="hidden items-center gap-0.5 rounded-[3px] border border-white/[0.08] bg-[#0B1120] px-1.5 py-[1px] text-[10px] font-medium text-[#7B8498] lg:inline-flex">
              <Command className="h-[10px] w-[10px]" />K
            </span>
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
            <div className="absolute right-0 mt-2 w-[360px] overflow-hidden rounded-[6px] border border-[#35394A] bg-[#212735] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#161C2A] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-[15px] w-[15px] text-[#D16B74]" />
                  <span className="text-[12.5px] font-medium text-[#F4F6FA]">Security Alerts</span>
                  {unreadCount > 0 && (
                    <span className="rounded-[3px] border border-[#4D2C36] bg-[#2D1D26] px-1.5 py-[1px] text-[10px] font-medium text-[#D16B74]">
                      {unreadCount} Unread
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] text-[#85A5C8] transition-colors hover:text-white"
                >
                  <CheckCheck className="h-[13px] w-[13px]" />
                  Mark all read
                </button>
              </div>

              <div className="flex items-center gap-1 border-b border-white/[0.05] px-3 py-1.5 text-[11px]">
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
                    className={`rounded-[3px] px-2 py-0.5 transition-colors ${
                      notifFilter === tab.id
                        ? "bg-[#364EE4] font-medium text-white"
                        : "text-[#8D96A8] hover:bg-white/[0.05] hover:text-[#E2E8F5]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="max-h-[300px] divide-y divide-white/[0.04] overflow-y-auto">
                {filteredNotifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleOpenNotif(n)}
                    className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-[#293142] ${
                      n.unread ? "bg-[#1B2233]" : ""
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-[7px] w-[7px] shrink-0 rounded-full ${
                        n.unread
                          ? n.severity === "Critical"
                            ? "bg-[#D16B74]"
                            : "bg-[#5B7CFA]"
                          : "bg-transparent"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-[3px] border px-1.5 py-[1px] text-[10px] font-medium ${
                            n.severity === "Critical"
                              ? "border-[#4D2C36] bg-[#2D1D26] text-[#D16B74]"
                              : n.severity === "High"
                                ? "border-[#543A28] bg-[#2E2219] text-[#E0975C]"
                                : "border-[#1C3554] bg-[#132238] text-[#4C92D4]"
                          }`}
                        >
                          {n.severity}
                        </span>
                        <span className="text-[10.5px] text-[#7B8498]">{n.time}</span>
                      </div>
                      <div className="mt-1 text-[12px] leading-snug font-medium text-[#EEF1F7]">
                        {n.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8D96A8]">{n.detail}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.05] bg-[#161C2A] px-3.5 py-2 text-[11px]">
                <span className="text-[#7B8498]">Streaming live perimeter telemetry</span>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("changes")
                    setOpenMenu(null)
                  }}
                  className="font-medium text-[#85A5C8] hover:underline"
                >
                  Change log →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Profile & Organization Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-label="Account profile menu"
            aria-expanded={openMenu === "profile"}
            onClick={() => toggleMenu("profile")}
            className={`flex h-[34px] items-center gap-2 rounded-[5px] border px-2 transition-colors ${
              openMenu === "profile"
                ? "border-[#5B7CFA] bg-[#161E34] text-white"
                : "border-white/[0.06] bg-[#111829] text-[#BAC5D8] hover:border-white/[0.12] hover:text-white"
            }`}
          >
            <ClientAvatarIcon className="h-[22px] w-[22px] shrink-0" />
            <div className="hidden text-left leading-tight sm:block">
              <div className="text-[12px] font-medium text-[#F4F6FA]">Alex Mercer</div>
              <div className="text-[10px] text-[#7F8BA2]">Acme SecOps</div>
            </div>
            <ChevronDown
              className={`h-[13px] w-[13px] text-[#8E9AAF] transition-transform ${
                openMenu === "profile" ? "rotate-180" : ""
              }`}
              strokeWidth={2}
            />
          </button>

          {openMenu === "profile" && (
            <div className="absolute right-0 mt-2 w-[285px] overflow-hidden rounded-[6px] border border-[#35394A] bg-[#212735] shadow-2xl">
              {/* Analyst Identity Header */}
              <div className="border-b border-white/[0.06] bg-[#161C2A] px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  <ClientAvatarIcon className="h-[32px] w-[32px] shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-[#F4F6FA]">Alex Mercer</div>
                    <div className="truncate text-[11px] text-[#838C9E]">a.mercer@acmetech.io</div>
                  </div>
                </div>
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-[3px] border border-[#1C3554] bg-[#132238] px-2 py-0.5 text-[10.5px] font-medium text-[#4C92D4]">
                  Principal ASM Lead · Okta MFA Active
                </div>
              </div>

              {/* Tenant / Scope Switcher */}
              <div className="border-b border-white/[0.06] p-2">
                <div className="px-2 py-1 text-[10px] font-semibold tracking-[0.06em] text-[#7B8498] uppercase">
                  Organization Scope
                </div>
                {ORGS.map((org) => {
                  const isCurrent = org.id === activeOrg
                  return (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => {
                        onOrgChange(org.id)
                        setSessionNotice(null)
                      }}
                      className={`flex w-full items-center justify-between rounded-[4px] px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                        isCurrent
                          ? "bg-[#2C3652] text-[#F4F6FA]"
                          : "text-[#B6C0D4] hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className="h-[13.5px] w-[13.5px] text-[#85A5C8]" />
                        <div>
                          <div className="font-medium">{org.id}</div>
                          <div className="text-[10px] text-[#7B8498]">{org.assets}</div>
                        </div>
                      </div>
                      {isCurrent && <Check className="h-[14px] w-[14px] text-[#5B7CFA]" />}
                    </button>
                  )
                })}
              </div>

              {/* Quick Navigation Actions */}
              <div className="p-2 text-[12px]">
                {[
                  { label: "Plan & Quotas", nav: "plan", Icon: CreditCard },
                  { label: "Integrations & API Keys", nav: "integrations", Icon: KeyRound },
                  { label: "Service Desk", nav: "service-desk", Icon: Headphones },
                  { label: "Workspace Settings", nav: "settings", Icon: Settings },
                ].map(({ label, nav, Icon }) => (
                  <button
                    key={nav}
                    type="button"
                    onClick={() => {
                      onNavigate(nav)
                      setOpenMenu(null)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-1.5 text-left text-[#CBD3E3] transition-colors hover:bg-white/[0.05] hover:text-white"
                  >
                    <Icon className="h-[14px] w-[14px] text-[#85A5C8]" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Footer Session Control */}
              <div className="border-t border-white/[0.06] bg-[#161C2A] px-3 py-2">
                {sessionNotice ? (
                  <div className="text-[11px] text-[#85A5C8]">{sessionNotice}</div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] text-[#7B8498]">SSO · Expires in 8h</span>
                    <button
                      type="button"
                      onClick={() => setSessionNotice("Session token rotated & audit logged")}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#D16B74] transition-colors hover:text-[#EA8B94]"
                    >
                      <LogOut className="h-[12.5px] w-[12.5px]" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
