import { useState, type SVGProps } from "react"
import {
  Cloud,
  Code2,
  Cpu,
  createLucideIcon,
  Database,
  File as FileIcon,
  FileArchive,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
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

/* ==========================================================================
   1. Custom Slash Icon (used in Ask AI Chat)
   ========================================================================== */

export const Slash = createLucideIcon("slash", [
  ["path", { d: "M16 2 8 22", key: "j6pkey" }],
])

/* ==========================================================================
   2. Chat Attachment File Icons
   ========================================================================== */

export type AttachmentKind =
  | "image"
  | "archive"
  | "document"
  | "spreadsheet"
  | "code"
  | "other"

export function detectFileKind(filename: string): AttachmentKind {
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

export function FileTypeIcon({
  kind,
  className = "h-3.5 w-3.5",
}: {
  kind: AttachmentKind
  className?: string
}) {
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

/* ==========================================================================
   3. Technology Icons (CDN SimpleIcons + local SVGs + Lucide fallbacks)
   ========================================================================== */

interface TechMeta {
  src?: string
  invertDark?: boolean
  slug?: string
  color?: string
  fallback:
    | "cloud"
    | "code"
    | "cpu"
    | "db"
    | "globe"
    | "key"
    | "lock"
    | "mail"
    | "monitor"
    | "server"
    | "shield"
    | "terminal"
    | "wrench"
}

const TECH_RULES: Array<[RegExp, TechMeta]> = [
  [/nginx/i, { slug: "nginx", color: "009639", fallback: "server" }],
  [/openresty/i, { src: "/openresty.svg", fallback: "server" }],
  [/express/i, { src: "/express.svg", invertDark: true, fallback: "code" }],
  [/hsts/i, { src: "/hsts.svg", fallback: "lock" }],
  [/apache/i, { slug: "apache", color: "D22128", fallback: "server" }],
  [/argocd/i, { slug: "argo", color: "EF7B4D", fallback: "cpu" }],
  [/amazon\s*web\s*services|\baws\b/i, { src: "/aws-s3.svg", fallback: "cloud" }],
  [/cloudfront/i, { slug: "cloudflare", color: "8C4FFF", fallback: "cloud" }],
  [/kestrel/i, { slug: "dotnet", color: "512BD4", fallback: "server" }],
  [/microsoft\s*asp\.net|asp\.net/i, { slug: "dotnet", color: "512BD4", fallback: "code" }],
  [/aws\s*s3|\bs3\b/i, { src: "/aws-s3.svg", fallback: "cloud" }],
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

function TechFallbackIcon({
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
    return <TechFallbackIcon kind={meta.fallback} className={`${className} text-muted-foreground`} />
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

/* ==========================================================================
   4. Custom App, Brand, Sidebar & Exposure Vector Icons
   ========================================================================== */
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
