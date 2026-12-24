import { ArrowLeft, ZoomIn } from "lucide-react"
import { TechIcon } from "@/components/TechIcon"
import {
  ASM_CHANGES,
  ASM_FINDINGS,
  ASM_SERVICES,
  type AsmServiceRecord,
} from "@/data/asmData"

function pseudoHash(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length
  let h2 = 0x41c6ce57 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  const part = (n: number) =>
    ((n >>> 0).toString(16).padStart(8, "0") +
      ((Math.imul(n, 2246822507) >>> 0).toString(16).padStart(8, "0")))
  return (part(h1) + part(h2) + part(h1 ^ h2) + part(h2 + h1)).slice(0, 64)
}

function formatDate(daysOffsetFromBase: number, withTime = false): string {
  const dt = new Date(Date.UTC(2026, 11, 23 + daysOffsetFromBase, 5, 19))
  if (withTime) {
    return (
      dt.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
        timeZone: "UTC",
      }) +
      " " +
      dt.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "UTC",
      })
    )
  }
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  })
}

function StatusCodePill({ code }: { code: number }) {
  const cls =
    code >= 500
      ? "border-red-500/35 bg-red-500/12 text-red-600 dark:text-red-400"
      : code >= 400
        ? "border-orange-500/35 bg-orange-500/12 text-orange-600 dark:text-orange-400"
        : code >= 300
          ? "border-blue-500/35 bg-blue-500/12 text-blue-600 dark:text-blue-400"
          : "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-[1px] text-[10.5px] font-semibold tabular-nums ${cls}`}>
      {code}
    </span>
  )
}

function CertStatusPill({ daysLeft }: { daysLeft: number }) {
  if (daysLeft <= 0) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-red-500/35 bg-red-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-red-600 dark:text-red-400">
        Expired
      </span>
    )
  }
  if (daysLeft < 30) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-400">
        Expiring
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-[4px] border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
      Valid
    </span>
  )
}

export function AssetFullDetail({
  asset,
  onBack,
  onOpenScreenshot,
}: {
  asset: AsmServiceRecord
  onBack: () => void
  onOpenScreenshot: (record: AsmServiceRecord) => void
}) {
  const hostServices = ASM_SERVICES.filter((s) => s.host === asset.host).sort(
    (a, b) => a.port - b.port
  )
  const services = hostServices.length > 0 ? hostServices : [asset]

  const uniqueIps = Array.from(new Set(services.map((s) => s.ip)))
  const uniquePorts = Array.from(new Set(services.map((s) => s.port))).sort(
    (a, b) => a - b
  )
  const uniqueTechs = Array.from(
    new Set(services.flatMap((s) => s.technologies))
  )

  const dnsMap = new Map<string, { type: string; value: string }>()
  for (const s of services) {
    dnsMap.set(`${s.dnsType}:${s.dnsValue}`, { type: s.dnsType, value: s.dnsValue })
  }
  for (const ip of uniqueIps) {
    const ptr = `${ip}.acme-infra.net`
    dnsMap.set(`PTR:${ptr}`, { type: "PTR", value: ptr })
  }
  const dnsRecords = Array.from(dnsMap.values())

  const domainCerts = ASM_SERVICES.filter(
    (s) => s.domain === asset.domain && s.certificate
  )
  const seenCertKeys = new Set<string>()
  const certificates = [...services, ...domainCerts]
    .filter((s) => s.certificate)
    .filter((s) => {
      const key = `${s.certificate!.subject}|${s.certificate!.issuer}|${s.port}`
      if (seenCertKeys.has(key)) return false
      seenCertKeys.add(key)
      return true
    })
    .slice(0, 8)
    .map((s) => ({
      service: s,
      cert: s.certificate!,
      starts: formatDate(s.certificate!.daysLeft - 90, true),
      ends: formatDate(s.certificate!.daysLeft, true),
      fingerprint: pseudoHash(`${s.host}:${s.port}:${s.certificate!.issuer}:${s.certificate!.subject}`),
    }))

  const openFindings = ASM_FINDINGS.filter(
    (f) => f.asset.includes(asset.host) || f.asset.includes(asset.ip)
  )

  const matchedChanges = ASM_CHANGES.filter(
    (c) => c.asset.includes(asset.host) || c.asset.includes(asset.ip)
  )
  const changeRows =
    matchedChanges.length > 0
      ? matchedChanges.map((c) => ({
          id: c.id,
          kind: c.changeType === "Added" ? ("New" as const) : ("Changed" as const),
          target: c.asset,
          timestamp: c.timestamp,
        }))
      : [
          { id: "ch-1", kind: "Changed" as const, target: asset.ip, timestamp: asset.time },
          { id: "ch-2", kind: "New" as const, target: `https://${asset.host}`, timestamp: asset.time },
          { id: "ch-3", kind: "Changed" as const, target: asset.host, timestamp: formatDate(-12, true) },
          { id: "ch-4", kind: "New" as const, target: asset.host, timestamp: formatDate(-12, true) },
        ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Top Breadcrumb + Host Header */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary transition-opacity hover:opacity-80"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Assets</span>
        </button>
        <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
          <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-foreground">
            {asset.host}
          </h1>
          <span className="inline-flex items-center rounded-[4px] border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            Subdomain
          </span>
        </div>
      </div>

      {/* Scrollable Full-Page Sections */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 pb-4">
        {/* Summary */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Summary
          </div>
          <div className="space-y-2.5 p-4 text-[12.5px]">
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">IP addresses</span>
              <span className="font-medium tabular-nums text-foreground">
                {uniqueIps.join(", ")}
              </span>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">Open ports</span>
              <span className="font-medium tabular-nums text-foreground">
                {uniquePorts.join(", ")}
              </span>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">First seen</span>
              <span className="font-medium tabular-nums text-foreground">
                {formatDate(-12, true)}
              </span>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-2">
              <span className="text-muted-foreground">Last seen</span>
              <span className="font-medium tabular-nums text-foreground">
                {asset.time}
              </span>
            </div>
          </div>
        </section>

        {/* Ports and services */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Ports and services
          </div>
          <div className="divide-y divide-border">
            {services.map((svc) => {
              const isHttps =
                svc.port === 443 ||
                svc.port === 8443 ||
                svc.bannerChip?.toLowerCase().includes("https")
              const webAddress = `${isHttps ? "https" : "http"}://${svc.host}${
                svc.port === 80 || svc.port === 443 ? "" : `:${svc.port}`
              }`
              const shot = svc.screenshot
              const isLight = shot?.theme === "light"
              const isConsole = shot?.theme === "console"
              const jarm = pseudoHash(`jarm:${svc.host}:${svc.port}`).slice(0, 62)

              return (
                <div
                  key={svc.id}
                  className="grid grid-cols-1 gap-5 p-4 lg:grid-cols-[1fr_290px]"
                >
                  <div className="min-w-0 space-y-2 text-[12.5px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {svc.host}:{svc.port}
                      </span>
                      {svc.statusCode && <StatusCodePill code={svc.statusCode} />}
                      <span className="text-[11.5px] text-muted-foreground">
                        {svc.bannerChip || svc.protocol}
                      </span>
                      {svc.dataSource === "Search data" && (
                        <span className="rounded-[4px] border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Search data
                        </span>
                      )}
                    </div>

                    {svc.statusCode && (
                      <div className="grid grid-cols-[150px_1fr] gap-2">
                        <span className="text-muted-foreground">Web address</span>
                        <a
                          href={webAddress}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate font-medium text-primary hover:underline"
                        >
                          {webAddress}
                        </a>
                      </div>
                    )}
                    <div className="grid grid-cols-[150px_1fr] gap-2">
                      <span className="text-muted-foreground">IP addresses</span>
                      <span className="font-medium tabular-nums text-foreground">
                        {svc.ip}
                      </span>
                    </div>
                    {svc.title && (
                      <div className="grid grid-cols-[150px_1fr] gap-2">
                        <span className="text-muted-foreground">Title</span>
                        <span className="font-medium text-foreground">{svc.title}</span>
                      </div>
                    )}
                    {svc.webServer && (
                      <div className="grid grid-cols-[150px_1fr] gap-2">
                        <span className="text-muted-foreground">Web server</span>
                        <span className="font-medium text-foreground">{svc.webServer}</span>
                      </div>
                    )}
                    {svc.statusCode && (
                      <>
                        <div className="grid grid-cols-[150px_1fr] gap-2">
                          <span className="text-muted-foreground">Content length</span>
                          <span className="font-medium tabular-nums text-foreground">
                            {980 + ((svc.port * 7) % 1400)}
                          </span>
                        </div>
                        <div className="grid grid-cols-[150px_1fr] gap-2">
                          <span className="text-muted-foreground">Response time</span>
                          <span className="font-medium tabular-nums text-foreground">
                            {110 + ((svc.port * 13) % 420)} ms
                          </span>
                        </div>
                        <div className="grid grid-cols-[150px_1fr] gap-2">
                          <span className="text-muted-foreground">TLS fingerprint (JARM)</span>
                          <span className="break-all font-mono text-[11px] text-foreground">
                            {jarm}
                          </span>
                        </div>
                      </>
                    )}
                    {svc.technologies.length > 0 && (
                      <div className="grid grid-cols-[150px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Technologies</span>
                        <div className="flex flex-wrap gap-1">
                          {svc.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground"
                            >
                              <TechIcon name={tech} className="h-3 w-3 shrink-0" />
                              <span>{tech}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {svc.certificate && (
                      <div className="grid grid-cols-[150px_1fr] items-start gap-2">
                        <span className="text-muted-foreground">Certificate</span>
                        <div className="space-y-0.5">
                          <CertStatusPill daysLeft={svc.certificate.daysLeft} />
                          <div className="text-[11.5px] text-foreground">
                            {svc.certificate.issuer}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Ends {formatDate(svc.certificate.daysLeft)}
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-[150px_1fr] gap-2">
                      <span className="text-muted-foreground">Last seen</span>
                      <span className="font-medium tabular-nums text-foreground">
                        {svc.time}
                      </span>
                    </div>
                  </div>

                  {shot && (
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenScreenshot(svc)}
                        className={`group relative flex h-[176px] w-full cursor-zoom-in flex-col overflow-hidden rounded-[6px] border border-border text-left transition-all hover:border-primary ${
                          isLight ? "bg-[#F4F6FA]" : isConsole ? "bg-[#0F1523]" : "bg-[#192030]"
                        }`}
                      >
                        <div
                          className={`flex h-5 shrink-0 items-center gap-1 border-b px-2.5 ${
                            isLight
                              ? "border-[#E2E8F0] bg-[#E8EDF4]"
                              : "border-white/[0.06] bg-[#121726]"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#D16B74]/85" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#E0975C]/85" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#4CD4A9]/85" />
                          <span
                            className={`ml-1.5 truncate text-[9px] ${
                              isLight ? "text-[#475569]" : "text-[#8B95AA]"
                            }`}
                          >
                            {shot.urlBar}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                          <span
                            className={`text-[9.5px] font-medium uppercase tracking-wider ${
                              isLight ? "text-[#3B5BFE]" : "text-[#85A5C8]"
                            }`}
                          >
                            {shot.brand}
                          </span>
                          <div
                            className={`mt-1 text-[20px] font-semibold tracking-tight ${
                              isLight
                                ? "text-[#1E293B]/65"
                                : isConsole
                                  ? "text-[#7D9BFF]"
                                  : "text-[#F4F6FA]"
                            }`}
                          >
                            {shot.title}
                          </div>
                          <div
                            className={`mt-0.5 text-[10.5px] ${
                              isLight ? "text-[#64748B]" : "text-[#94A3B8]"
                            }`}
                          >
                            {shot.subtitle}
                          </div>
                        </div>
                        <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-background/85 px-1.5 py-0.5 text-[10px] font-medium text-foreground opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                          <ZoomIn className="h-3 w-3" />
                          Zoom
                        </span>
                      </button>
                      <span className="text-[11px] text-muted-foreground">
                        Captured {svc.time}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* DNS records */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            DNS records
          </div>
          <div className="space-y-2 p-4 text-[12.5px]">
            {dnsRecords.map((r) => (
              <div key={`${r.type}-${r.value}`} className="grid grid-cols-[56px_1fr] items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                  {r.type}
                </span>
                <span className="font-medium tabular-nums text-foreground">
                  {r.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* TLS certificates */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            TLS certificates
          </div>
          {certificates.length > 0 ? (
            <div className="divide-y divide-border">
              {certificates.map(({ service, cert, starts, ends, fingerprint }) => (
                <div key={`${service.id}-${fingerprint.slice(0, 8)}`} className="p-4 text-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      CN={cert.subject}
                    </span>
                    <CertStatusPill daysLeft={cert.daysLeft} />
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Issued by</span>
                      <span className="font-medium text-foreground">{cert.issuer}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Port</span>
                      <span className="font-medium tabular-nums text-foreground">{service.port}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Starts</span>
                      <span className="font-medium tabular-nums text-foreground">{starts}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Ends</span>
                      <span className="font-medium tabular-nums text-foreground">{ends}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Names</span>
                      <span className="font-medium text-foreground">{cert.subject}</span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="text-muted-foreground">Fingerprint</span>
                      <span className="break-all font-mono text-[11px] text-foreground">
                        {fingerprint}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-[12.5px] text-muted-foreground">
              No TLS certificates recorded for this host.
            </div>
          )}
        </section>

        {/* Technologies */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Technologies
          </div>
          <div className="p-4">
            {uniqueTechs.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {uniqueTechs.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-muted/60 px-2.5 py-1 text-[11.5px] font-medium text-foreground"
                  >
                    <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0" />
                    <span>{tech}</span>
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[12.5px] text-muted-foreground">No technologies detected.</span>
            )}
          </div>
        </section>

        {/* Open findings */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Open findings
          </div>
          {openFindings.length > 0 ? (
            <div className="divide-y divide-border">
              {openFindings.map((f) => (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12.5px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-foreground">{f.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {f.id} · {f.category}
                    </div>
                  </div>
                  <span
                    data-severity={f.severity}
                    className="inline-flex items-center rounded-[4px] px-2 py-0.5 text-[10.5px] font-semibold"
                  >
                    {f.severity}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-[12.5px] text-muted-foreground">
              No findings recorded.
            </div>
          )}
        </section>

        {/* Change history */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Change history
          </div>
          <div className="divide-y divide-border">
            {changeRows.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12px]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex w-[58px] shrink-0 items-center justify-center rounded-full border px-2 py-[1px] text-[10.5px] font-medium ${
                      ch.kind === "New"
                        ? "border-blue-500/35 bg-blue-500/12 text-blue-600 dark:text-blue-400"
                        : "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {ch.kind}
                  </span>
                  <span className="truncate font-medium text-foreground">
                    {ch.target}
                  </span>
                </div>
                <span className="tabular-nums text-[11px] text-muted-foreground">
                  {ch.timestamp}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Related assets */}
        <section className="overflow-hidden rounded-[8px] border border-border bg-card">
          <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Related assets
          </div>
          <div className="divide-y divide-border text-[12.5px]">
            <div className="flex items-center justify-between gap-2 px-4 py-2.5">
              <span className="font-medium text-primary">{asset.domain}</span>
              <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Subdomain of
              </span>
            </div>
            {uniqueIps.map((ip) => (
              <div key={ip} className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="font-medium tabular-nums text-primary">{ip}</span>
                <span className="text-[11px] text-muted-foreground">
                  Resolves to
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
