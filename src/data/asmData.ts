export type Severity = "Critical" | "High" | "Medium" | "Low" | "Info"
export type FindingStatus = "Detected" | "Under review" | "Solved" | "False positive"

export interface SecurityScoreBreakdown {
  category: string
  score: number
  delta: number
  issues: number
  type: "Cybercriminal" | "Nation-State"
}

export const ASM_SECURITY_SCORE = {
  overall: 74,
  grade: "B-",
  delta30d: -3,
  benchmarkPeerAvg: 79,
  lastEvaluated: "15 Dec 2026 · 16:30 UTC",
  breakdown: [
    { category: "Network & Open Ports", score: 68, delta: -5, issues: 23, type: "Cybercriminal" },
    { category: "TLS & Certificate Hygiene", score: 82, delta: +4, issues: 19, type: "Nation-State" },
    { category: "Web Apps & API Headers", score: 71, delta: -2, issues: 44, type: "Cybercriminal" },
    { category: "Cloud & Storage Exposure", score: 65, delta: -7, issues: 18, type: "Nation-State" },
    { category: "Perimeter CVE Patching", score: 79, delta: +3, issues: 43, type: "Cybercriminal" },
  ] as SecurityScoreBreakdown[],
}

export interface PosturePoint {
  date: string
  score: number
  exposures: number
  shadowAssets: number
}

export const POSTURE_TREND: PosturePoint[] = [
  { date: "01 Oct", score: 81, exposures: 112, shadowAssets: 245 },
  { date: "08 Oct", score: 80, exposures: 118, shadowAssets: 251 },
  { date: "15 Oct", score: 78, exposures: 124, shadowAssets: 263 },
  { date: "22 Oct", score: 79, exposures: 119, shadowAssets: 269 },
  { date: "29 Oct", score: 77, exposures: 131, shadowAssets: 280 },
  { date: "05 Nov", score: 75, exposures: 138, shadowAssets: 294 },
  { date: "12 Nov", score: 76, exposures: 135, shadowAssets: 298 },
  { date: "19 Nov", score: 74, exposures: 144, shadowAssets: 305 },
  { date: "26 Nov", score: 73, exposures: 151, shadowAssets: 312 },
  { date: "03 Dec", score: 75, exposures: 141, shadowAssets: 309 },
  { date: "10 Dec", score: 74, exposures: 149, shadowAssets: 315 },
  { date: "15 Dec", score: 74, exposures: 147, shadowAssets: 318 },
]

export interface AssetCategoryStat {
  label: string
  count: number
  percentage: number
  color: string
  shadowCount: number
}

export const ASSET_DISTRIBUTION: AssetCategoryStat[] = [
  { label: "Subdomains", count: 1684, percentage: 35, color: "#4E78E8", shadowCount: 142 },
  { label: "IPv4 / IPv6 Hosts", count: 1120, percentage: 23, color: "#6E5CC9", shadowCount: 64 },
  { label: "Web Apps & APIs", count: 794, percentage: 17, color: "#36A2EB", shadowCount: 58 },
  { label: "SSL / TLS Certs", count: 456, percentage: 9, color: "#9C5BA0", shadowCount: 18 },
  { label: "Root Domains", count: 412, percentage: 9, color: "#364EE4", shadowCount: 9 },
  { label: "Cloud & Buckets", count: 346, percentage: 7, color: "#D16B74", shadowCount: 27 },
]

export interface SeverityStat {
  severity: Severity
  count: number
  slaCompliance: number
  color: string
}

export const EXPOSURE_BY_SEVERITY: SeverityStat[] = [
  { severity: "Critical", count: 14, slaCompliance: 78, color: "#D16B74" },
  { severity: "High", count: 38, slaCompliance: 84, color: "#D98E54" },
  { severity: "Medium", count: 61, slaCompliance: 91, color: "#5B7CFA" },
  { severity: "Low", count: 34, slaCompliance: 96, color: "#4C92D4" },
]

export interface DiscoveryWeek {
  week: string
  added: number
  removed: number
  shadow: number
}

export const DISCOVERY_VELOCITY: DiscoveryWeek[] = [
  { week: "W44", added: 84, removed: 32, shadow: 19 },
  { week: "W45", added: 112, removed: 41, shadow: 28 },
  { week: "W46", added: 96, removed: 55, shadow: 24 },
  { week: "W47", added: 138, removed: 48, shadow: 37 },
  { week: "W48", added: 104, removed: 62, shadow: 22 },
  { week: "W49", added: 149, removed: 39, shadow: 41 },
  { week: "W50", added: 121, removed: 53, shadow: 31 },
  { week: "W51", added: 93, removed: 44, shadow: 26 },
]

export const CLOUD_ASN_BREAKDOWN = [
  { provider: "Amazon Web Services (AS16509)", assets: 2021, share: 42 },
  { provider: "Microsoft Azure (AS8075)", assets: 1155, share: 24 },
  { provider: "Cloudflare Edge (AS13335)", assets: 722, share: 15 },
  { provider: "Corporate On-Premises (AS49102)", assets: 577, share: 12 },
  { provider: "Google Cloud Platform (AS15169)", assets: 337, share: 7 },
]

export interface AsmTarget {
  id: string
  seed: string
  type: "Root Domain" | "CIDR Block" | "ASN" | "Cloud Org" | "M&A Subsidiary"
  businessUnit: string
  discoveredAssets: number
  criticalFindings: number
  scanFrequency: "Continuous" | "Every 6h" | "Daily"
  lastScan: string
  status: "Active" | "Paused"
}

export const ASM_TARGETS: AsmTarget[] = [
  {
    id: "TGT-01",
    seed: "acme-fin.com",
    type: "Root Domain",
    businessUnit: "Core FinTech Platform",
    discoveredAssets: 1642,
    criticalFindings: 6,
    scanFrequency: "Continuous",
    lastScan: "4m ago",
    status: "Active",
  },
  {
    id: "TGT-02",
    seed: "198.51.100.0/22",
    type: "CIDR Block",
    businessUnit: "EMEA Data Center",
    discoveredAssets: 814,
    criticalFindings: 3,
    scanFrequency: "Every 6h",
    lastScan: "42m ago",
    status: "Active",
  },
  {
    id: "TGT-03",
    seed: "AS49102",
    type: "ASN",
    businessUnit: "Corporate Backbone",
    discoveredAssets: 577,
    criticalFindings: 2,
    scanFrequency: "Continuous",
    lastScan: "11m ago",
    status: "Active",
  },
  {
    id: "TGT-04",
    seed: "aws-org-prod-9941",
    type: "Cloud Org",
    businessUnit: "Cloud Infrastructure",
    discoveredAssets: 948,
    criticalFindings: 2,
    scanFrequency: "Continuous",
    lastScan: "8m ago",
    status: "Active",
  },
  {
    id: "TGT-05",
    seed: "paybridge-eu.io",
    type: "M&A Subsidiary",
    businessUnit: "PayBridge Acquisition (Q3)",
    discoveredAssets: 519,
    criticalFindings: 1,
    scanFrequency: "Every 6h",
    lastScan: "1h ago",
    status: "Active",
  },
  {
    id: "TGT-06",
    seed: "acme-sandbox-dev.net",
    type: "Root Domain",
    businessUnit: "R&D Engineering",
    discoveredAssets: 312,
    criticalFindings: 0,
    scanFrequency: "Daily",
    lastScan: "7h ago",
    status: "Paused",
  },
]

export interface AsmAsset {
  id: string
  hostname: string
  ip: string
  assetType: "Web App" | "API Gateway" | "Database" | "VPN / Edge" | "Cloud Bucket" | "Mail / DNS"
  cloudProvider: string
  ports: number[]
  technologies: string[]
  tlsDaysLeft: number | null
  owner: string
  shadowIt: boolean
  riskScore: number
  findingsCount: number
  firstSeen: string
}

export const ASM_ASSETS: AsmAsset[] = [
  {
    id: "AST-101",
    hostname: "vpn.eu.acme-fin.com",
    ip: "198.51.100.14",
    assetType: "VPN / Edge",
    cloudProvider: "Corporate On-Prem",
    ports: [443, 4443],
    technologies: ["PAN-OS 10.2", "GlobalProtect"],
    tlsDaysLeft: 142,
    owner: "NetOps EMEA",
    shadowIt: false,
    riskScore: 96,
    findingsCount: 3,
    firstSeen: "14 Jan 2023",
  },
  {
    id: "AST-102",
    hostname: "staging-db-02.paybridge-eu.io",
    ip: "54.212.88.41",
    assetType: "Database",
    cloudProvider: "AWS eu-west-1",
    ports: [22, 5432],
    technologies: ["PostgreSQL 14.6", "OpenSSH 8.4"],
    tlsDaysLeft: null,
    owner: "Unassigned",
    shadowIt: true,
    riskScore: 94,
    findingsCount: 4,
    firstSeen: "09 Dec 2026",
  },
  {
    id: "AST-103",
    hostname: "s3://acme-fin-kyc-exports-dev",
    ip: "52.216.144.19",
    assetType: "Cloud Bucket",
    cloudProvider: "AWS us-east-1",
    ports: [443],
    technologies: ["AWS S3", "Public ListACL"],
    tlsDaysLeft: 290,
    owner: "Data Engineering",
    shadowIt: true,
    riskScore: 91,
    findingsCount: 2,
    firstSeen: "02 Dec 2026",
  },
  {
    id: "AST-104",
    hostname: "sso.acme-fin.com",
    ip: "104.18.42.90",
    assetType: "Web App",
    cloudProvider: "Cloudflare Edge",
    ports: [80, 443],
    technologies: ["Okta Custom", "Nginx 1.24"],
    tlsDaysLeft: 64,
    owner: "IAM Team",
    shadowIt: false,
    riskScore: 78,
    findingsCount: 2,
    firstSeen: "05 Mar 2022",
  },
  {
    id: "AST-105",
    hostname: "api-v1.acme-fin.com",
    ip: "34.231.19.77",
    assetType: "API Gateway",
    cloudProvider: "AWS us-east-1",
    ports: [443, 8443],
    technologies: ["Kong Gateway", "Node.js", "GraphQL"],
    tlsDaysLeft: 18,
    owner: "Payments API",
    shadowIt: false,
    riskScore: 82,
    findingsCount: 5,
    firstSeen: "18 Aug 2023",
  },
  {
    id: "AST-106",
    hostname: "jenkins-legacy.acme-fin.com",
    ip: "20.112.44.108",
    assetType: "Web App",
    cloudProvider: "Azure East US",
    ports: [80, 443, 8080],
    technologies: ["Jenkins 2.387", "Java 11"],
    tlsDaysLeft: 9,
    owner: "Unassigned",
    shadowIt: true,
    riskScore: 89,
    findingsCount: 6,
    firstSeen: "27 Nov 2026",
  },
  {
    id: "AST-107",
    hostname: "redis-cache-03.acme-fin.com",
    ip: "198.51.101.88",
    assetType: "Database",
    cloudProvider: "Corporate On-Prem",
    ports: [6379],
    technologies: ["Redis 6.2.1"],
    tlsDaysLeft: null,
    owner: "Platform Ops",
    shadowIt: true,
    riskScore: 87,
    findingsCount: 2,
    firstSeen: "11 Dec 2026",
  },
  {
    id: "AST-108",
    hostname: "mx01.acme-fin.com",
    ip: "198.51.100.5",
    assetType: "Mail / DNS",
    cloudProvider: "Corporate On-Prem",
    ports: [25, 465, 587],
    technologies: ["Postfix", "SPF/DMARC"],
    tlsDaysLeft: 195,
    owner: "IT Messaging",
    shadowIt: false,
    riskScore: 41,
    findingsCount: 1,
    firstSeen: "10 Jan 2021",
  },
]

export interface AsmServiceScreenshot {
  title: string
  brand: string
  theme: "light" | "dark" | "console"
  urlBar: string
  subtitle: string
}

export interface AsmServiceCertificate {
  daysLeft: number
  issuer: string
  subject: string
  tlsVersion: string
  cipher: string
}

export interface AsmServiceRecord {
  id: string
  host: string
  domain: string
  port: number
  statusCode?: number
  title?: string
  ip: string
  riskLevel: "Critical" | "High" | "Medium" | "Low"
  protocol: string
  bannerChip?: string
  dataSource: "Probed" | "Search data"
  dnsType: "A" | "CNAME" | "AAAA" | "MX"
  dnsValue: string
  screenshot?: AsmServiceScreenshot
  technologies: string[]
  webServer?: string
  certificate?: AsmServiceCertificate
  time: string
  shadowIt?: boolean
}

export const ASM_SERVICES: AsmServiceRecord[] = [
  {
    id: "SRV-01",
    host: "vpn.eu.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "GlobalProtect Portal",
    ip: "198.51.100.14",
    riskLevel: "Critical",
    protocol: "https pan-os",
    bannerChip: "GlobalProtect",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "198.51.100.14",
    screenshot: {
      title: "GlobalProtect",
      brand: "PAN-OS Portal",
      theme: "light",
      urlBar: "vpn.eu.acme-fin.com",
      subtitle: "Enterprise VPN Gateway · CVE-2024-3400",
    },
    technologies: ["PAN-OS 10.2", "OpenSSL"],
    webServer: "PAN-OS HTTPD",
    certificate: {
      daysLeft: 142,
      issuer: "CN=DigiCert Global G2, O=DigiCert",
      subject: "vpn.eu.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 15, 2026",
  },
  {
    id: "SRV-02",
    host: "jenkins-legacy.acme-fin.com",
    domain: "acme-fin.com",
    port: 8080,
    statusCode: 200,
    title: "Script Console [Jenkins]",
    ip: "20.112.44.108",
    riskLevel: "Critical",
    protocol: "https jetty",
    bannerChip: "Jenkins 2.387",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "20.112.44.108",
    screenshot: {
      title: "Jenkins",
      brand: "Script Console",
      theme: "dark",
      urlBar: "jenkins-legacy.acme-fin.com:8080/script",
      subtitle: "Unauthenticated Groovy Script Console",
    },
    technologies: ["Jenkins 2.387", "Java 11", "Jetty"],
    webServer: "Jetty 10.0",
    certificate: {
      daysLeft: 9,
      issuer: "CN=R10, O=Let's Encrypt",
      subject: "jenkins-legacy.acme-fin.com",
      tlsVersion: "TLS 1.1",
      cipher: "TLS_RSA_WITH_AES_128_CBC_SHA",
    },
    time: "Dec 15, 2026",
    shadowIt: true,
  },
  {
    id: "SRV-03",
    host: "staging-db-02.paybridge-eu.io",
    domain: "paybridge-eu.io",
    port: 5432,
    ip: "54.212.88.41",
    riskLevel: "Critical",
    protocol: "postgresql",
    bannerChip: "Search data",
    dataSource: "Search data",
    dnsType: "A",
    dnsValue: "54.212.88.41",
    technologies: ["PostgreSQL 14.6"],
    time: "Dec 15, 2026",
    shadowIt: true,
  },
  {
    id: "SRV-04",
    host: "s3.acme-fin-kyc-exports.amazonaws.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "ListBucketResult XML",
    ip: "52.216.144.19",
    riskLevel: "Critical",
    protocol: "https AmazonS3",
    bannerChip: "Public ListACL",
    dataSource: "Probed",
    dnsType: "CNAME",
    dnsValue: "s3-1-w.amazonaws.com",
    screenshot: {
      title: "Amazon S3",
      brand: "XML Bucket Index",
      theme: "light",
      urlBar: "acme-fin-kyc-exports-dev.s3.amazonaws.com",
      subtitle: "42 Exposed KYC Export Keys",
    },
    technologies: ["AWS S3"],
    webServer: "AmazonS3",
    certificate: {
      daysLeft: 290,
      issuer: "CN=Amazon RSA 2048 M02, O=Amazon",
      subject: "*.s3.amazonaws.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_128_GCM_SHA256",
    },
    time: "Dec 15, 2026",
    shadowIt: true,
  },
  {
    id: "SRV-05",
    host: "app1.acme-fin.com",
    domain: "acme-fin.com",
    port: 80,
    ip: "106.51.153.42",
    riskLevel: "Low",
    protocol: "http",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "106.51.153.42",
    technologies: [],
    time: "Dec 14, 2026",
  },
  {
    id: "SRV-06",
    host: "app1.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "Cyvorel Customer Portal",
    ip: "106.51.153.42",
    riskLevel: "Low",
    protocol: "https openresty",
    bannerChip: "openresty",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "106.51.153.42",
    screenshot: {
      title: "Cyvorel",
      brand: "Customer Portal",
      theme: "light",
      urlBar: "app1.acme-fin.com",
      subtitle: "OpenResty Edge Gateway",
    },
    technologies: ["Nginx", "OpenResty"],
    webServer: "OpenResty 1.25",
    certificate: {
      daysLeft: 56,
      issuer: "CN=YE2, O=Let's Encrypt",
      subject: "app1.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 14, 2026",
  },
  {
    id: "SRV-07",
    host: "app1.acme-fin.com",
    domain: "acme-fin.com",
    port: 1194,
    ip: "106.51.153.42",
    riskLevel: "Low",
    protocol: "tcp",
    bannerChip: "Search data",
    dataSource: "Search data",
    dnsType: "A",
    dnsValue: "106.51.153.42",
    technologies: ["OpenVPN"],
    time: "Dec 14, 2026",
  },
  {
    id: "SRV-08",
    host: "api-v1.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "Swagger UI — Payments OpenAPI v3",
    ip: "34.231.19.77",
    riskLevel: "High",
    protocol: "https kong",
    bannerChip: "Kong/3.4",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "34.231.19.77",
    screenshot: {
      title: "Swagger UI",
      brand: "Payments API v3",
      theme: "light",
      urlBar: "api-v1.acme-fin.com/swagger-ui.html",
      subtitle: "48 Unauthenticated Schema Routes",
    },
    technologies: ["Kong Gateway", "Node.js", "GraphQL", "Swagger UI"],
    webServer: "Kong 3.4",
    certificate: {
      daysLeft: 18,
      issuer: "CN=R11, O=Let's Encrypt",
      subject: "api-v1.acme-fin.com",
      tlsVersion: "TLS 1.2",
      cipher: "TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256",
    },
    time: "Dec 15, 2026",
  },
  {
    id: "SRV-09",
    host: "sso.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 302,
    title: "ACME Enterprise SSO",
    ip: "104.18.42.90",
    riskLevel: "Medium",
    protocol: "https cloudflare",
    bannerChip: "cloudflare",
    dataSource: "Probed",
    dnsType: "CNAME",
    dnsValue: "acme-fin.okta.com",
    screenshot: {
      title: "ACME SSO",
      brand: "Okta Identity",
      theme: "dark",
      urlBar: "sso.acme-fin.com/oauth2/v1",
      subtitle: "OAuth2 / SAML 2.0 Sign-In",
    },
    technologies: ["Okta Custom", "Nginx 1.24", "Cloudflare"],
    webServer: "Cloudflare",
    certificate: {
      daysLeft: 64,
      issuer: "CN=WE1, O=Google Trust Services",
      subject: "sso.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 15, 2026",
  },
  {
    id: "SRV-10",
    host: "redis-cache-03.acme-fin.com",
    domain: "acme-fin.com",
    port: 6379,
    ip: "198.51.101.88",
    riskLevel: "High",
    protocol: "redis",
    bannerChip: "No Auth",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "198.51.101.88",
    technologies: ["Redis 6.2.1"],
    time: "Dec 15, 2026",
    shadowIt: true,
  },
  {
    id: "SRV-11",
    host: "dev-portal.paybridge-eu.io",
    domain: "paybridge-eu.io",
    port: 443,
    statusCode: 200,
    title: "PayBridge Dev Sandbox",
    ip: "54.212.88.109",
    riskLevel: "High",
    protocol: "https apache",
    bannerChip: "Apache/2.4",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "54.212.88.109",
    screenshot: {
      title: "Index of /",
      brand: "Apache Directory",
      theme: "light",
      urlBar: "dev-portal.paybridge-eu.io/.env",
      subtitle: ".env & .git/HEAD Readable",
    },
    technologies: ["Apache 2.4", "PHP 8.1", "Laravel"],
    webServer: "Apache 2.4.57",
    certificate: {
      daysLeft: 27,
      issuer: "CN=R10, O=Let's Encrypt",
      subject: "*.paybridge-eu.io",
      tlsVersion: "TLS 1.2",
      cipher: "TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384",
    },
    time: "Dec 14, 2026",
    shadowIt: true,
  },
  {
    id: "SRV-12",
    host: "grafana-ops.acme-fin.com",
    domain: "acme-fin.com",
    port: 3000,
    statusCode: 200,
    title: "Grafana — Telemetry Prod",
    ip: "20.112.44.115",
    riskLevel: "Medium",
    protocol: "https grafana",
    bannerChip: "Grafana 10.2",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "20.112.44.115",
    screenshot: {
      title: "Grafana",
      brand: "Observability",
      theme: "dark",
      urlBar: "grafana-ops.acme-fin.com:3000/login",
      subtitle: "Prometheus Metrics Dashboards",
    },
    technologies: ["Grafana 10.2", "React", "Go"],
    webServer: "Grafana Embedded",
    certificate: {
      daysLeft: 81,
      issuer: "CN=DigiCert TLS RSA4096",
      subject: "grafana-ops.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 13, 2026",
  },
  {
    id: "SRV-13",
    host: "k8s-api.eu.acme-fin.com",
    domain: "acme-fin.com",
    port: 6443,
    statusCode: 403,
    title: "Kubernetes API Server",
    ip: "198.51.100.72",
    riskLevel: "Medium",
    protocol: "https k8s-apiserver",
    bannerChip: "kube-apiserver",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "198.51.100.72",
    technologies: ["Kubernetes 1.29", "Go"],
    webServer: "kube-apiserver",
    certificate: {
      daysLeft: 214,
      issuer: "CN=kubernetes-ca, O=ACME",
      subject: "k8s-api.eu.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 13, 2026",
  },
  {
    id: "SRV-14",
    host: "mx01.acme-fin.com",
    domain: "acme-fin.com",
    port: 587,
    ip: "198.51.100.5",
    riskLevel: "Low",
    protocol: "smtp starttls",
    bannerChip: "Postfix ESMTP",
    dataSource: "Probed",
    dnsType: "MX",
    dnsValue: "10 mx01.acme-fin.com",
    technologies: ["Postfix", "SPF/DMARC"],
    certificate: {
      daysLeft: 195,
      issuer: "CN=Sectigo RSA Domain, O=Sectigo",
      subject: "mx01.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 12, 2026",
  },
  {
    id: "SRV-15",
    host: "app1.acme-fin.com",
    domain: "acme-fin.com",
    port: 7547,
    ip: "106.51.153.42",
    riskLevel: "Medium",
    protocol: "tcp cwmp",
    bannerChip: "Search data",
    dataSource: "Search data",
    dnsType: "A",
    dnsValue: "106.51.153.42",
    technologies: ["TR-069 CWMP"],
    time: "Dec 11, 2026",
  },
  {
    id: "SRV-16",
    host: "checkout.paybridge-eu.io",
    domain: "paybridge-eu.io",
    port: 443,
    statusCode: 200,
    title: "PayBridge Merchant Checkout",
    ip: "104.18.43.12",
    riskLevel: "Low",
    protocol: "https cloudflare",
    bannerChip: "Next.js",
    dataSource: "Probed",
    dnsType: "CNAME",
    dnsValue: "paybridge-edge.cdn.cloudflare.net",
    screenshot: {
      title: "PayBridge",
      brand: "Merchant Checkout",
      theme: "dark",
      urlBar: "checkout.paybridge-eu.io",
      subtitle: "PCI-DSS 4.0 Payment Form",
    },
    technologies: ["Next.js", "React", "Cloudflare", "Stripe.js"],
    webServer: "Cloudflare",
    certificate: {
      daysLeft: 112,
      issuer: "CN=WE1, O=Google Trust Services",
      subject: "checkout.paybridge-eu.io",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 15, 2026",
  },
  {
    id: "SRV-17",
    host: "auth-v2.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 401,
    title: "OAuth2 Token Endpoint",
    ip: "34.231.19.82",
    riskLevel: "High",
    protocol: "https envoy",
    bannerChip: "Envoy Proxy",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "34.231.19.82",
    screenshot: {
      title: "401 Unauthorized",
      brand: "Auth v2 JSON",
      theme: "console",
      urlBar: "auth-v2.acme-fin.com/oauth/token",
      subtitle: "Rate-Limited Brute Force Target",
    },
    technologies: ["Envoy", "Go", "Keycloak"],
    webServer: "Envoy",
    certificate: {
      daysLeft: 48,
      issuer: "CN=Amazon RSA 2048 M02, O=Amazon",
      subject: "*.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 15, 2026",
  },
  {
    id: "SRV-18",
    host: "argocd.internal.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "Argo CD — GitOps Console",
    ip: "20.112.44.140",
    riskLevel: "High",
    protocol: "https nginx",
    bannerChip: "ArgoCD",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "20.112.44.140",
    screenshot: {
      title: "Argo CD",
      brand: "GitOps Sync",
      theme: "dark",
      urlBar: "argocd.internal.acme-fin.com",
      subtitle: "SSO Enforced · 18 Clusters",
    },
    technologies: ["ArgoCD", "Nginx", "React", "gRPC"],
    webServer: "Nginx 1.25",
    certificate: {
      daysLeft: 23,
      issuer: "CN=R10, O=Let's Encrypt",
      subject: "argocd.internal.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 14, 2026",
  },
  {
    id: "SRV-19",
    host: "legacy-billing.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 502,
    title: "502 Bad Gateway",
    ip: "198.51.100.39",
    riskLevel: "Medium",
    protocol: "https nginx",
    bannerChip: "Nginx 1.18",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "198.51.100.39",
    technologies: ["Nginx 1.18", "PHP-FPM"],
    webServer: "Nginx 1.18",
    certificate: {
      daysLeft: 4,
      issuer: "CN=R10, O=Let's Encrypt",
      subject: "legacy-billing.acme-fin.com",
      tlsVersion: "TLS 1.2",
      cipher: "TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256",
    },
    time: "Dec 13, 2026",
  },
  {
    id: "SRV-20",
    host: "docs.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "ACME Developer Docs",
    ip: "185.199.108.153",
    riskLevel: "Low",
    protocol: "https fastly",
    bannerChip: "Fastly CDN",
    dataSource: "Probed",
    dnsType: "CNAME",
    dnsValue: "acme-docs.github.io",
    screenshot: {
      title: "ACME Docs",
      brand: "REST & Webhook SDK",
      theme: "dark",
      urlBar: "docs.acme-fin.com",
      subtitle: "Public Developer Portal",
    },
    technologies: ["Docusaurus", "React", "Fastly"],
    webServer: "Varnish / Fastly",
    certificate: {
      daysLeft: 170,
      issuer: "CN=DigiCert Global G2, O=DigiCert",
      subject: "docs.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 12, 2026",
  },
  {
    id: "SRV-21",
    host: "ssh-bastion-01.acme-fin.com",
    domain: "acme-fin.com",
    port: 22,
    ip: "198.51.100.22",
    riskLevel: "Medium",
    protocol: "ssh openssh",
    bannerChip: "OpenSSH 8.9",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "198.51.100.22",
    technologies: ["OpenSSH 8.9", "Ubuntu Linux"],
    time: "Dec 14, 2026",
  },
  {
    id: "SRV-22",
    host: "status.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "ACME System Status",
    ip: "104.18.42.95",
    riskLevel: "Low",
    protocol: "https cloudflare",
    bannerChip: "Atlassian Status",
    dataSource: "Probed",
    dnsType: "CNAME",
    dnsValue: "statuspage.betterstack.com",
    screenshot: {
      title: "System Status",
      brand: "All Systems Operational",
      theme: "light",
      urlBar: "status.acme-fin.com",
      subtitle: "99.98% 90-Day Uptime",
    },
    technologies: ["Cloudflare", "Tailwind CSS"],
    webServer: "Cloudflare",
    certificate: {
      daysLeft: 91,
      issuer: "CN=WE1, O=Google Trust Services",
      subject: "status.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 11, 2026",
  },
  {
    id: "SRV-23",
    host: "partners-legacy.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "Partner EDI Exchange",
    ip: "198.51.100.91",
    riskLevel: "High",
    protocol: "https iis",
    bannerChip: "IIS 10.0",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "198.51.100.91",
    screenshot: {
      title: "Partner EDI",
      brand: "ASP.NET Login",
      theme: "light",
      urlBar: "partners-legacy.acme-fin.com",
      subtitle: "Legacy Portal · 1,420 Accounts",
    },
    technologies: ["Microsoft IIS 10", "ASP.NET", "jQuery 1.12"],
    webServer: "Microsoft-IIS/10.0",
    certificate: {
      daysLeft: 14,
      issuer: "CN=Sectigo RSA Domain, O=Sectigo",
      subject: "partners-legacy.acme-fin.com",
      tlsVersion: "TLS 1.2",
      cipher: "TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384",
    },
    time: "Dec 13, 2026",
  },
  {
    id: "SRV-24",
    host: "ipv6-edge.acme-fin.com",
    domain: "acme-fin.com",
    port: 443,
    statusCode: 200,
    title: "ACME Global Edge",
    ip: "2606:4700:4700::1111",
    riskLevel: "Low",
    protocol: "https cloudflare",
    bannerChip: "HTTP/3 QUIC",
    dataSource: "Probed",
    dnsType: "AAAA",
    dnsValue: "2606:4700:4700::1111",
    technologies: ["Cloudflare", "HTTP/3"],
    webServer: "Cloudflare",
    certificate: {
      daysLeft: 130,
      issuer: "CN=WE1, O=Google Trust Services",
      subject: "*.acme-fin.com",
      tlsVersion: "TLS 1.3",
      cipher: "TLS_AES_256_GCM_SHA384",
    },
    time: "Dec 12, 2026",
  },
  {
    id: "SRV-25",
    host: "rdp-jump-02.acme-sandbox-dev.net",
    domain: "acme-sandbox-dev.net",
    port: 3389,
    ip: "20.112.45.201",
    riskLevel: "High",
    protocol: "rdp ms-wbt-server",
    bannerChip: "Search data",
    dataSource: "Search data",
    dnsType: "A",
    dnsValue: "20.112.45.201",
    technologies: ["Windows Server 2019", "RDP"],
    time: "Dec 11, 2026",
    shadowIt: true,
  },
  {
    id: "SRV-26",
    host: "metrics-prom.paybridge-eu.io",
    domain: "paybridge-eu.io",
    port: 9090,
    statusCode: 200,
    title: "Prometheus Time Series",
    ip: "54.212.88.144",
    riskLevel: "High",
    protocol: "http prometheus",
    bannerChip: "Unauthenticated",
    dataSource: "Probed",
    dnsType: "A",
    dnsValue: "54.212.88.144",
    screenshot: {
      title: "Prometheus",
      brand: "/targets /metrics",
      theme: "console",
      urlBar: "metrics-prom.paybridge-eu.io:9090/graph",
      subtitle: "Internal Cluster Metrics Exposed",
    },
    technologies: ["Prometheus 2.48", "Go"],
    webServer: "Prometheus HTTP",
    time: "Dec 15, 2026",
    shadowIt: true,
  },
]

export interface AsmUrlRecord {
  id: string
  url: string
  statusCode: number
  title: string
  authRequired: boolean
  headerScore: "A" | "B" | "C" | "D" | "F"
  missingHeaders: string[]
  tech: string
  riskTag: string
}

export const ASM_URLS: AsmUrlRecord[] = [
  {
    id: "URL-01",
    url: "https://jenkins-legacy.acme-fin.com/script",
    statusCode: 200,
    title: "Script Console [Jenkins]",
    authRequired: false,
    headerScore: "F",
    missingHeaders: ["CSP", "HSTS", "X-Frame-Options"],
    tech: "Jetty / Jenkins",
    riskTag: "Exposed Admin Panel",
  },
  {
    id: "URL-02",
    url: "https://api-v1.acme-fin.com/swagger-ui.html",
    statusCode: 200,
    title: "OpenAPI v3 Internal Spec",
    authRequired: false,
    headerScore: "C",
    missingHeaders: ["CSP"],
    tech: "Kong / Swagger",
    riskTag: "Public API Docs",
  },
  {
    id: "URL-03",
    url: "https://paybridge-eu.io/.git/HEAD",
    statusCode: 200,
    title: "ref: refs/heads/production",
    authRequired: false,
    headerScore: "D",
    missingHeaders: ["CSP", "HSTS"],
    tech: "Nginx 1.18",
    riskTag: "Exposed .git Repo",
  },
  {
    id: "URL-04",
    url: "https://vpn.eu.acme-fin.com/global-protect/login.esp",
    statusCode: 200,
    title: "GlobalProtect Portal",
    authRequired: true,
    headerScore: "B",
    missingHeaders: ["Permissions-Policy"],
    tech: "PAN-OS 10.2",
    riskTag: "CVE-2024-3400 Target",
  },
  {
    id: "URL-05",
    url: "https://sso.acme-fin.com/oauth2/v1/authorize",
    statusCode: 302,
    title: "ACME Enterprise SSO",
    authRequired: true,
    headerScore: "A",
    missingHeaders: [],
    tech: "Okta / Cloudflare",
    riskTag: "Credential Stuffing Target",
  },
  {
    id: "URL-06",
    url: "https://dev-portal.paybridge-eu.io/.env",
    statusCode: 200,
    title: "Environment Config Text",
    authRequired: false,
    headerScore: "F",
    missingHeaders: ["CSP", "HSTS", "X-Content-Type-Options"],
    tech: "Apache 2.4",
    riskTag: "Leaked DB Secrets",
  },
]

export type FindingVerification = "Confirmed" | "Waiting for verification" | "Needing review" | "False positive"

export interface AsmFinding {
  id: string
  cveOrRule: string
  title: string
  severity: Severity
  category: "Vulnerability" | "Misconfiguration" | "Takeover Risk" | "Email Security" | "Certificate"
  verification: FindingVerification
  target: string
  cvss: number
  epss: number
  mitre: string
  asset: string
  vector: string
  status: FindingStatus
  discovered: string
  slaDaysLeft: number
  actorContext?: string
}

export const ASM_FINDINGS: AsmFinding[] = [
  {
    id: "FND-2041",
    cveOrRule: "CVE-2024-3400",
    title: "PAN-OS GlobalProtect Arbitrary File Creation & RCE",
    severity: "Critical",
    category: "Vulnerability",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 10.0,
    epss: 97.4,
    mitre: "T1190",
    asset: "vpn.eu.acme-fin.com",
    vector: "Perimeter VPN",
    status: "Detected",
    discovered: "Dec 15, 2026",
    slaDaysLeft: 1,
    actorContext: "Actively exploited by Lockbit affiliates",
  },
  {
    id: "FND-2038",
    cveOrRule: "ASM-CLOUD-014",
    title: "Publicly Listable AWS S3 Bucket Containing KYC Export Archives",
    severity: "Critical",
    category: "Misconfiguration",
    verification: "Confirmed",
    target: "aws-org-prod-9941",
    cvss: 9.4,
    epss: 88.0,
    mitre: "T1530",
    asset: "s3://acme-fin-kyc-exports-dev",
    vector: "Cloud Storage",
    status: "Under review",
    discovered: "Dec 15, 2026",
    slaDaysLeft: 1,
  },
  {
    id: "FND-2034",
    cveOrRule: "ASM-PORT-5432",
    title: "Unauthenticated PostgreSQL Database Exposed on Public IPv4",
    severity: "Critical",
    category: "Misconfiguration",
    verification: "Confirmed",
    target: "paybridge-eu.io",
    cvss: 9.1,
    epss: 74.2,
    mitre: "T1190",
    asset: "staging-db-02.paybridge-eu.io",
    vector: "Open Database",
    status: "Detected",
    discovered: "Dec 14, 2026",
    slaDaysLeft: 2,
    actorContext: "Targeted by ALPHV (BlackCat)",
  },
  {
    id: "FND-2029",
    cveOrRule: "CVE-2024-23897",
    title: "Jenkins CLI Arbitrary File Read & Unauthenticated Script Console",
    severity: "Critical",
    category: "Vulnerability",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 9.8,
    epss: 94.1,
    mitre: "T1059",
    asset: "jenkins-legacy.acme-fin.com",
    vector: "Shadow Admin",
    status: "Detected",
    discovered: "Dec 14, 2026",
    slaDaysLeft: 1,
  },
  {
    id: "FND-2021",
    cveOrRule: "ASM-SECRET-009",
    title: "Exposed .env & .git Repository Exposing Staging DB Credentials",
    severity: "High",
    category: "Misconfiguration",
    verification: "Confirmed",
    target: "paybridge-eu.io",
    cvss: 8.6,
    epss: 68.5,
    mitre: "T1552.001",
    asset: "dev-portal.paybridge-eu.io",
    vector: "Web Exposure",
    status: "Under review",
    discovered: "Dec 13, 2026",
    slaDaysLeft: 4,
  },
  {
    id: "FND-2016",
    cveOrRule: "ASM-PORT-6379",
    title: "Redis In-Memory Store Exposed Without ACL Authentication",
    severity: "High",
    category: "Misconfiguration",
    verification: "Confirmed",
    target: "198.51.100.0/22",
    cvss: 8.2,
    epss: 61.0,
    mitre: "T1021",
    asset: "redis-cache-03.acme-fin.com",
    vector: "Open Database",
    status: "Detected",
    discovered: "Dec 12, 2026",
    slaDaysLeft: 5,
  },
  {
    id: "FND-2013",
    cveOrRule: "ASM-TAKEOVER-02",
    title: "Dangling CNAME Pointing to Unclaimed Azure TrafficManager Profile",
    severity: "High",
    category: "Takeover Risk",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 7.5,
    epss: 52.1,
    mitre: "T1584.001",
    asset: "promo-eu.acme-fin.com",
    vector: "Subdomain Takeover",
    status: "Detected",
    discovered: "Dec 12, 2026",
    slaDaysLeft: 3,
  },
  {
    id: "FND-2011",
    cveOrRule: "ASM-TLS-004",
    title: "TLS Certificate Expiring in 9 Days & Weak TLS 1.1 Cipher Supported",
    severity: "Medium",
    category: "Certificate",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 5.9,
    epss: 12.3,
    mitre: "T1557",
    asset: "jenkins-legacy.acme-fin.com",
    vector: "TLS Hygiene",
    status: "Under review",
    discovered: "Dec 11, 2026",
    slaDaysLeft: 9,
  },
  {
    id: "FND-2009",
    cveOrRule: "ASM-MAIL-011",
    title: "DMARC Policy Set to p=none Allowing Spoofed Executive Emails",
    severity: "Medium",
    category: "Email Security",
    verification: "Confirmed",
    target: "paybridge-eu.io",
    cvss: 5.3,
    epss: 19.8,
    mitre: "T1566.002",
    asset: "paybridge-eu.io",
    vector: "Email Security",
    status: "Detected",
    discovered: "Dec 11, 2026",
    slaDaysLeft: 14,
  },
  {
    id: "FND-2007",
    cveOrRule: "ASM-TLS-008",
    title: "TLS Certificate Expiring in 4 Days on Billing Gateway",
    severity: "Medium",
    category: "Certificate",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 5.4,
    epss: 8.5,
    mitre: "T1557",
    asset: "legacy-billing.acme-fin.com",
    vector: "TLS Hygiene",
    status: "Detected",
    discovered: "Dec 10, 2026",
    slaDaysLeft: 4,
  },
  {
    id: "FND-2004",
    cveOrRule: "CVE-2023-44487",
    title: "HTTP/2 Rapid Reset DoS Vulnerability on Edge Gateway",
    severity: "Medium",
    category: "Vulnerability",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 6.5,
    epss: 42.7,
    mitre: "T1498",
    asset: "api-v1.acme-fin.com",
    vector: "API Gateway",
    status: "Solved",
    discovered: "Dec 06, 2026",
    slaDaysLeft: 0,
  },
  {
    id: "FND-2001",
    cveOrRule: "ASM-HDR-003",
    title: "Missing Content-Security-Policy & HSTS Headers on Partner Portal",
    severity: "Low",
    category: "Misconfiguration",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 3.7,
    epss: 4.1,
    mitre: "T1189",
    asset: "partners-legacy.acme-fin.com",
    vector: "Web Headers",
    status: "Detected",
    discovered: "Dec 09, 2026",
    slaDaysLeft: 21,
  },
  {
    id: "FND-1998",
    cveOrRule: "ASM-INFO-019",
    title: "OpenAPI v3 Swagger Specification Publicly Indexable",
    severity: "Info",
    category: "Misconfiguration",
    verification: "Confirmed",
    target: "acme-fin.com",
    cvss: 2.0,
    epss: 1.5,
    mitre: "T1592",
    asset: "api-v1.acme-fin.com",
    vector: "API Recon",
    status: "Detected",
    discovered: "Dec 08, 2026",
    slaDaysLeft: 30,
  },
  {
    id: "FND-1994",
    cveOrRule: "CVE-2024-21887",
    title: "Ivanti Connect Secure Command Injection Probe Candidate",
    severity: "High",
    category: "Vulnerability",
    verification: "Waiting for verification",
    target: "AS49102",
    cvss: 8.8,
    epss: 91.2,
    mitre: "T1190",
    asset: "edge-gw-02.acme-fin.com",
    vector: "Perimeter VPN",
    status: "Under review",
    discovered: "Dec 15, 2026",
    slaDaysLeft: 2,
  },
  {
    id: "FND-1991",
    cveOrRule: "ASM-TAKEOVER-07",
    title: "Potential GitHub Pages Subdomain Takeover on docs-beta",
    severity: "Medium",
    category: "Takeover Risk",
    verification: "Needing review",
    target: "acme-fin.com",
    cvss: 6.1,
    epss: 24.0,
    mitre: "T1584.001",
    asset: "docs-beta.acme-fin.com",
    vector: "Subdomain Takeover",
    status: "Under review",
    discovered: "Dec 14, 2026",
    slaDaysLeft: 7,
  },
  {
    id: "FND-1988",
    cveOrRule: "ASM-PORT-3389",
    title: "Honeypot Canary RDP Listener on Sandbox Network",
    severity: "Low",
    category: "Misconfiguration",
    verification: "False positive",
    target: "acme-sandbox-dev.net",
    cvss: 3.1,
    epss: 2.0,
    mitre: "T1021.001",
    asset: "rdp-jump-02.acme-sandbox-dev.net",
    vector: "Remote Access",
    status: "Solved",
    discovered: "Dec 11, 2026",
    slaDaysLeft: 0,
  },
]

export interface AsmExposureVector {
  id: string
  iconKey: "cve" | "ports" | "cloud" | "web" | "tls"
  categoryTag: string
  name: string
  totalFindings: number
  critical: number
  high: number
  medium: number
  affectedAssets: number
  remediationRate: number
  slaCompliance: string
  weeklyDelta: string
  topSignal: string
  summary: string
}

export const ASM_EXPOSURE_VECTORS: AsmExposureVector[] = [
  {
    id: "vec-cve",
    iconKey: "cve",
    categoryTag: "Perimeter Exploits",
    name: "Unpatched Perimeter CVEs",
    totalFindings: 43,
    critical: 6,
    high: 14,
    medium: 23,
    affectedAssets: 31,
    remediationRate: 76,
    slaCompliance: "48h SLA · 78% met",
    weeklyDelta: "+4 new (7d)",
    topSignal: "CVE-2024-3400 · vpn.eu.acme-fin.com",
    summary: "Edge VPNs, CI/CD portals, and gateway appliances running vulnerable builds.",
  },
  {
    id: "vec-ports",
    iconKey: "ports",
    categoryTag: "Network Surface",
    name: "Exposed Ports & Databases",
    totalFindings: 23,
    critical: 4,
    high: 9,
    medium: 10,
    affectedAssets: 19,
    remediationRate: 64,
    slaCompliance: "24h SLA · 64% met",
    weeklyDelta: "+2 opened (7d)",
    topSignal: "5432/tcp PostgreSQL · staging-db-02",
    summary: "PostgreSQL (5432), Redis (6379), SSH (22), and RDP (3389) reachable from 0.0.0.0/0.",
  },
  {
    id: "vec-cloud",
    iconKey: "cloud",
    categoryTag: "Cloud & Object Stores",
    name: "Cloud Storage & IAM Misconfigs",
    totalFindings: 18,
    critical: 3,
    high: 6,
    medium: 9,
    affectedAssets: 15,
    remediationRate: 71,
    slaCompliance: "72h SLA · 82% met",
    weeklyDelta: "-1 resolved (7d)",
    topSignal: "s3://acme-fin-kyc-exports-dev",
    summary: "Publicly listable S3 buckets, permissive CORS policies, and orphaned container registries.",
  },
  {
    id: "vec-web",
    iconKey: "web",
    categoryTag: "HTTP & API Layer",
    name: "Web & API Security Headers",
    totalFindings: 44,
    critical: 1,
    high: 7,
    medium: 36,
    affectedAssets: 112,
    remediationRate: 83,
    slaCompliance: "14d SLA · 88% met",
    weeklyDelta: "-6 fixed (7d)",
    topSignal: "Exposed .env/.git · dev-portal.paybridge-eu.io",
    summary: "Missing CSP/HSTS, public Swagger schemas, and exposed .git/.env endpoints.",
  },
  {
    id: "vec-tls",
    iconKey: "tls",
    categoryTag: "PKI & DNS Records",
    name: "TLS & DNS Certificate Hygiene",
    totalFindings: 19,
    critical: 0,
    high: 2,
    medium: 17,
    affectedAssets: 28,
    remediationRate: 89,
    slaCompliance: "30d SLA · 94% met",
    weeklyDelta: "-3 renewed (7d)",
    topSignal: "TLS 1.1 & 9d expiry · jenkins-legacy",
    summary: "Certificates expiring within 30 days, deprecated TLS 1.1, and dangling CNAMEs.",
  },
]

export interface AsmChangeEvent {
  id: string
  timestamp: string
  changeType: "Added" | "Exposure Opened" | "Cert Alert" | "Modified" | "Decommissioned"
  asset: string
  detail: string
  severity: Severity
  target: string
}

export const ASM_CHANGES: AsmChangeEvent[] = [
  {
    id: "CHG-774",
    timestamp: "15 Dec 2026 · 15:42",
    changeType: "Exposure Opened",
    asset: "vpn.eu.acme-fin.com",
    detail: "Matched newly indexed CVE-2024-3400 signature on GlobalProtect /global-protect endpoint",
    severity: "Critical",
    target: "acme-fin.com",
  },
  {
    id: "CHG-771",
    timestamp: "15 Dec 2026 · 12:18",
    changeType: "Added",
    asset: "redis-cache-03.acme-fin.com",
    detail: "New A record 198.51.101.88 discovered with port 6379/tcp open to public internet",
    severity: "High",
    target: "198.51.100.0/22",
  },
  {
    id: "CHG-768",
    timestamp: "14 Dec 2026 · 21:04",
    changeType: "Cert Alert",
    asset: "jenkins-legacy.acme-fin.com",
    detail: "Let's Encrypt TLS certificate expires in 9 days (24 Dec 2026)",
    severity: "Medium",
    target: "acme-fin.com",
  },
  {
    id: "CHG-763",
    timestamp: "14 Dec 2026 · 16:50",
    changeType: "Added",
    asset: "staging-db-02.paybridge-eu.io",
    detail: "Shadow IT EC2 instance spun up in AWS eu-west-1 exposing PostgreSQL 5432",
    severity: "Critical",
    target: "paybridge-eu.io",
  },
  {
    id: "CHG-759",
    timestamp: "13 Dec 2026 · 10:11",
    changeType: "Decommissioned",
    asset: "promo-2024.acme-fin.com",
    detail: "HTTP 404 / NXDOMAIN verified across 3 consecutive discovery cycles",
    severity: "Info",
    target: "acme-fin.com",
  },
  {
    id: "CHG-756",
    timestamp: "13 Dec 2026 · 08:45",
    changeType: "Added",
    asset: "acme-fin.com",
    detail: "Root domain baseline indexed with MX, TXT, NS, and A records",
    severity: "Info",
    target: "acme-fin.com",
  },
  {
    id: "CHG-754",
    timestamp: "12 Dec 2026 · 23:19",
    changeType: "Added",
    asset: "www.acme-fin.com",
    detail: "Public host discovered behind Cloudflare edge proxy",
    severity: "Low",
    target: "acme-fin.com",
  },
  {
    id: "CHG-751",
    timestamp: "12 Dec 2026 · 20:07",
    changeType: "Added",
    asset: "ciso.acme-fin.com",
    detail: "New subdomain resolving to 106.51.153.42 discovered via certificate logs",
    severity: "Low",
    target: "acme-fin.com",
  },
  {
    id: "CHG-748",
    timestamp: "12 Dec 2026 · 18:32",
    changeType: "Cert Alert",
    asset: "106.51.154.132",
    detail: "New certificate issued by Let's Encrypt (CN=acme-fin.com) detected on port 443",
    severity: "Medium",
    target: "acme-fin.com",
  },
  {
    id: "CHG-745",
    timestamp: "12 Dec 2026 · 16:14",
    changeType: "Cert Alert",
    asset: "16.4.138.59",
    detail: "New certificate issued by Let's Encrypt (CN=api.acme-fin.com) detected on port 443",
    severity: "Medium",
    target: "acme-fin.com",
  },
  {
    id: "CHG-742",
    timestamp: "12 Dec 2026 · 14:58",
    changeType: "Cert Alert",
    asset: "106.51.153.42",
    detail: "New certificate rotation detected on ingress gateway listener",
    severity: "Medium",
    target: "acme-fin.com",
  },
  {
    id: "CHG-739",
    timestamp: "12 Dec 2026 · 12:40",
    changeType: "Added",
    asset: "https://www.acme-fin.com",
    detail: "Web application fingerprinted running Nginx with HSTS enabled",
    severity: "Low",
    target: "acme-fin.com",
  },
  {
    id: "CHG-736",
    timestamp: "12 Dec 2026 · 11:22",
    changeType: "Added",
    asset: "https://api-v1.acme-fin.com",
    detail: "Public Swagger UI documentation discovered on Kong Gateway",
    severity: "High",
    target: "acme-fin.com",
  },
  {
    id: "CHG-733",
    timestamp: "12 Dec 2026 · 09:50",
    changeType: "Added",
    asset: "https://grc.acme-fin.com",
    detail: "GRC compliance portal discovered responding with HTTP 200",
    severity: "Medium",
    target: "acme-fin.com",
  },
  {
    id: "CHG-730",
    timestamp: "11 Dec 2026 · 22:15",
    changeType: "Modified",
    asset: "34.231.19.77",
    detail: "New port 8443/tcp opened on AWS us-east-1 API ingress node",
    severity: "High",
    target: "acme-fin.com",
  },
  {
    id: "CHG-727",
    timestamp: "11 Dec 2026 · 19:43",
    changeType: "Exposure Opened",
    asset: "https://dev-portal.paybridge-eu.io",
    detail: "Accessible /.env and /.git/config artifacts detected during crawl",
    severity: "Critical",
    target: "paybridge-eu.io",
  },
  {
    id: "CHG-724",
    timestamp: "11 Dec 2026 · 17:08",
    changeType: "Modified",
    asset: "paybridge-eu.io",
    detail: "DNS TXT record updated with new SPF include directive",
    severity: "Low",
    target: "paybridge-eu.io",
  },
  {
    id: "CHG-721",
    timestamp: "11 Dec 2026 · 14:27",
    changeType: "Added",
    asset: "https://app1.acme-fin.com",
    detail: "Web application endpoint probed with OpenResty and React stack",
    severity: "Low",
    target: "acme-fin.com",
  },
  {
    id: "CHG-718",
    timestamp: "11 Dec 2026 · 11:12",
    changeType: "Modified",
    asset: "20.112.44.108",
    detail: "Port 8080/tcp service banner changed to Jetty 10.0.18",
    severity: "High",
    target: "acme-fin.com",
  },
  {
    id: "CHG-715",
    timestamp: "11 Dec 2026 · 08:36",
    changeType: "Added",
    asset: "https://mta.acme-fin.com",
    detail: "Mail transfer admin console discovered behind TLS 1.2 endpoint",
    severity: "Medium",
    target: "acme-fin.com",
  },
  {
    id: "CHG-712",
    timestamp: "10 Dec 2026 · 21:05",
    changeType: "Modified",
    asset: "mx01.acme-fin.com",
    detail: "DMARC enforcement policy transitioned from p=none to p=quarantine",
    severity: "Info",
    target: "acme-fin.com",
  },
  {
    id: "CHG-709",
    timestamp: "10 Dec 2026 · 16:48",
    changeType: "Added",
    asset: "https://auth.acme-fin.com",
    detail: "Okta SSO login portal detected with valid TLS certificate",
    severity: "Low",
    target: "acme-fin.com",
  },
  {
    id: "CHG-706",
    timestamp: "10 Dec 2026 · 12:19",
    changeType: "Added",
    asset: "54.212.88.41",
    detail: "AWS eu-west-1 host discovered exposing SSH (22/tcp) and PostgreSQL (5432/tcp)",
    severity: "Critical",
    target: "paybridge-eu.io",
  },
  {
    id: "CHG-703",
    timestamp: "10 Dec 2026 · 09:04",
    changeType: "Decommissioned",
    asset: "legacy-vpn.paybridge-eu.io",
    detail: "Previously exposed OpenVPN gateway no longer responds on port 1194/udp",
    severity: "Info",
    target: "paybridge-eu.io",
  },
]

export interface AsmReportItem {
  id: string
  name: string
  framework: "Executive ASM" | "ISO 27001" | "NIST CSF 2.0" | "PCI-DSS 4.0" | "SOC 2 Type II"
  generatedAt: string
  format: "PDF" | "CSV" | "JSON"
  size: string
  scope: string
}

export const ASM_REPORTS: AsmReportItem[] = [
  {
    id: "RPT-01",
    name: "Q4 2026 External Attack Surface Executive Posture",
    framework: "Executive ASM",
    generatedAt: "15 Dec 2026",
    format: "PDF",
    size: "4.8 MB",
    scope: "All 6 Targets (4,812 assets)",
  },
  {
    id: "RPT-02",
    name: "PCI-DSS 4.0 External Perimeter & TLS Compliance Audit",
    framework: "PCI-DSS 4.0",
    generatedAt: "14 Dec 2026",
    format: "PDF",
    size: "3.2 MB",
    scope: "Payments API & Cardholder DMZ",
  },
  {
    id: "RPT-03",
    name: "Full Asset Inventory & Open Ports Snapshot",
    framework: "ISO 27001",
    generatedAt: "15 Dec 2026",
    format: "CSV",
    size: "12.4 MB",
    scope: "4,812 Discovered Assets",
  },
  {
    id: "RPT-04",
    name: "Active Critical & High Exposures Export (CVE + EPSS)",
    framework: "NIST CSF 2.0",
    generatedAt: "15 Dec 2026",
    format: "JSON",
    size: "1.9 MB",
    scope: "147 Active Findings",
  },
  {
    id: "RPT-05",
    name: "M&A Subsidiary Shadow IT Risk Assessment (PayBridge)",
    framework: "SOC 2 Type II",
    generatedAt: "11 Dec 2026",
    format: "PDF",
    size: "2.7 MB",
    scope: "paybridge-eu.io (519 assets)",
  },
]

export interface AsmEngine {
  id: string
  name: string
  icon: "eye" | "search" | "shield-check" | "refresh-cw" | "fingerprint" | "key-round"
  mode: "Passive" | "Active"
  stepsCount: number
  toolsCount: number
  readyCount: number
  description: string
  tags: string[]
}

export const ASM_ENGINES: AsmEngine[] = [
  {
    id: "ENG-PASSIVE",
    name: "Passive recon",
    icon: "eye",
    mode: "Passive",
    stepsCount: 12,
    toolsCount: 14,
    readyCount: 12,
    description:
      "Learns what can be found without sending anything to your hosts: organization networks, subdomains, archived addresses, DNS and mail records and indexed ports.",
    tags: ["Discovery 7", "DNS 4", "Network 1"],
  },
  {
    id: "ENG-STANDARD",
    name: "Standard scan",
    icon: "search",
    mode: "Active",
    stepsCount: 18,
    toolsCount: 21,
    readyCount: 13,
    description:
      "Finds names and hosts, probes ports, services and web applications of authorized targets, and checks them for known problems.",
    tags: ["Discovery 1", "DNS 6", "Network 4", "Web 5", "Checks 2"],
  },
  {
    id: "ENG-FULL",
    name: "Full scan",
    icon: "shield-check",
    mode: "Active",
    stepsCount: 28,
    toolsCount: 31,
    readyCount: 19,
    description:
      "Everything in the passive and standard engines, plus a subdomain dictionary, name variations, certificate sweeps of your ranges and IIS checks.",
    tags: ["Discovery 9", "DNS 6", "Network 5", "Web 6", "Checks 2"],
  },
  {
    id: "ENG-CONTINUOUS",
    name: "Continuous monitoring",
    icon: "refresh-cw",
    mode: "Active",
    stepsCount: 12,
    toolsCount: 14,
    readyCount: 12,
    description:
      "For repeating often: looks for new names and resolves them all, then probes and checks only what is new or changed since the last monitoring run. The first run looks at everything.",
    tags: ["Discovery 2", "DNS 3", "Network 3", "Web 2", "Checks 2"],
  },
  {
    id: "ENG-BRAND",
    name: "Brand exposure",
    icon: "fingerprint",
    mode: "Passive",
    stepsCount: 1,
    toolsCount: 1,
    readyCount: 0,
    description:
      "Finds registered names that resemble your domains, by asking public DNS. Nothing is sent to your hosts or to the names found.",
    tags: ["Exposure 1"],
  },
  {
    id: "ENG-LEAK",
    name: "Leak exposure",
    icon: "key-round",
    mode: "Passive",
    stepsCount: 4,
    toolsCount: 5,
    readyCount: 1,
    description:
      "What others can read about you: secrets in your public code, mentions of your domains in the code of others, public API collections and breach lists. No secret is tried.",
    tags: ["Exposure 4"],
  },
]

export interface AsmScanRun {
  id: string
  target: string
  profile: "Full Continuous" | "CVE Sweep" | "Shadow Cloud" | "TLS Audit"
  startedAt: string
  duration: string
  progress: number
  assetsFound: number
  newFindings: number
  status: "Running" | "Completed" | "Scheduled"
}

export const ASM_SCANS: AsmScanRun[] = [
  {
    id: "SCN-8842",
    target: "acme-fin.com",
    profile: "Full Continuous",
    startedAt: "15 Dec 16:18",
    duration: "12m 04s",
    progress: 78,
    assetsFound: 1642,
    newFindings: 3,
    status: "Running",
  },
  {
    id: "SCN-8841",
    target: "aws-org-prod-9941",
    profile: "Shadow Cloud",
    startedAt: "15 Dec 16:05",
    duration: "18m 30s",
    progress: 45,
    assetsFound: 948,
    newFindings: 2,
    status: "Running",
  },
  {
    id: "SCN-8837",
    target: "paybridge-eu.io",
    profile: "CVE Sweep",
    startedAt: "15 Dec 14:00",
    duration: "09m 42s",
    progress: 100,
    assetsFound: 519,
    newFindings: 1,
    status: "Completed",
  },
  {
    id: "SCN-8834",
    target: "198.51.100.0/22",
    profile: "Full Continuous",
    startedAt: "15 Dec 12:00",
    duration: "14m 19s",
    progress: 100,
    assetsFound: 814,
    newFindings: 2,
    status: "Completed",
  },
  {
    id: "SCN-8845",
    target: "AS49102",
    profile: "TLS Audit",
    startedAt: "15 Dec 18:00",
    duration: "—",
    progress: 0,
    assetsFound: 0,
    newFindings: 0,
    status: "Scheduled",
  },
]

export interface AsmJobRecord {
  jobId: string
  target: string
  step: string
  tool: string
  run: string
  status: "Completed" | "Running" | "Queued" | "Failed" | "Retrying"
  started: string
  duration: string
}

export const ASM_JOBS: AsmJobRecord[] = [
  { jobId: "job-94a18c", target: "acme-fin.com", step: "Subdomain Enum", tool: "subfinder", run: "RUN-1042", status: "Completed", started: "2026-12-24 10:12:04", duration: "1m 18s" },
  { jobId: "job-94a18b", target: "acme-fin.com", step: "DNS Resolution", tool: "dnsx", run: "RUN-1042", status: "Completed", started: "2026-12-24 10:13:24", duration: "42s" },
  { jobId: "job-94a18a", target: "198.51.100.0/24", step: "Port Scan", tool: "naabu", run: "RUN-1042", status: "Running", started: "2026-12-24 10:14:08", duration: "2m 05s" },
  { jobId: "job-94a17f", target: "api-v1.acme-fin.com", step: "HTTP Probe", tool: "httpx", run: "RUN-1041", status: "Completed", started: "2026-12-24 09:58:12", duration: "36s" },
  { jobId: "job-94a17e", target: "api-v1.acme-fin.com", step: "Web Crawl", tool: "katana", run: "RUN-1041", status: "Running", started: "2026-12-24 09:59:02", duration: "3m 41s" },
  { jobId: "job-94a16e", target: "paybridge-eu.io", step: "Vuln Scan", tool: "nuclei", run: "RUN-1040", status: "Completed", started: "2026-12-24 09:40:19", duration: "6m 14s" },
  { jobId: "job-94a15d", target: "paybridge-eu.io", step: "TLS Analysis", tool: "tlsx", run: "RUN-1040", status: "Completed", started: "2026-12-24 09:46:35", duration: "28s" },
  { jobId: "job-94a14b", target: "dev-portal.paybridge-eu.io", step: "Secret Scan", tool: "trufflehog", run: "RUN-1039", status: "Retrying", started: "2026-12-24 09:22:11", duration: "1m 52s" },
  { jobId: "job-94a13c", target: "s3://acme-fin-*", step: "Cloud Audit", tool: "cloudlist", run: "RUN-1039", status: "Failed", started: "2026-12-24 09:15:47", duration: "54s" },
  { jobId: "job-94a12a", target: "auth.acme-fin.com", step: "URL Archive", tool: "gau", run: "RUN-1038", status: "Completed", started: "2026-12-24 08:50:03", duration: "1m 09s" },
  { jobId: "job-94a119", target: "cdn.paybridge-eu.io", step: "Tech Fingerprint", tool: "httpx", run: "RUN-1043", status: "Queued", started: "—", duration: "—" },
  { jobId: "job-94a108", target: "203.0.113.0/24", step: "ASN Discovery", tool: "asnmap", run: "RUN-1043", status: "Queued", started: "—", duration: "—" },
]

export type WorkflowStepStatus =
  | "Succeeded"
  | "Partly succeeded"
  | "Skipped"
  | "Failed"
  | "Running"

export interface JobWorkflowStep {
  id: string
  order: string
  title: string
  tools: string
  status: WorkflowStepStatus
  jobCount: number
}

export interface JobWorkflowStepLog {
  id: string
  stepId: string
  stepTitle: string
  target: string
  targetCountLabel: string
  tool: string
  status: WorkflowStepStatus
  statusNote?: string
  started: string
  duration: string
}

export interface JobWorkflowRun {
  runId: string
  title: string
  status: WorkflowStepStatus
  startedAt: string
  startedBy: string
  rootTarget: string
  steps: JobWorkflowStep[]
  logs: JobWorkflowStepLog[]
}

const WORKFLOW_STEP_DEFS: Array<{
  id: string
  order: string
  title: string
  tools: string
  status: WorkflowStepStatus
  jobCount: number
  logs: Array<{
    tool: string
    targetVariant: "root" | "subs" | "www" | "ips" | "urls" | "https"
    targetCountLabel: string
    status: WorkflowStepStatus
    statusNote?: string
    started: string
    duration: string
  }>
}> = [
  {
    id: "subdomain-discovery",
    order: "01",
    title: "Subdomain discovery",
    tools: "chaos, subfinder",
    status: "Succeeded",
    jobCount: 2,
    logs: [
      { tool: "chaos", targetVariant: "root", targetCountLabel: "1 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:12 AM", duration: "4s" },
      { tool: "subfinder", targetVariant: "root", targetCountLabel: "1 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:12 AM", duration: "33s" },
    ],
  },
  {
    id: "certificate-log-names",
    order: "02",
    title: "Certificate log names",
    tools: "asm-ct-read",
    status: "Skipped",
    jobCount: 1,
    logs: [
      { tool: "asm-ct-read", targetVariant: "root", targetCountLabel: "1 target(s)", status: "Skipped", statusNote: "No worker can run this step", started: "Dec 24, 2026 10:13 AM", duration: "1m 10s" },
    ],
  },
  {
    id: "subdomain-dictionary",
    order: "03",
    title: "Subdomain dictionary",
    tools: "puredns",
    status: "Failed",
    jobCount: 1,
    logs: [
      { tool: "puredns", targetVariant: "root", targetCountLabel: "1 target(s)", status: "Failed", statusNote: "The program exited with code 1.", started: "Dec 24, 2026 10:14 AM", duration: "2s" },
    ],
  },
  {
    id: "name-variations",
    order: "04",
    title: "Name variations",
    tools: "alterx, dnsx",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "alterx, dnsx", targetVariant: "subs", targetCountLabel: "32 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:14 AM", duration: "10m 58s" },
    ],
  },
  {
    id: "archived-web-addresses",
    order: "05",
    title: "Archived web addresses",
    tools: "urlfinder",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "urlfinder", targetVariant: "root", targetCountLabel: "1 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:25 AM", duration: "28s" },
    ],
  },
  {
    id: "public-web-scans",
    order: "06",
    title: "Public web scans",
    tools: "asm-urlscan",
    status: "Skipped",
    jobCount: 1,
    logs: [
      { tool: "asm-urlscan", targetVariant: "root", targetCountLabel: "Takes: root domains · Ended without targets", status: "Skipped", statusNote: "Needs a third-party key that is not set: urlscan.io API key.", started: "—", duration: "—" },
    ],
  },
  {
    id: "dns-resolution",
    order: "07",
    title: "DNS resolution",
    tools: "dnsx",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "dnsx", targetVariant: "subs", targetCountLabel: "32 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:26 AM", duration: "5s" },
    ],
  },
  {
    id: "takeover-checks",
    order: "08",
    title: "Takeover checks",
    tools: "nuclei",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "nuclei", targetVariant: "www", targetCountLabel: "1 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:26 AM", duration: "4s" },
    ],
  },
  {
    id: "zone-transfer-check",
    order: "09",
    title: "Zone transfer check",
    tools: "dnsx",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "dnsx", targetVariant: "root", targetCountLabel: "1 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:26 AM", duration: "4s" },
    ],
  },
  {
    id: "email-security",
    order: "10",
    title: "Email security",
    tools: "checkdmarc",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "checkdmarc", targetVariant: "root", targetCountLabel: "1 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:26 AM", duration: "18s" },
    ],
  },
  {
    id: "cdn-cloud-detection",
    order: "11",
    title: "CDN and cloud detection",
    tools: "cdncheck",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "cdncheck", targetVariant: "ips", targetCountLabel: "4 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:27 AM", duration: "2s" },
    ],
  },
  {
    id: "reverse-dns",
    order: "12",
    title: "Reverse DNS",
    tools: "dnsx",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "dnsx", targetVariant: "ips", targetCountLabel: "4 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:27 AM", duration: "4s" },
    ],
  },
  {
    id: "port-discovery",
    order: "13",
    title: "Port discovery",
    tools: "naabu, nmap",
    status: "Skipped",
    jobCount: 2,
    logs: [
      { tool: "naabu", targetVariant: "root", targetCountLabel: "Takes: addresses, ranges and hosts · Ended without targets", status: "Skipped", statusNote: "Nothing among the selected targets for this stage", started: "—", duration: "—" },
      { tool: "nmap", targetVariant: "root", targetCountLabel: "Takes: addresses, ranges and hosts · Ended without targets", status: "Skipped", statusNote: "Nothing among the selected targets for this stage", started: "—", duration: "—" },
    ],
  },
  {
    id: "service-identification",
    order: "14",
    title: "Service identification",
    tools: "fingerprintx",
    status: "Skipped",
    jobCount: 1,
    logs: [
      { tool: "fingerprintx", targetVariant: "root", targetCountLabel: "Takes: open ports found · Ended without targets", status: "Skipped", statusNote: "Nothing among the selected targets for this stage", started: "—", duration: "—" },
    ],
  },
  {
    id: "passive-port-data",
    order: "15",
    title: "Passive port data",
    tools: "asm-smap, uncover",
    status: "Partly succeeded",
    jobCount: 2,
    logs: [
      { tool: "asm-smap", targetVariant: "ips", targetCountLabel: "4 target(s)", status: "Skipped", statusNote: "No worker can run this step", started: "Dec 24, 2026 10:27 AM", duration: "1m 10s" },
      { tool: "uncover", targetVariant: "ips", targetCountLabel: "4 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:28 AM", duration: "7s" },
    ],
  },
  {
    id: "web-discovery",
    order: "16",
    title: "Web discovery",
    tools: "httpx",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "httpx", targetVariant: "subs", targetCountLabel: "32 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:28 AM", duration: "15s" },
    ],
  },
  {
    id: "tls-certificates",
    order: "17",
    title: "TLS certificates",
    tools: "tlsx",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "tlsx", targetVariant: "subs", targetCountLabel: "32 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:29 AM", duration: "1m 07s" },
    ],
  },
  {
    id: "screenshots",
    order: "18",
    title: "Screenshots",
    tools: "httpx",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "httpx", targetVariant: "urls", targetCountLabel: "9 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:30 AM", duration: "57s" },
    ],
  },
  {
    id: "web-crawl",
    order: "19",
    title: "Web crawl",
    tools: "katana",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "katana", targetVariant: "urls", targetCountLabel: "9 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:31 AM", duration: "1m 12s" },
    ],
  },
  {
    id: "iis-short-names",
    order: "20",
    title: "IIS short names",
    tools: "asm-shortscan",
    status: "Skipped",
    jobCount: 1,
    logs: [
      { tool: "asm-shortscan", targetVariant: "root", targetCountLabel: "Takes: iis web applications · Ended without targets", status: "Skipped", statusNote: "Nothing among the selected targets for this stage", started: "—", duration: "—" },
    ],
  },
  {
    id: "scripts-and-secrets",
    order: "21",
    title: "Scripts and secrets",
    tools: "asm-js",
    status: "Skipped",
    jobCount: 1,
    logs: [
      { tool: "asm-js", targetVariant: "urls", targetCountLabel: "9 target(s)", status: "Skipped", statusNote: "No worker can run this step", started: "Dec 24, 2026 10:32 AM", duration: "1m 10s" },
    ],
  },
  {
    id: "documents-and-files",
    order: "22",
    title: "Documents and files",
    tools: "asm-docs",
    status: "Skipped",
    jobCount: 1,
    logs: [
      { tool: "asm-docs", targetVariant: "https", targetCountLabel: "6 target(s)", status: "Skipped", statusNote: "No worker can run this step", started: "Dec 24, 2026 10:33 AM", duration: "1m 10s" },
    ],
  },
  {
    id: "exposure-checks",
    order: "23",
    title: "Exposure checks",
    tools: "nuclei",
    status: "Succeeded",
    jobCount: 1,
    logs: [
      { tool: "nuclei", targetVariant: "urls", targetCountLabel: "9 target(s)", status: "Succeeded", started: "Dec 24, 2026 10:34 AM", duration: "2m 18s" },
    ],
  },
  {
    id: "network-service-checks",
    order: "24",
    title: "Network service checks",
    tools: "nuclei",
    status: "Skipped",
    jobCount: 1,
    logs: [
      { tool: "nuclei", targetVariant: "ips", targetCountLabel: "4 target(s)", status: "Skipped", statusNote: "Nothing among the selected targets for this stage", started: "—", duration: "—" },
    ],
  },
]

function extractRootDomain(target: string): string {
  const cleaned = target.replace(/^https?:\/\//, "").replace(/^s3:\/\//, "").replace(/\*$/, "")
  if (/^\d+\.\d+\.\d+\.\d+/.test(cleaned)) return cleaned
  const parts = cleaned.split(".").filter(Boolean)
  if (parts.length >= 2) return `${parts[parts.length - 2]}.${parts[parts.length - 1]}`
  return cleaned || "acme-fin.com"
}

export function buildJobWorkflowRun(job: AsmJobRecord): JobWorkflowRun {
  const root = extractRootDomain(job.target)
  const isIp = /^\d+\.\d+\.\d+\.\d+/.test(root)
  const domain = isIp ? "acme-fin.com" : root

  const targetByVariant = (variant: "root" | "subs" | "www" | "ips" | "urls" | "https") => {
    switch (variant) {
      case "root":
        return root
      case "subs":
        return `app.${domain}, app1.${domain}, app2.${domain} +29`
      case "www":
        return `www.${domain}`
      case "ips":
        return "198.51.100.42, 198.51.100.132, 18.4.138.59 +1"
      case "urls":
        return `http://app2.${domain}, https://app1.${domain}, https://cis...`
      case "https":
        return `https://www.${domain}, https://${domain}, https://test.w...`
    }
  }

  const steps: JobWorkflowStep[] = WORKFLOW_STEP_DEFS.map((def) => ({
    id: def.id,
    order: def.order,
    title: def.title,
    tools: def.tools,
    status: def.status,
    jobCount: def.jobCount,
  }))

  const logs: JobWorkflowStepLog[] = WORKFLOW_STEP_DEFS.flatMap((def) =>
    def.logs.map((l, idx) => ({
      id: `${job.run}-${def.id}-${idx}`,
      stepId: def.id,
      stepTitle: def.title,
      target: targetByVariant(l.targetVariant),
      targetCountLabel: l.targetCountLabel,
      tool: l.tool,
      status: l.status,
      statusNote: l.statusNote,
      started: l.started,
      duration: l.duration,
    }))
  )

  return {
    runId: job.run,
    title: `Full scan: ${root} 2026-12-24`,
    status: "Partly succeeded",
    startedAt: "Dec 24, 2026 10:12 AM",
    startedBy: "Admin User",
    rootTarget: root,
    steps,
    logs,
  }
}

export interface AsmIntegration {
  id: string
  name: string
  category: "SIEM / SOAR" | "Ticketing" | "Alerting" | "Cloud" | "AppSec"
  endpoint: string
  lastSync: string
  eventsSent: string
  connected: boolean
}

export const ASM_INTEGRATIONS: AsmIntegration[] = [
  { id: "INT-1", name: "Splunk Enterprise Security", category: "SIEM / SOAR", endpoint: "hec.splunk.acme-fin.com", lastSync: "2m ago", eventsSent: "14,820 / 24h", connected: true },
  { id: "INT-2", name: "Jira Security Operations", category: "Ticketing", endpoint: "acme.atlassian.net (SEC)", lastSync: "9m ago", eventsSent: "38 tickets", connected: true },
  { id: "INT-3", name: "Microsoft Sentinel", category: "SIEM / SOAR", endpoint: "sentinel-ws-prod", lastSync: "5m ago", eventsSent: "9,140 / 24h", connected: true },
  { id: "INT-4", name: "Slack (#soc-asm-alerts)", category: "Alerting", endpoint: "hooks.slack.com/T02...", lastSync: "12m ago", eventsSent: "19 alerts", connected: true },
  { id: "INT-5", name: "AWS Security Hub", category: "Cloud", endpoint: "arn:aws:securityhub:us-east-1", lastSync: "18m ago", eventsSent: "61 findings", connected: true },
  { id: "INT-6", name: "DefectDojo", category: "AppSec", endpoint: "dojo.internal.acme-fin.com", lastSync: "1h ago", eventsSent: "147 findings", connected: true },
  { id: "INT-7", name: "PagerDuty", category: "Alerting", endpoint: "Critical Perimeter Escalation", lastSync: "Never", eventsSent: "0", connected: false },
]

export const ASM_PLAN = {
  tier: "Enterprise Threat & ASM Suite",
  contractId: "GIB-ENT-2026-4419",
  renewalDate: "31 Dec 2027",
  assetsUsed: 4812,
  assetsLimit: 10000,
  targetsUsed: 6,
  targetsLimit: 50,
  apiCallsUsed: 184200,
  apiCallsLimit: 1000000,
  retentionDays: 365,
  modules: [
    { name: "Continuous External Discovery & Shadow IT", active: true },
    { name: "Threat Intelligence & Actor Correlation", active: true },
    { name: "Stealer Log & Darkweb Monitoring", active: true },
    { name: "Automated Phishing Takedowns (24/7 CERT)", active: true },
    { name: "REST / GraphQL Export API + SIEM Connectors", active: true },
  ],
}

export const ASM_ASK_PRESETS = [
  {
    prompt: "Which exposed assets are actively targeted by tracked threat actors?",
    answer:
      "2 critical perimeter assets intersect directly with active threat actor exploitation: (1) vpn.eu.acme-fin.com running PAN-OS 10.2 is vulnerable to CVE-2024-3400 (CVSS 10.0), actively leveraged by Lockbit affiliates; (2) staging-db-02.paybridge-eu.io exposes PostgreSQL 5432 to 0.0.0.0/0, matching ALPHV (BlackCat) data-extortion targeting.",
    referencedAssets: ["vpn.eu.acme-fin.com", "staging-db-02.paybridge-eu.io", "sso.acme-fin.com"],
  },
  {
    prompt: "Summarize shadow IT assets discovered in the last 7 days.",
    answer:
      "4 unmanaged Shadow IT assets were discovered across AWS and M&A subsidiaries: staging-db-02.paybridge-eu.io (PostgreSQL 5432), s3://acme-fin-kyc-exports-dev (public ListACL), jenkins-legacy.acme-fin.com (unauthenticated /script console + TLS expiring in 9d), and redis-cache-03.acme-fin.com (port 6379 open).",
    referencedAssets: ["s3://acme-fin-kyc-exports-dev", "jenkins-legacy.acme-fin.com", "redis-cache-03.acme-fin.com"],
  },
  {
    prompt: "Why did our Security Score drop by 3 points this month?",
    answer:
      "Your Security Score shifted from 77 to 74 (Grade B-) primarily due to a -7 pt drop in Cloud & Storage Exposure (public S3 KYC bucket) and a -5 pt drop in Network & Open Ports (exposed PostgreSQL 5432 and Redis 6379), partially offset by +4 pts in TLS Certificate Hygiene.",
    referencedAssets: ["s3://acme-fin-kyc-exports-dev", "redis-cache-03.acme-fin.com"],
  },
]

/* Targets Proposals & Ownership Inventory (Page 2) */
export interface TargetProposal {
  id: string
  value: string
  foundFrom: string
  type: "IP address" | "Root domain" | "CIDR block" | "ASN"
  confidence: number
  why: string
  aiAdvice: "Verified Match" | "Likely Corporate" | "Needs Review" | "Not reviewed"
}

export const TARGET_PROPOSALS: TargetProposal[] = [
  {
    id: "PROP-01",
    value: "106.51.154.132",
    foundFrom: "Found from acme-fin.com",
    type: "IP address",
    confidence: 85,
    why: "An attested domain points to it",
    aiAdvice: "Likely Corporate",
  },
  {
    id: "PROP-02",
    value: "106.51.153.42",
    foundFrom: "Found from ciso.acme-fin.com",
    type: "IP address",
    confidence: 78,
    why: "An attested domain points to it",
    aiAdvice: "Verified Match",
  },
  {
    id: "PROP-03",
    value: "195.229.105.44",
    foundFrom: "Found from paybridge-eu.io",
    type: "IP address",
    confidence: 60,
    why: "Shared TLS SAN certificate match",
    aiAdvice: "Not reviewed",
  },
  {
    id: "PROP-04",
    value: "acme-fin-eu.net",
    foundFrom: "Found from WHOIS registrant",
    type: "Root domain",
    confidence: 72,
    why: "Registrar org & NS record overlap",
    aiAdvice: "Needs Review",
  },
]

export interface TargetInventoryRow {
  id: string
  value: string
  type: "Root domain" | "IP address" | "CIDR block" | "ASN" | "Cloud Org" | "M&A Subsidiary"
  status: "In scope" | "Proposed" | "Out of scope"
  ownership: string
  ownershipTime?: string
  addedBy: string
  addedDetail: string
  aiAdvice: "Verified Match" | "Likely Corporate" | "Needs Review" | "Not reviewed"
}

export const TARGET_INVENTORY_ROWS: TargetInventoryRow[] = [
  {
    id: "TI-01",
    value: "acme-fin.com",
    type: "Root domain",
    status: "In scope",
    ownership: "Attested by Admin User",
    ownershipTime: "Dec 11, 2026 03:21 AM",
    addedBy: "Admin User",
    addedDetail: "Added by hand · Dec 11, 2026 03:21 AM",
    aiAdvice: "Verified Match",
  },
  {
    id: "TI-02",
    value: "paybridge-eu.io",
    type: "M&A Subsidiary",
    status: "In scope",
    ownership: "Attested by CISO Office",
    ownershipTime: "Dec 12, 2026 09:15 AM",
    addedBy: "CISO Office",
    addedDetail: "Added by hand · Dec 12, 2026 09:15 AM",
    aiAdvice: "Verified Match",
  },
  {
    id: "TI-03",
    value: "198.51.100.0/22",
    type: "CIDR block",
    status: "In scope",
    ownership: "Attested by NetOps EMEA",
    ownershipTime: "Dec 10, 2026 11:40 AM",
    addedBy: "Admin User",
    addedDetail: "Added by hand · Dec 10, 2026 11:40 AM",
    aiAdvice: "Verified Match",
  },
  {
    id: "TI-04",
    value: "AS49102",
    type: "ASN",
    status: "In scope",
    ownership: "Attested by Admin User",
    ownershipTime: "Dec 10, 2026 11:42 AM",
    addedBy: "Admin User",
    addedDetail: "Added by hand · Dec 10, 2026 11:42 AM",
    aiAdvice: "Likely Corporate",
  },
  {
    id: "TI-05",
    value: "106.51.154.132",
    type: "IP address",
    status: "Proposed",
    ownership: "Not attested",
    addedBy: "Discovery Engine",
    addedDetail: "Discovered · Dec 15, 2026 04:14 AM",
    aiAdvice: "Not reviewed",
  },
  {
    id: "TI-06",
    value: "106.51.153.42",
    type: "IP address",
    status: "Proposed",
    ownership: "Not attested",
    addedBy: "Discovery Engine",
    addedDetail: "Discovered · Dec 15, 2026 03:02 AM",
    aiAdvice: "Not reviewed",
  },
  {
    id: "TI-07",
    value: "195.229.105.44",
    type: "IP address",
    status: "Proposed",
    ownership: "Not attested",
    addedBy: "Discovery Engine",
    addedDetail: "Discovered · Dec 15, 2026 03:02 AM",
    aiAdvice: "Not reviewed",
  },
  {
    id: "TI-08",
    value: "acme-sandbox-dev.net",
    type: "Root domain",
    status: "Out of scope",
    ownership: "Excluded by SecOps",
    ownershipTime: "Dec 09, 2026 06:10 PM",
    addedBy: "Admin User",
    addedDetail: "Added by hand · Dec 09, 2026 06:10 PM",
    aiAdvice: "Needs Review",
  },
]

/* Extended URLs Discovery Dataset (Page 3) */
export type UrlSourceType = "Crawled" | "Wayback Machine" | "Indexed" | "In scripts"

export interface DiscoveredUrlRow {
  id: string
  webAddress: string
  foundIn: UrlSourceType
  statusCode: number
  parameters: string
  firstSeen: string
  lastSeen: string
  riskFlag?: string
}

export const DISCOVERED_URLS: DiscoveredUrlRow[] = [
  {
    id: "U-00",
    webAddress:
      "https://sso.acme-fin.com/oauth2/v2.1/authorize/callback/federation/enterprise/tenant/eu-west-1/production/session?client_id=acme-global-secops-dashboard-portal-prod-0192837465&redirect_uri=https%3A%2F%2Fciso.acme-fin.com%2Fportal-editor%2Fsnapshots%2Frestore%3Fview%3Ddetailed%26compare%3Dprevious&scope=openid+profile+email+offline_access+asm.read+findings.write&state=eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9&response_type=code&prompt=consent",
    foundIn: "Crawled",
    statusCode: 302,
    parameters: "client_id, redirect_uri, scope, state, response_type, prompt",
    firstSeen: "Dec 15, 2026 04:22 AM",
    lastSeen: "Dec 15, 2026 04:22 AM",
  },
  { id: "U-01", webAddress: "https://ciso.acme-fin.com/_app/immutable/nodes/129.js", foundIn: "Crawled", statusCode: 200, parameters: "—", firstSeen: "Dec 11, 2026 04:21 AM", lastSeen: "Dec 15, 2026 04:21 AM" },
  { id: "U-02", webAddress: "https://ciso.acme-fin.com/_app/immutable/assets/122.css", foundIn: "Crawled", statusCode: 200, parameters: "—", firstSeen: "Dec 11, 2026 04:21 AM", lastSeen: "Dec 15, 2026 04:21 AM" },
  { id: "U-03", webAddress: "https://grc.acme-fin.com/delete-user/callback", foundIn: "Crawled", statusCode: 200, parameters: "user_id, redirect", firstSeen: "Dec 11, 2026 04:21 AM", lastSeen: "Dec 15, 2026 04:21 AM", riskFlag: "Sensitive Action" },
  { id: "U-04", webAddress: "https://ciso.acme-fin.com/dist/style.css", foundIn: "Crawled", statusCode: 404, parameters: "—", firstSeen: "Dec 11, 2026 04:21 AM", lastSeen: "Dec 14, 2026 04:21 AM" },
  { id: "U-05", webAddress: "https://ciso.acme-fin.com/portal-editor/snapshots", foundIn: "Crawled", statusCode: 200, parameters: "snapshot_id", firstSeen: "Dec 11, 2026 04:21 AM", lastSeen: "Dec 15, 2026 04:21 AM" },
  { id: "U-06", webAddress: "https://jenkins-legacy.acme-fin.com/script", foundIn: "Crawled", statusCode: 200, parameters: "script", firstSeen: "Dec 12, 2026 08:10 AM", lastSeen: "Dec 15, 2026 03:50 PM", riskFlag: "Unauth Admin" },
  { id: "U-07", webAddress: "https://api-v1.acme-fin.com/swagger-ui.html", foundIn: "Crawled", statusCode: 200, parameters: "url, configUrl", firstSeen: "Dec 10, 2026 01:12 PM", lastSeen: "Dec 15, 2026 04:05 PM", riskFlag: "OpenAPI Spec" },
  { id: "U-08", webAddress: "https://paybridge-eu.io/.git/HEAD", foundIn: "Crawled", statusCode: 200, parameters: "—", firstSeen: "Dec 13, 2026 09:44 AM", lastSeen: "Dec 15, 2026 02:18 PM", riskFlag: "Exposed .git" },
  { id: "U-09", webAddress: "https://dev-portal.paybridge-eu.io/.env", foundIn: "Crawled", statusCode: 200, parameters: "—", firstSeen: "Dec 13, 2026 09:45 AM", lastSeen: "Dec 15, 2026 02:18 PM", riskFlag: "Leaked Secrets" },
  { id: "U-10", webAddress: "https://sso.acme-fin.com/oauth2/v1/authorize", foundIn: "Crawled", statusCode: 302, parameters: "client_id, redirect_uri, state", firstSeen: "Dec 09, 2026 11:00 AM", lastSeen: "Dec 15, 2026 04:20 PM" },
  { id: "U-11", webAddress: "https://ciso.acme-fin.com/portal-editor/documents", foundIn: "Crawled", statusCode: 200, parameters: "page, limit", firstSeen: "Dec 11, 2026 04:21 AM", lastSeen: "Dec 15, 2026 04:21 AM" },
  { id: "U-12", webAddress: "https://ciso.acme-fin.com/documents/new", foundIn: "Crawled", statusCode: 405, parameters: "—", firstSeen: "Dec 11, 2026 04:21 AM", lastSeen: "Dec 15, 2026 04:21 AM" },
  { id: "U-13", webAddress: "https://vpn.eu.acme-fin.com/global-protect/login.esp", foundIn: "Indexed", statusCode: 200, parameters: "prot, clientVer", firstSeen: "Dec 02, 2026 06:30 AM", lastSeen: "Dec 15, 2026 04:18 PM", riskFlag: "CVE-2024-3400" },
  { id: "U-14", webAddress: "https://partners-legacy.acme-fin.com/edi/upload.aspx", foundIn: "Indexed", statusCode: 200, parameters: "partnerId, batch", firstSeen: "Nov 28, 2026 10:15 AM", lastSeen: "Dec 15, 2026 01:02 PM" },
  { id: "U-15", webAddress: "https://docs.acme-fin.com/api/v2/webhooks", foundIn: "Indexed", statusCode: 200, parameters: "lang", firstSeen: "Dec 01, 2026 03:40 PM", lastSeen: "Dec 14, 2026 11:10 PM" },
  { id: "U-16", webAddress: "https://auth-v2.acme-fin.com/oauth/token", foundIn: "In scripts", statusCode: 401, parameters: "grant_type, scope", firstSeen: "Dec 07, 2026 07:20 AM", lastSeen: "Dec 15, 2026 03:55 PM" },
  { id: "U-17", webAddress: "https://api-v1.acme-fin.com/graphql", foundIn: "In scripts", statusCode: 200, parameters: "query, variables", firstSeen: "Dec 05, 2026 02:14 PM", lastSeen: "Dec 15, 2026 04:10 PM" },
  { id: "U-18", webAddress: "https://checkout.paybridge-eu.io/api/v1/stripe-intent", foundIn: "In scripts", statusCode: 200, parameters: "currency, merchantId", firstSeen: "Dec 08, 2026 09:05 AM", lastSeen: "Dec 15, 2026 03:30 PM" },
  { id: "U-19", webAddress: "https://legacy-billing.acme-fin.com/admin/export.php", foundIn: "Wayback Machine", statusCode: 502, parameters: "month, format", firstSeen: "Aug 19, 2024 05:11 PM", lastSeen: "Dec 13, 2026 12:00 PM", riskFlag: "Legacy Export" },
  { id: "U-20", webAddress: "https://promo-2024.acme-fin.com/reset-password", foundIn: "Wayback Machine", statusCode: 404, parameters: "token, email", firstSeen: "Mar 04, 2024 02:18 PM", lastSeen: "Dec 13, 2026 10:11 AM" },
  { id: "U-21", webAddress: "https://staging-old.paybridge-eu.io/phpinfo.php", foundIn: "Wayback Machine", statusCode: 403, parameters: "—", firstSeen: "Jul 22, 2025 08:45 AM", lastSeen: "Dec 11, 2026 06:40 PM" },
  { id: "U-22", webAddress: "https://argocd.internal.acme-fin.com/api/v1/applications", foundIn: "In scripts", statusCode: 401, parameters: "projects, selector", firstSeen: "Dec 06, 2026 04:00 PM", lastSeen: "Dec 14, 2026 09:20 PM" },
  { id: "U-23", webAddress: "https://grafana-ops.acme-fin.com/api/datasources", foundIn: "Crawled", statusCode: 401, parameters: "orgId", firstSeen: "Dec 10, 2026 07:12 PM", lastSeen: "Dec 15, 2026 01:45 PM" },
  { id: "U-24", webAddress: "https://metrics-prom.paybridge-eu.io/api/v1/targets", foundIn: "Crawled", statusCode: 200, parameters: "state", firstSeen: "Dec 14, 2026 05:30 PM", lastSeen: "Dec 15, 2026 04:19 PM", riskFlag: "Exposed Metrics" },
]

/* Full 4-Layer Attack Surface Topology Graph (Page 4) */
export interface TopologyLayerNode {
  id: string
  layer: "DOMAIN" | "SUBDOMAIN" | "WEB APPLICATION" | "IP ADDRESS" | "NAME SERVER" | "MAIL SERVER"
  label: string
  meta: string
  domain: string
  x: number
  y: number
  badges: string[]
  statusCode?: number
  risk?: "Critical" | "High" | "Medium" | "Clean"
}

export const TOPOLOGY_GRAPH_NODES: TopologyLayerNode[] = [
  // Layer 1: Root Domains (5 target domains)
  { id: "dom-acme", layer: "DOMAIN", label: "acme-fin.com", meta: "Records: 8 · MX · TXT · NS · A", domain: "acme-fin.com", x: 40, y: 360, badges: ["MX", "TXT", "NS", "A"], risk: "Clean" },
  { id: "dom-pay", layer: "DOMAIN", label: "paybridge-eu.io", meta: "Records: 6 · M&A Subsidiary", domain: "paybridge-eu.io", x: 40, y: 940, badges: ["A", "TXT", "NS"], risk: "High" },
  { id: "dom-vault", layer: "DOMAIN", label: "cloudvault.acmetech.io", meta: "Records: 5 · Object Storage & Backup", domain: "cloudvault.acmetech.io", x: 40, y: 1220, badges: ["A", "CNAME", "NS"], risk: "Critical" },
  { id: "dom-iam", layer: "DOMAIN", label: "identity-hub.acme.net", meta: "Records: 4 · SSO & Federation", domain: "identity-hub.acme.net", x: 40, y: 1500, badges: ["A", "TXT", "MX"], risk: "Medium" },
  { id: "dom-data", layer: "DOMAIN", label: "analytics-edge.net", meta: "Records: 6 · Telemetry & BI", domain: "analytics-edge.net", x: 40, y: 1780, badges: ["A", "CNAME", "TXT"], risk: "High" },

  // Layer 2: Subdomains & Hosts (acme-fin.com)
  { id: "sub-dev", layer: "SUBDOMAIN", label: "dev.acme-fin.com", meta: "No DNS records resolved", domain: "acme-fin.com", x: 340, y: 60, badges: ["DNS"], risk: "Clean" },
  { id: "sub-erp", layer: "SUBDOMAIN", label: "erp.acme-fin.com", meta: "Records: 2 · SAP Gateway", domain: "acme-fin.com", x: 340, y: 168, badges: ["A"], risk: "Clean" },
  { id: "sub-grc", layer: "SUBDOMAIN", label: "grc.acme-fin.com", meta: "Records: 2 · Compliance", domain: "acme-fin.com", x: 340, y: 276, badges: ["A"], risk: "Medium" },
  { id: "sub-ciso", layer: "SUBDOMAIN", label: "ciso.acme-fin.com", meta: "Records: 2 · Executive Portal", domain: "acme-fin.com", x: 340, y: 384, badges: ["A"], risk: "Clean" },
  { id: "sub-vpn", layer: "SUBDOMAIN", label: "vpn.eu.acme-fin.com", meta: "PAN-OS Gateway · 198.51.100.14", domain: "acme-fin.com", x: 340, y: 492, badges: ["A"], risk: "Critical" },
  { id: "sub-app1", layer: "SUBDOMAIN", label: "app1.acme-fin.com", meta: "Records: 3 · OpenResty", domain: "acme-fin.com", x: 340, y: 600, badges: ["A"], risk: "Clean" },
  { id: "sub-api", layer: "SUBDOMAIN", label: "api-v1.acme-fin.com", meta: "Kong Gateway · 34.231.19.77", domain: "acme-fin.com", x: 340, y: 708, badges: ["A"], risk: "High" },
  { id: "sub-jen", layer: "SUBDOMAIN", label: "jenkins-legacy.acme-fin.com", meta: "Shadow IT · 20.112.44.108", domain: "acme-fin.com", x: 340, y: 816, badges: ["A", "Shadow"], risk: "Critical" },
  { id: "sub-docs", layer: "SUBDOMAIN", label: "docs.acme-fin.com", meta: "Docusaurus · Fastly Edge", domain: "acme-fin.com", x: 340, y: 924, badges: ["CNAME"], risk: "Clean" },
  { id: "sub-cdn", layer: "SUBDOMAIN", label: "static.acme-fin.com", meta: "Cloudflare Bot Management", domain: "acme-fin.com", x: 340, y: 1032, badges: ["CNAME"], risk: "Clean" },
  { id: "sub-git", layer: "SUBDOMAIN", label: "gitlab.acme-fin.com", meta: "Self-hosted SCM · Outdated", domain: "acme-fin.com", x: 340, y: 1140, badges: ["A"], risk: "High" },
  { id: "ns-31", layer: "NAME SERVER", label: "ns31.domaincontrol.com", meta: "Authoritative DNS", domain: "acme-fin.com", x: 940, y: 870, badges: ["NS"], risk: "Clean" },
  { id: "ns-32", layer: "NAME SERVER", label: "ns32.domaincontrol.com", meta: "Secondary DNS", domain: "acme-fin.com", x: 940, y: 920, badges: ["NS"], risk: "Clean" },
  { id: "mx-01", layer: "MAIL SERVER", label: "mx01.acme-fin.com", meta: "Ports: 25, 465, 587", domain: "acme-fin.com", x: 940, y: 996, badges: ["MX", "587"], risk: "Clean" },

  // Layer 2: Subdomains & Hosts (paybridge-eu.io)
  { id: "sub-devpay", layer: "SUBDOMAIN", label: "dev-portal.paybridge-eu.io", meta: "Exposed .env / .git", domain: "paybridge-eu.io", x: 340, y: 924, badges: ["A", "Shadow"], risk: "High" },
  { id: "sub-dbpay", layer: "SUBDOMAIN", label: "staging-db-02.paybridge-eu.io", meta: "PostgreSQL 5432 Open", domain: "paybridge-eu.io", x: 340, y: 1032, badges: ["A", "Shadow"], risk: "Critical" },
  { id: "sub-payapi", layer: "SUBDOMAIN", label: "checkout.paybridge-eu.io", meta: "Stripe Payments API", domain: "paybridge-eu.io", x: 340, y: 1100, badges: ["A"], risk: "Medium" },
  { id: "sub-payadm", layer: "SUBDOMAIN", label: "admin.paybridge-eu.io", meta: "Basic Auth Exposed", domain: "paybridge-eu.io", x: 340, y: 1160, badges: ["A"], risk: "High" },
  { id: "mx-pay", layer: "MAIL SERVER", label: "mail.paybridge-eu.io", meta: "SMTP Relay · Ports 25, 587", domain: "paybridge-eu.io", x: 340, y: 1210, badges: ["MX"], risk: "Clean" },

  // Layer 2: Subdomains & Hosts (cloudvault.acmetech.io)
  { id: "sub-s3pub", layer: "SUBDOMAIN", label: "buckets.cloudvault.acmetech.io", meta: "Public ListACL Enabled", domain: "cloudvault.acmetech.io", x: 340, y: 1260, badges: ["CNAME", "S3"], risk: "Critical" },
  { id: "sub-bak", layer: "SUBDOMAIN", label: "backup-01.cloudvault.acmetech.io", meta: "Archive Node · SSH 22", domain: "cloudvault.acmetech.io", x: 340, y: 1320, badges: ["A"], risk: "High" },
  { id: "sub-minio", layer: "SUBDOMAIN", label: "minio.cloudvault.acmetech.io", meta: "Console Port 9001", domain: "cloudvault.acmetech.io", x: 340, y: 1380, badges: ["A"], risk: "Medium" },
  { id: "sub-redisv", layer: "SUBDOMAIN", label: "cache.cloudvault.acmetech.io", meta: "Redis 6379 Unauth", domain: "cloudvault.acmetech.io", x: 340, y: 1440, badges: ["A"], risk: "Critical" },

  // Layer 2: Subdomains & Hosts (identity-hub.acme.net)
  { id: "sub-sso", layer: "SUBDOMAIN", label: "sso.identity-hub.acme.net", meta: "Okta / SAML 2.0", domain: "identity-hub.acme.net", x: 340, y: 1500, badges: ["A"], risk: "Clean" },
  { id: "sub-kc", layer: "SUBDOMAIN", label: "keycloak.identity-hub.acme.net", meta: "Admin Realm Exposed", domain: "identity-hub.acme.net", x: 340, y: 1560, badges: ["A"], risk: "High" },
  { id: "sub-ldap", layer: "SUBDOMAIN", label: "ldap-gw.identity-hub.acme.net", meta: "LDAPS Proxy", domain: "identity-hub.acme.net", x: 340, y: 1620, badges: ["A"], risk: "Medium" },
  { id: "ns-iam", layer: "NAME SERVER", label: "ns1.identity-hub.acme.net", meta: "Internal Split DNS", domain: "identity-hub.acme.net", x: 340, y: 1680, badges: ["NS"], risk: "Clean" },

  // Layer 2: Subdomains & Hosts (analytics-edge.net)
  { id: "sub-graf", layer: "SUBDOMAIN", label: "grafana.analytics-edge.net", meta: "Metrics Dashboard", domain: "analytics-edge.net", x: 340, y: 1740, badges: ["A"], risk: "Medium" },
  { id: "sub-prom", layer: "SUBDOMAIN", label: "prom.analytics-edge.net", meta: "Prometheus 9090 Open", domain: "analytics-edge.net", x: 340, y: 1800, badges: ["A"], risk: "High" },
  { id: "sub-es", layer: "SUBDOMAIN", label: "elastic.analytics-edge.net", meta: "Elasticsearch 9200 Exposed", domain: "analytics-edge.net", x: 340, y: 1860, badges: ["A", "Shadow"], risk: "Critical" },
  { id: "sub-mongo", layer: "SUBDOMAIN", label: "events-db.analytics-edge.net", meta: "MongoDB 27017 Open", domain: "analytics-edge.net", x: 340, y: 1920, badges: ["A"], risk: "Critical" },
  { id: "sub-bi", layer: "SUBDOMAIN", label: "bi.analytics-edge.net", meta: "Executive BI Portal", domain: "analytics-edge.net", x: 340, y: 1980, badges: ["A"], risk: "Clean" },

  // Layer 3: Web Applications
  { id: "web-grc", layer: "WEB APPLICATION", label: "https://grc.acme-fin.com", meta: "200 · GRC Portal", domain: "acme-fin.com", x: 640, y: 240, badges: ["200"], statusCode: 200, risk: "Medium" },
  { id: "web-ciso", layer: "WEB APPLICATION", label: "https://ciso.acme-fin.com", meta: "200 · CISO Portal", domain: "acme-fin.com", x: 640, y: 356, badges: ["200"], statusCode: 200, risk: "Clean" },
  { id: "web-vpn", layer: "WEB APPLICATION", label: "https://vpn.eu.acme-fin.com", meta: "200 · CVE-2024-3400", domain: "acme-fin.com", x: 640, y: 472, badges: ["200", "CVE-2024-3400"], statusCode: 200, risk: "Critical" },
  { id: "web-app1", layer: "WEB APPLICATION", label: "https://app1.acme-fin.com", meta: "200 · Expiring SSL 56d", domain: "acme-fin.com", x: 640, y: 588, badges: ["200", "SSL 56d"], statusCode: 200, risk: "Clean" },
  { id: "web-api", layer: "WEB APPLICATION", label: "https://api-v1.acme-fin.com", meta: "200 · Swagger UI", domain: "acme-fin.com", x: 640, y: 704, badges: ["200", "Expiring 18d"], statusCode: 200, risk: "High" },
  { id: "web-jen", layer: "WEB APPLICATION", label: "https://jenkins-legacy.acme-fin.com", meta: "200 · Script Console", domain: "acme-fin.com", x: 640, y: 820, badges: ["200", "SSL 9d"], statusCode: 200, risk: "Critical" },
  { id: "web-git", layer: "WEB APPLICATION", label: "https://gitlab.acme-fin.com", meta: "200 · GitLab 15.x", domain: "acme-fin.com", x: 640, y: 880, badges: ["200"], statusCode: 200, risk: "High" },
  { id: "web-docs", layer: "WEB APPLICATION", label: "https://docs.acme-fin.com", meta: "200 · Public Docs", domain: "acme-fin.com", x: 640, y: 910, badges: ["200"], statusCode: 200, risk: "Clean" },
  { id: "web-pay", layer: "WEB APPLICATION", label: "https://dev-portal.paybridge-eu.io", meta: "200 · Leaked .env", domain: "paybridge-eu.io", x: 640, y: 936, badges: ["200", "Exposed .env"], statusCode: 200, risk: "High" },
  { id: "web-payapi", layer: "WEB APPLICATION", label: "https://checkout.paybridge-eu.io", meta: "200 · Payment Edge", domain: "paybridge-eu.io", x: 640, y: 990, badges: ["200"], statusCode: 200, risk: "Medium" },
  { id: "web-payadm", layer: "WEB APPLICATION", label: "https://admin.paybridge-eu.io", meta: "401 · Admin Panel", domain: "paybridge-eu.io", x: 640, y: 1050, badges: ["401"], statusCode: 401, risk: "High" },
  { id: "web-s3pub", layer: "WEB APPLICATION", label: "https://buckets.cloudvault.acmetech.io", meta: "200 · XML Listing", domain: "cloudvault.acmetech.io", x: 640, y: 1200, badges: ["200"], statusCode: 200, risk: "Critical" },
  { id: "web-minio", layer: "WEB APPLICATION", label: "https://minio.cloudvault.acmetech.io", meta: "200 · MinIO Console", domain: "cloudvault.acmetech.io", x: 640, y: 1260, badges: ["200"], statusCode: 200, risk: "Medium" },
  { id: "web-sso", layer: "WEB APPLICATION", label: "https://sso.identity-hub.acme.net", meta: "200 · Okta Portal", domain: "identity-hub.acme.net", x: 640, y: 1400, badges: ["200"], statusCode: 200, risk: "Clean" },
  { id: "web-kc", layer: "WEB APPLICATION", label: "https://keycloak.identity-hub.acme.net", meta: "200 · Keycloak 21", domain: "identity-hub.acme.net", x: 640, y: 1460, badges: ["200"], statusCode: 200, risk: "High" },
  { id: "web-graf", layer: "WEB APPLICATION", label: "https://grafana.analytics-edge.net", meta: "200 · Grafana 10.2", domain: "analytics-edge.net", x: 640, y: 1620, badges: ["200"], statusCode: 200, risk: "Medium" },
  { id: "web-bi", layer: "WEB APPLICATION", label: "https://bi.analytics-edge.net", meta: "200 · BI Suite", domain: "analytics-edge.net", x: 640, y: 1680, badges: ["200"], statusCode: 200, risk: "Clean" },

  // Layer 4: Infrastructure / IP Addresses (15 public/cloud IPs with multi-port services)
  { id: "ip-106", layer: "IP ADDRESS", label: "106.51.153.42", meta: "Ports: 80, 443, 1194, 7547", domain: "acme-fin.com", x: 940, y: 240, badges: ["80", "443", "1194", "7547"], risk: "Clean" },
  { id: "ip-198", layer: "IP ADDRESS", label: "198.51.100.14", meta: "Ports: 443, 4443 · PAN-OS", domain: "acme-fin.com", x: 940, y: 366, badges: ["443", "4443"], risk: "Critical" },
  { id: "ip-34", layer: "IP ADDRESS", label: "34.231.19.77", meta: "Ports: 443, 8443 · AWS us-east-1", domain: "acme-fin.com", x: 940, y: 492, badges: ["443", "8443"], risk: "High" },
  { id: "ip-20", layer: "IP ADDRESS", label: "20.112.44.108", meta: "Ports: 80, 443, 8080 · Azure", domain: "acme-fin.com", x: 940, y: 618, badges: ["80", "443", "8080"], risk: "Critical" },
  { id: "ip-104", layer: "IP ADDRESS", label: "104.21.48.92", meta: "Ports: 80, 443 · Cloudflare", domain: "acme-fin.com", x: 940, y: 680, badges: ["80", "443"], risk: "Clean" },
  { id: "ip-172", layer: "IP ADDRESS", label: "172.67.152.14", meta: "Ports: 22, 80, 443 · GitLab", domain: "acme-fin.com", x: 940, y: 720, badges: ["22", "80", "443"], risk: "High" },
  { id: "ip-54", layer: "IP ADDRESS", label: "54.212.88.41", meta: "Ports: 22, 5432 · AWS eu-west-1", domain: "paybridge-eu.io", x: 940, y: 744, badges: ["22", "5432"], risk: "Critical" },
  { id: "ip-18", layer: "IP ADDRESS", label: "18.194.202.77", meta: "Ports: 80, 443, 8443 · EU Edge", domain: "paybridge-eu.io", x: 940, y: 800, badges: ["80", "443", "8443"], risk: "Medium" },
  { id: "ip-52", layer: "IP ADDRESS", label: "52.95.110.23", meta: "Ports: 80, 443 · AWS S3", domain: "cloudvault.acmetech.io", x: 940, y: 900, badges: ["80", "443"], risk: "Critical" },
  { id: "ip-35", layer: "IP ADDRESS", label: "35.198.44.16", meta: "Ports: 22, 6379, 9001 · GCP", domain: "cloudvault.acmetech.io", x: 940, y: 960, badges: ["22", "6379", "9001"], risk: "Critical" },
  { id: "ip-13", layer: "IP ADDRESS", label: "13.107.246.40", meta: "Ports: 443, 636 · Azure AD", domain: "identity-hub.acme.net", x: 940, y: 1020, badges: ["443", "636"], risk: "Medium" },
  { id: "ip-40", layer: "IP ADDRESS", label: "40.114.72.18", meta: "Ports: 443, 8080, 8443 · SSO", domain: "identity-hub.acme.net", x: 940, y: 1080, badges: ["443", "8080", "8443"], risk: "High" },
  { id: "ip-65", layer: "IP ADDRESS", label: "65.108.92.114", meta: "Ports: 3000, 9090 · Metrics", domain: "analytics-edge.net", x: 940, y: 1140, badges: ["3000", "9090"], risk: "High" },
  { id: "ip-142", layer: "IP ADDRESS", label: "142.250.183.78", meta: "Ports: 9200, 27017 · Data Lake", domain: "analytics-edge.net", x: 940, y: 1200, badges: ["9200", "27017"], risk: "Critical" },
  { id: "ip-157", layer: "IP ADDRESS", label: "157.240.22.35", meta: "Ports: 80, 443 · BI Cloud", domain: "analytics-edge.net", x: 940, y: 1260, badges: ["80", "443"], risk: "Clean" },
]

export const TOPOLOGY_GRAPH_EDGES: Array<[string, string]> = [
  // acme-fin.com
  ["dom-acme", "sub-dev"],
  ["dom-acme", "sub-erp"],
  ["dom-acme", "sub-grc"],
  ["dom-acme", "sub-ciso"],
  ["dom-acme", "sub-vpn"],
  ["dom-acme", "sub-app1"],
  ["dom-acme", "sub-api"],
  ["dom-acme", "sub-jen"],
  ["dom-acme", "sub-docs"],
  ["dom-acme", "sub-cdn"],
  ["dom-acme", "sub-git"],
  ["dom-acme", "ns-31"],
  ["dom-acme", "ns-32"],
  ["dom-acme", "mx-01"],
  ["sub-grc", "web-grc"],
  ["sub-ciso", "web-ciso"],
  ["sub-vpn", "web-vpn"],
  ["sub-app1", "web-app1"],
  ["sub-api", "web-api"],
  ["sub-jen", "web-jen"],
  ["sub-git", "web-git"],
  ["sub-docs", "web-docs"],
  ["web-grc", "ip-106"],
  ["web-ciso", "ip-106"],
  ["web-app1", "ip-106"],
  ["sub-erp", "ip-106"],
  ["web-vpn", "ip-198"],
  ["web-api", "ip-34"],
  ["web-jen", "ip-20"],
  ["web-docs", "ip-104"],
  ["sub-cdn", "ip-104"],
  ["web-git", "ip-172"],

  // paybridge-eu.io
  ["dom-pay", "sub-devpay"],
  ["dom-pay", "sub-dbpay"],
  ["dom-pay", "sub-payapi"],
  ["dom-pay", "sub-payadm"],
  ["dom-pay", "mx-pay"],
  ["sub-devpay", "web-pay"],
  ["sub-payapi", "web-payapi"],
  ["sub-payadm", "web-payadm"],
  ["web-pay", "ip-54"],
  ["sub-dbpay", "ip-54"],
  ["web-payapi", "ip-18"],
  ["web-payadm", "ip-18"],

  // cloudvault.acmetech.io
  ["dom-vault", "sub-s3pub"],
  ["dom-vault", "sub-bak"],
  ["dom-vault", "sub-minio"],
  ["dom-vault", "sub-redisv"],
  ["sub-s3pub", "web-s3pub"],
  ["sub-minio", "web-minio"],
  ["web-s3pub", "ip-52"],
  ["sub-bak", "ip-35"],
  ["web-minio", "ip-35"],
  ["sub-redisv", "ip-35"],

  // identity-hub.acme.net
  ["dom-iam", "sub-sso"],
  ["dom-iam", "sub-kc"],
  ["dom-iam", "sub-ldap"],
  ["dom-iam", "ns-iam"],
  ["sub-sso", "web-sso"],
  ["sub-kc", "web-kc"],
  ["web-sso", "ip-13"],
  ["sub-ldap", "ip-13"],
  ["web-kc", "ip-40"],

  // analytics-edge.net
  ["dom-data", "sub-graf"],
  ["dom-data", "sub-prom"],
  ["dom-data", "sub-es"],
  ["dom-data", "sub-mongo"],
  ["dom-data", "sub-bi"],
  ["sub-graf", "web-graf"],
  ["sub-bi", "web-bi"],
  ["web-graf", "ip-65"],
  ["sub-prom", "ip-65"],
  ["sub-es", "ip-142"],
  ["sub-mongo", "ip-142"],
  ["web-bi", "ip-157"],
]
