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
