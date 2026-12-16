import type { CountryCode } from "@/components/icons"

export type ActorType = "Cybercriminal" | "Nation-State"

export interface ThreatActor {
  id: string
  addedDate: string
  name: string
  type: ActorType
  country?: CountryCode
  attacks: number
  ioc: number
  inactivityDays: number
  aliases?: string[]
  targetSectors?: string[]
  ttps?: string[]
  malware?: string[]
  description?: string
}

export interface ThreatColumn {
  id: string
  title: string
  description: string
  cybercriminalCount: number
  nationStateCount: number
  actors: ThreatActor[]
}

export const THREAT_COLUMNS: ThreatColumn[] = [
  {
    id: "my-company",
    title: "My company",
    description:
      "Added automatically based on Tailored reports or by analysts Group-IB if they receive information about the attack to your company.",
    cybercriminalCount: 2,
    nationStateCount: 3,
    actors: [
      {
        id: "smothboys",
        addedDate: "17 Apr 2022",
        name: "SmothBoys",
        type: "Cybercriminal",
        country: "NG",
        attacks: 125,
        ioc: 23,
        inactivityDays: 1,
        aliases: ["SilverTerrier-NG", "BEC-Fox"],
        targetSectors: ["Finance", "Logistics"],
        ttps: ["T1566.001", "T1078"],
        malware: ["AgentTesla", "FormBook"],
      },
      {
        id: "transparent-tribe",
        addedDate: "29 Mar 2022",
        name: "Transparent Tribe",
        type: "Nation-State",
        country: "PK",
        attacks: 122,
        ioc: 54,
        inactivityDays: 25,
        aliases: ["APT36", "MYTHIC LEOPARD"],
        targetSectors: ["Government", "Defense"],
        ttps: ["T1566.002", "T1204.002"],
        malware: ["CrimsonRAT", "ObliqueRAT"],
      },
      {
        id: "ta505",
        addedDate: "11 Apr 2022",
        name: "TA505",
        type: "Cybercriminal",
        country: "RU",
        attacks: 418,
        ioc: 89,
        inactivityDays: 4,
        aliases: ["Evil Corp", "GracefulSpider"],
        targetSectors: ["Banking", "Retail"],
        ttps: ["T1566", "T1486"],
        malware: ["Clop", "FlawedAmmyy"],
      },
      {
        id: "apt29",
        addedDate: "04 Mar 2022",
        name: "APT29",
        type: "Nation-State",
        country: "RU",
        attacks: 287,
        ioc: 112,
        inactivityDays: 6,
        aliases: ["Cozy Bear", "Midnight Blizzard"],
        targetSectors: ["Technology", "Enterprise SaaS"],
        ttps: ["T1195.002", "T1078.004"],
        malware: ["WellMess", "EnvyScout"],
      },
      {
        id: "kimsuky",
        addedDate: "19 Feb 2022",
        name: "Kimsuky",
        type: "Nation-State",
        country: "KP",
        attacks: 194,
        ioc: 67,
        inactivityDays: 12,
        aliases: ["Emerald Sleet", "Velvet Chollima"],
        targetSectors: ["Research", "Finance"],
        ttps: ["T1598", "T1059.001"],
        malware: ["BabyShark", "AppleSeed"],
      },
    ],
  },
  {
    id: "partners-and-clients",
    title: "Partners and Clients",
    description:
      "Added automatically based on Tailored reports or by analysts Group-IB if they receive information about the attack to your partners and clients.",
    cybercriminalCount: 2,
    nationStateCount: 3,
    actors: [
      {
        id: "darkhotel",
        addedDate: "21 Apr 2022",
        name: "DarkHotel",
        type: "Nation-State",
        country: "KP",
        attacks: 323,
        ioc: 54,
        inactivityDays: 1,
        aliases: ["APT-C-06", "Fallout Team"],
        targetSectors: ["Hospitality", "Aerospace"],
        ttps: ["T1189", "T1071.001"],
        malware: ["Tapaoux", "Asruex"],
      },
      {
        id: "operation-falcon",
        addedDate: "23 Mar 21 Apr 2022",
        name: "Operation Falcon",
        type: "Cybercriminal",
        country: "NG",
        attacks: 34,
        ioc: 234,
        inactivityDays: 2,
        aliases: ["FalconSyndicate"],
        targetSectors: ["B2B Payments", "Manufacturing"],
        ttps: ["T1114.003", "T1534"],
        malware: ["Remcos", "LokiBot"],
      },
      {
        id: "cobalt-group",
        addedDate: "09 Apr 2022",
        name: "Cobalt Group",
        type: "Cybercriminal",
        country: "RU",
        attacks: 265,
        ioc: 91,
        inactivityDays: 8,
        aliases: ["Cobalt Spider", "Gold Kingswood"],
        targetSectors: ["Banking", "FinTech"],
        ttps: ["T1055", "T1021.001"],
        malware: ["Cobalt Strike", "CobInt"],
      },
      {
        id: "oilrig",
        addedDate: "14 Mar 2022",
        name: "APT34 (OilRig)",
        type: "Nation-State",
        country: "IR",
        attacks: 211,
        ioc: 78,
        inactivityDays: 5,
        aliases: ["Helix Kitten", "Hazel Sandstorm"],
        targetSectors: ["Energy", "Telecom"],
        ttps: ["T1071.004", "T1505.003"],
        malware: ["RDAT", "SideTwist"],
      },
      {
        id: "mustang-panda",
        addedDate: "27 Feb 2022",
        name: "Mustang Panda",
        type: "Nation-State",
        country: "CN",
        attacks: 179,
        ioc: 63,
        inactivityDays: 14,
        aliases: ["Bronze President", "Earth Preta"],
        targetSectors: ["Logistics", "Supply Chain"],
        ttps: ["T1574.002", "T1091"],
        malware: ["PlugX", "ToneShell"],
      },
    ],
  },
  {
    id: "industry",
    title: "Industry",
    description:
      "Added by analysts Group-IB with threat actors relevant to your industry.",
    cybercriminalCount: 2,
    nationStateCount: 1,
    actors: [
      {
        id: "lockbit",
        addedDate: "21 May 2022",
        name: "Lockbit",
        type: "Cybercriminal",
        attacks: 1557,
        ioc: 71,
        inactivityDays: 3,
        aliases: ["LockBit 3.0", "Bitwise Spider"],
        targetSectors: ["Enterprise", "Healthcare", "Finance"],
        ttps: ["T1486", "T1190"],
        malware: ["LockBit Black", "StealBit"],
      },
      {
        id: "sidecopy",
        addedDate: "16 Mar 2022",
        name: "SideCopy",
        type: "Nation-State",
        country: "PK",
        attacks: 549,
        ioc: 13,
        inactivityDays: 20,
        aliases: ["SideCopy APT"],
        targetSectors: ["Government", "Defense"],
        ttps: ["T1218.005", "T1559"],
        malware: ["ActionRAT", "AllaKore"],
      },
      {
        id: "alphv",
        addedDate: "02 May 2022",
        name: "ALPHV (BlackCat)",
        type: "Cybercriminal",
        attacks: 892,
        ioc: 108,
        inactivityDays: 2,
        aliases: ["BlackCat", "Noberus"],
        targetSectors: ["Financial Services", "Cloud SaaS"],
        ttps: ["T1486", "T1078.002"],
        malware: ["BlackCat Rust", "ExMatter"],
      },
    ],
  },
  {
    id: "others",
    title: "Others",
    description:
      "Added by analysts Group-IB with threat actors that we consider useful to monitor.",
    cybercriminalCount: 1,
    nationStateCount: 1,
    actors: [
      {
        id: "lazarus",
        addedDate: "26 Apr 2022",
        name: "Lazarus",
        type: "Nation-State",
        country: "KP",
        attacks: 1323,
        ioc: 64,
        inactivityDays: 1,
        aliases: ["Hidden Cobra", "Diamond Sleet"],
        targetSectors: ["Crypto", "Banking", "Tech"],
        ttps: ["T1195", "T1059"],
        malware: ["AppleJeus", "Manuscrypt"],
      },
      {
        id: "anonymous",
        addedDate: "16 Feb 2022",
        name: "Anonymous",
        type: "Cybercriminal",
        attacks: 1154,
        ioc: 54,
        inactivityDays: 1,
        aliases: ["AnonOps", "NB65"],
        targetSectors: ["Public Sector", "Media"],
        ttps: ["T1498", "T1190"],
        malware: ["LOIC", "Custom DDoS"],
      },
    ],
  },
]

export interface IndustryTemplate {
  id: string
  industry: string
  actorCount: number
  cybercriminal: number
  nationState: number
  updatedAt: string
  actors: string[]
  description: string
}

export const THREAT_TEMPLATES: IndustryTemplate[] = [
  {
    id: "tpl-finance",
    industry: "Financial & Banking",
    actorCount: 18,
    cybercriminal: 13,
    nationState: 5,
    updatedAt: "14 Dec 2026",
    actors: ["Cobalt Group", "TA505", "Lazarus", "Lockbit", "FIN7", "Carbanak"],
    description: "SWIFT fraud syndicates, ATM jackpotting crews, and payment-gateway ransomware operators.",
  },
  {
    id: "tpl-energy",
    industry: "Energy & Critical Utilities",
    actorCount: 14,
    cybercriminal: 5,
    nationState: 9,
    updatedAt: "12 Dec 2026",
    actors: ["APT34 (OilRig)", "Sandworm", "APT33", "Lockbit", "ALPHV (BlackCat)"],
    description: "ICS/OT targeting groups, SCADA edge exploiters, and supply-chain espionage actors.",
  },
  {
    id: "tpl-telecom",
    industry: "Telecommunications",
    actorCount: 16,
    cybercriminal: 6,
    nationState: 10,
    updatedAt: "11 Dec 2026",
    actors: ["APT41", "Mustang Panda", "MuddyWater", "Scattered Spider", "LightBasin"],
    description: "BGP/SS7 interceptors, SIM-swapping affiliates, and core network espionage units.",
  },
  {
    id: "tpl-healthcare",
    industry: "Healthcare & Pharma",
    actorCount: 12,
    cybercriminal: 9,
    nationState: 3,
    updatedAt: "10 Dec 2026",
    actors: ["Lockbit", "ALPHV (BlackCat)", "Play", "APT41", "Wizard Spider"],
    description: "High-urgency RaaS crews targeting EHR infrastructure and biotech IP theft groups.",
  },
  {
    id: "tpl-saas",
    industry: "Technology & Cloud SaaS",
    actorCount: 15,
    cybercriminal: 8,
    nationState: 7,
    updatedAt: "15 Dec 2026",
    actors: ["APT29", "Lazarus", "Scattered Spider", "LAPSUS$", "Kimsuky"],
    description: "Identity/SSO hijackers, CI/CD supply-chain intruders, and cloud credential harvesters.",
  },
  {
    id: "tpl-gov",
    industry: "Government & Defense",
    actorCount: 21,
    cybercriminal: 3,
    nationState: 18,
    updatedAt: "13 Dec 2026",
    actors: ["Transparent Tribe", "DarkHotel", "SideCopy", "APT28", "APT29"],
    description: "Geopolitical cyber-espionage units leveraging zero-day edge appliances and spear-phishing.",
  },
]

export interface ThreatBulletin {
  id: string
  timestamp: string
  title: string
  actor: string
  actorType: ActorType
  severity: "Critical" | "High" | "Medium"
  campaign: string
  iocs: number
  ttps: string[]
  summary: string
}

export const LAST_THREATS_FEED: ThreatBulletin[] = [
  {
    id: "LT-9041",
    timestamp: "15 Dec 2026 · 14:22 UTC",
    title: "Lazarus deploys trojanized NPM package targeting FinTech CI/CD runners",
    actor: "Lazarus",
    actorType: "Nation-State",
    severity: "Critical",
    campaign: "Operation PhantomPackage",
    iocs: 42,
    ttps: ["T1195.002", "T1059.007", "T1552.001"],
    summary: "Malicious postinstall hook harvests AWS STS tokens and SSH keys from build pipelines.",
  },
  {
    id: "LT-9038",
    timestamp: "15 Dec 2026 · 11:05 UTC",
    title: "LockBit 3.0 affiliates exploiting unpatched PAN-OS GlobalProtect gateways",
    actor: "Lockbit",
    actorType: "Cybercriminal",
    severity: "Critical",
    campaign: "EdgeGate Sweep Q4",
    iocs: 67,
    ttps: ["T1190", "T1486", "T1021.002"],
    summary: "Automated mass-exploitation observed across perimeter VPN appliances prior to lateral Cobalt Strike staging.",
  },
  {
    id: "LT-9034",
    timestamp: "14 Dec 2026 · 21:48 UTC",
    title: "DarkHotel spear-phishing wave impersonating executive travel itineraries",
    actor: "DarkHotel",
    actorType: "Nation-State",
    severity: "High",
    campaign: "WinterSuite 2026",
    iocs: 29,
    ttps: ["T1566.001", "T1204.002", "T1071.001"],
    summary: "Password-protected ISO archives drop signed sideloaded DLL loaders communicating over HTTPS C2.",
  },
  {
    id: "LT-9029",
    timestamp: "14 Dec 2026 · 16:10 UTC",
    title: "SmothBoys launches invoice-spoofing BEC infrastructure targeting AP teams",
    actor: "SmothBoys",
    actorType: "Cybercriminal",
    severity: "High",
    campaign: "VendorRedirect-12",
    iocs: 31,
    ttps: ["T1583.001", "T1566.002", "T1114.003"],
    summary: "14 newly registered lookalike domains configured with Adversary-in-the-Middle Evilginx2 proxies.",
  },
  {
    id: "LT-9022",
    timestamp: "13 Dec 2026 · 09:30 UTC",
    title: "ALPHV / BlackCat affiliate targeting exposed cloud-hosted PostgreSQL instances",
    actor: "ALPHV (BlackCat)",
    actorType: "Cybercriminal",
    severity: "High",
    campaign: "DataExtort-DB",
    iocs: 53,
    ttps: ["T1190", "T1567.002"],
    summary: "Exfiltration-only extortion without encryption observed within 45 minutes of initial database access.",
  },
  {
    id: "LT-9017",
    timestamp: "12 Dec 2026 · 19:15 UTC",
    title: "APT34 (OilRig) updates DNS tunneling backdoor for telecom DMZ hosts",
    actor: "APT34 (OilRig)",
    actorType: "Nation-State",
    severity: "Medium",
    campaign: "SilentDune",
    iocs: 18,
    ttps: ["T1071.004", "T1505.003"],
    summary: "Updated PowerShell stager using TXT record chunking to evade outbound HTTP/HTTPS inspection.",
  },
]

export interface DarkwebMention {
  id: string
  date: string
  forum: string
  handle: string
  category: "Initial Access" | "Stealer Logs" | "Credential Dump" | "Ransomware Leak" | "API Secret"
  title: string
  price: string
  confidence: number
  status: "Confirmed" | "Investigating" | "Mitigated"
}

export const DARKWEB_MENTIONS: DarkwebMention[] = [
  {
    id: "DW-441",
    date: "15 Dec 2026",
    forum: "XSS.is",
    handle: "v0rt3x_broker",
    category: "Initial Access",
    title: "VPN + Active Directory access to EMEA FinTech subsidiary ($850M rev)",
    price: "$4,500",
    confidence: 94,
    status: "Confirmed",
  },
  {
    id: "DW-439",
    date: "15 Dec 2026",
    forum: "Telegram · RedLine Cloud",
    handle: "lummalogs_vip",
    category: "Stealer Logs",
    title: "38 corporate browser sessions (Okta, AWS Console, Jira) matching *@corp-domain",
    price: "$180",
    confidence: 98,
    status: "Investigating",
  },
  {
    id: "DW-434",
    date: "14 Dec 2026",
    forum: "Exploit.in",
    handle: "night_crawler99",
    category: "API Secret",
    title: "Leaked GitLab PAT & Stripe live webhook key from contractor workstation",
    price: "Auction",
    confidence: 89,
    status: "Mitigated",
  },
  {
    id: "DW-428",
    date: "13 Dec 2026",
    forum: "BreachForums",
    handle: "db_harvester",
    category: "Credential Dump",
    title: "Legacy partner portal dump (14,200 hashed accounts + emails)",
    price: "8 Credits",
    confidence: 91,
    status: "Confirmed",
  },
  {
    id: "DW-421",
    date: "11 Dec 2026",
    forum: "LockBit Blog (.onion)",
    handle: "lockbit_supp",
    category: "Ransomware Leak",
    title: "Third-party logistics vendor invoice archive listed (countdown 6d)",
    price: "Extortion",
    confidence: 99,
    status: "Investigating",
  },
]

export interface AnalystReport {
  id: string
  date: string
  title: string
  category: "Tailored Report" | "APT Dossier" | "Malware Analysis" | "Trend Brief"
  tlp: "TLP:AMBER" | "TLP:RED" | "TLP:GREEN"
  pages: number
  actors: string[]
  summary: string
}

export const ANALYST_REPORTS: AnalystReport[] = [
  {
    id: "GIB-TR-2026-119",
    date: "15 Dec 2026",
    title: "Tailored Exposure Correlation: Perimeter CVEs Targeted by LockBit & Scattered Spider",
    category: "Tailored Report",
    tlp: "TLP:RED",
    pages: 28,
    actors: ["Lockbit", "ALPHV (BlackCat)"],
    summary: "Direct mapping of 4 internet-facing edge gateways in your ASM inventory to active RaaS exploit kits.",
  },
  {
    id: "GIB-APT-2026-084",
    date: "12 Dec 2026",
    title: "Lazarus Group 2026 Evolution: Supply-Chain CI/CD Poisoning & Cloud Pivoting",
    category: "APT Dossier",
    tlp: "TLP:AMBER",
    pages: 46,
    actors: ["Lazarus", "Kimsuky"],
    summary: "Full reverse engineering of Manuscrypt v7 macOS/Linux loaders and C2 infrastructure clustering.",
  },
  {
    id: "GIB-MAL-2026-061",
    date: "09 Dec 2026",
    title: "LummaC2 & RedLine Infostealer Ecosystem: Corporate SSO Session Hijacking",
    category: "Malware Analysis",
    tlp: "TLP:AMBER",
    pages: 34,
    actors: ["SmothBoys", "Operation Falcon"],
    summary: "Telemetry from 4,200 underground bot logs illustrating cookie replay bypasses against MFA.",
  },
  {
    id: "GIB-TR-2026-052",
    date: "04 Dec 2026",
    title: "Hi-Tech Crime Trends 2026: External Attack Surface Drift in Hybrid Cloud",
    category: "Trend Brief",
    tlp: "TLP:GREEN",
    pages: 62,
    actors: ["Cobalt Group", "TA505", "DarkHotel"],
    summary: "Annual benchmark on shadow IT discovery times, certificate decay, and initial access broker pricing.",
  },
]

export interface CompromisedLeak {
  id: string
  detectedAt: string
  source: string
  type: "Stealer Log" | "Corporate Email" | "API Token" | "Session Cookie" | "Database Leak"
  identity: string
  stealerFamily: string
  hostAsset: string
  severity: "Critical" | "High" | "Medium"
  status: "Open" | "Password Reset" | "Revoked"
}

export const COMPROMISED_LEAKS: CompromisedLeak[] = [
  {
    id: "CL-8812",
    detectedAt: "15 Dec 2026 · 13:40",
    source: "RedLine Stealer Log #99412",
    type: "Session Cookie",
    identity: "m.alvarez@acme-fin.com",
    stealerFamily: "LummaC2",
    hostAsset: "sso.acme-fin.com",
    severity: "Critical",
    status: "Open",
  },
  {
    id: "CL-8809",
    detectedAt: "15 Dec 2026 · 09:12",
    source: "Public GitHub Gist Leak",
    type: "API Token",
    identity: "AKIA4X9Q...M72K (AWS IAM)",
    stealerFamily: "Secret Scanner",
    hostAsset: "ci-runner-04.acme-fin.com",
    severity: "Critical",
    status: "Revoked",
  },
  {
    id: "CL-8804",
    detectedAt: "14 Dec 2026 · 20:05",
    source: "Telegram Combo Market",
    type: "Corporate Email",
    identity: "d.keller@acme-fin.com",
    stealerFamily: "Raccoon v2",
    hostAsset: "vpn.eu.acme-fin.com",
    severity: "High",
    status: "Open",
  },
  {
    id: "CL-8798",
    detectedAt: "13 Dec 2026 · 17:50",
    source: "Partner Portal Breach 2026",
    type: "Database Leak",
    identity: "1,420 vendor accounts",
    stealerFamily: "SQL Dump",
    hostAsset: "partners-legacy.acme-fin.com",
    severity: "High",
    status: "Password Reset",
  },
  {
    id: "CL-8791",
    detectedAt: "12 Dec 2026 · 11:22",
    source: "Stealer Cloud Batch #441",
    type: "Stealer Log",
    identity: "devops-svc@acme-fin.com",
    stealerFamily: "Vidar",
    hostAsset: "argocd.internal.acme-fin.com",
    severity: "Medium",
    status: "Revoked",
  },
]

export interface MalwareDossier {
  id: string
  family: string
  category: "Ransomware" | "Infostealer" | "RAT / Backdoor" | "Loader / C2"
  sha256: string
  linkedActor: string
  c2Count: number
  yaraRules: number
  firstSeen: string
  detectionRate: number
}

export const MALWARE_FAMILIES: MalwareDossier[] = [
  {
    id: "MAL-01",
    family: "LockBit Black (v3.0)",
    category: "Ransomware",
    sha256: "e8a9c4b211f084d7...9a31e80b",
    linkedActor: "Lockbit",
    c2Count: 19,
    yaraRules: 14,
    firstSeen: "21 May 2022",
    detectionRate: 96,
  },
  {
    id: "MAL-02",
    family: "LummaC2 Stealer",
    category: "Infostealer",
    sha256: "7b22f09a64c312e9...44d01c7a",
    linkedActor: "SmothBoys",
    c2Count: 48,
    yaraRules: 11,
    firstSeen: "14 Jan 2024",
    detectionRate: 91,
  },
  {
    id: "MAL-03",
    family: "Manuscrypt v7",
    category: "RAT / Backdoor",
    sha256: "3d81e4a0c901b57a...82f19d04",
    linkedActor: "Lazarus",
    c2Count: 27,
    yaraRules: 18,
    firstSeen: "26 Apr 2022",
    detectionRate: 88,
  },
  {
    id: "MAL-04",
    family: "CrimsonRAT",
    category: "RAT / Backdoor",
    sha256: "91f4b02d8a7e5512...10c93a6e",
    linkedActor: "Transparent Tribe",
    c2Count: 14,
    yaraRules: 9,
    firstSeen: "29 Mar 2022",
    detectionRate: 94,
  },
  {
    id: "MAL-05",
    family: "Cobalt Strike 4.9 Beacon",
    category: "Loader / C2",
    sha256: "5c17d89f2b30a411...77e20b15",
    linkedActor: "Cobalt Group",
    c2Count: 64,
    yaraRules: 26,
    firstSeen: "09 Apr 2022",
    detectionRate: 98,
  },
  {
    id: "MAL-06",
    family: "PlugX (ToneShell)",
    category: "RAT / Backdoor",
    sha256: "a4e0c19d7712b830...51f8c299",
    linkedActor: "Mustang Panda",
    c2Count: 22,
    yaraRules: 15,
    firstSeen: "27 Feb 2022",
    detectionRate: 92,
  },
]

export interface AttackEvent {
  id: string
  time: string
  vector: "DDoS L7" | "Credential Stuffing" | "Spear-Phishing" | "API Brute-Force" | "SQL Injection"
  targetAsset: string
  sourceActor: string
  requestsPerSec: string
  origin: CountryCode
  mitigation: "Blocked (WAF)" | "Rate-Limited" | "Takedown Pending" | "Investigating"
}

export const ATTACK_EVENTS: AttackEvent[] = [
  {
    id: "ATK-3019",
    time: "15 Dec 2026 · 15:10 UTC",
    vector: "Credential Stuffing",
    targetAsset: "sso.acme-fin.com",
    sourceActor: "Operation Falcon",
    requestsPerSec: "1,420 req/s",
    origin: "NG",
    mitigation: "Blocked (WAF)",
  },
  {
    id: "ATK-3015",
    time: "15 Dec 2026 · 12:44 UTC",
    vector: "Spear-Phishing",
    targetAsset: "acme-fin-portal[.]com",
    sourceActor: "SmothBoys",
    requestsPerSec: "340 lures",
    origin: "NG",
    mitigation: "Takedown Pending",
  },
  {
    id: "ATK-3011",
    time: "14 Dec 2026 · 23:18 UTC",
    vector: "DDoS L7",
    targetAsset: "api.acme-fin.com",
    sourceActor: "Anonymous",
    requestsPerSec: "84,500 req/s",
    origin: "RU",
    mitigation: "Rate-Limited",
  },
  {
    id: "ATK-3007",
    time: "14 Dec 2026 · 18:02 UTC",
    vector: "SQL Injection",
    targetAsset: "legacy-billing.acme-fin.com",
    sourceActor: "ALPHV (BlackCat)",
    requestsPerSec: "62 probes/m",
    origin: "CN",
    mitigation: "Blocked (WAF)",
  },
  {
    id: "ATK-3002",
    time: "13 Dec 2026 · 10:15 UTC",
    vector: "API Brute-Force",
    targetAsset: "auth-v2.acme-fin.com",
    sourceActor: "Lazarus",
    requestsPerSec: "910 req/s",
    origin: "KP",
    mitigation: "Investigating",
  },
]

export interface SuspiciousIp {
  ip: string
  asn: string
  country: CountryCode
  category: "C2 Server" | "Bulletproof Host" | "Tor Exit" | "Exploit Scanner"
  linkedActor: string
  confidence: number
  lastSeen: string
  hitsOnPerimeter: number
  blocked: boolean
}

export const SUSPICIOUS_IPS: SuspiciousIp[] = [
  {
    ip: "185.220.101.47",
    asn: "AS205100 · F3 Netze",
    country: "RU",
    category: "Tor Exit",
    linkedActor: "Lockbit",
    confidence: 97,
    lastSeen: "12m ago",
    hitsOnPerimeter: 412,
    blocked: true,
  },
  {
    ip: "45.134.26.193",
    asn: "AS49870 · Alsycon",
    country: "RU",
    category: "C2 Server",
    linkedActor: "Cobalt Group",
    confidence: 99,
    lastSeen: "28m ago",
    hitsOnPerimeter: 89,
    blocked: true,
  },
  {
    ip: "175.45.178.104",
    asn: "AS131279 · Star JV",
    country: "KP",
    category: "C2 Server",
    linkedActor: "Lazarus",
    confidence: 95,
    lastSeen: "1h ago",
    hitsOnPerimeter: 37,
    blocked: true,
  },
  {
    ip: "103.214.112.18",
    asn: "AS138915 · Kaopu Cloud",
    country: "CN",
    category: "Exploit Scanner",
    linkedActor: "Mustang Panda",
    confidence: 88,
    lastSeen: "3h ago",
    hitsOnPerimeter: 1204,
    blocked: false,
  },
  {
    ip: "197.210.76.22",
    asn: "AS29465 · MTN Nigeria",
    country: "NG",
    category: "Bulletproof Host",
    linkedActor: "SmothBoys",
    confidence: 91,
    lastSeen: "5h ago",
    hitsOnPerimeter: 146,
    blocked: true,
  },
  {
    ip: "91.215.85.142",
    asn: "AS208091 · Stark Industries",
    country: "IR",
    category: "Exploit Scanner",
    linkedActor: "APT34 (OilRig)",
    confidence: 93,
    lastSeen: "6h ago",
    hitsOnPerimeter: 678,
    blocked: false,
  },
]

export interface ServiceDeskTicket {
  id: string
  createdAt: string
  subject: string
  type: "Domain Takedown" | "Darkweb Verification" | "Tailored Intel Request" | "False Positive Review"
  priority: "Urgent" | "High" | "Normal"
  assignee: string
  slaRemaining: string
  status: "In Progress" | "Awaiting Registrar" | "Resolved"
}

export const SERVICE_DESK_TICKETS: ServiceDeskTicket[] = [
  {
    id: "SD-1084",
    createdAt: "15 Dec 2026",
    subject: "Emergency takedown for lookalike phishing domain acme-fin-portal[.]com",
    type: "Domain Takedown",
    priority: "Urgent",
    assignee: "Group-IB CERT",
    slaRemaining: "1h 40m",
    status: "Awaiting Registrar",
  },
  {
    id: "SD-1079",
    createdAt: "14 Dec 2026",
    subject: "Verify XSS.is initial access listing ($4,500 EMEA VPN broker claim)",
    type: "Darkweb Verification",
    priority: "High",
    assignee: "TI Analyst Team",
    slaRemaining: "4h 15m",
    status: "In Progress",
  },
  {
    id: "SD-1072",
    createdAt: "12 Dec 2026",
    subject: "Tailored threat briefing on Lazarus NPM supply-chain TTPs",
    type: "Tailored Intel Request",
    priority: "Normal",
    assignee: "APT Research Unit",
    slaRemaining: "Completed",
    status: "Resolved",
  },
  {
    id: "SD-1068",
    createdAt: "10 Dec 2026",
    subject: "Suppress sandbox honeypot 203.0.113.44 from ASM critical findings",
    type: "False Positive Review",
    priority: "Normal",
    assignee: "ASM Engineering",
    slaRemaining: "Completed",
    status: "Resolved",
  },
]
