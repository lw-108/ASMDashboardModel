import {
  CybercriminalIcon,
  FlagIcon,
  NationStateIcon,
} from "@/components/icons"
import type { ThreatActor } from "@/data/threatLandscape"

const INACTIVITY_GRADIENTS = {
  Cybercriminal:
    "linear-gradient(90deg, #1E2D4C 0%, #2E427D 22%, #3C52A8 55%, #4458B8 72%, #92588B 90%, #B56183 100%)",
  "Nation-State":
    "linear-gradient(90deg, #1E2845 0%, #4E58B8 20%, #745AA1 50%, #9F5882 80%, #B65D7D 100%)",
} as const

export function ThreatActorCard({ actor }: { actor: ThreatActor }) {
  return (
    <article
      className="rounded-[6px] border border-white/[0.035] bg-[#212735] px-[16px] py-[14px] transition-colors duration-150 hover:border-white/[0.08] hover:bg-[#252C3B]"
    >
      {/* Meta header */}
      <p className="text-[11px] leading-[1.35] text-[#838C9E]">
        Added <span className="text-[#BCC3D1]">{actor.addedDate}</span> by Group-IB
      </p>

      {/* Actor title + badges */}
      <div className="mt-[10px] flex items-center justify-between gap-2">
        <h3 className="truncate text-[15.5px] font-medium tracking-[-0.01em] text-[#F2F5FA]">
          {actor.name}
        </h3>
        <div className="flex shrink-0 items-center gap-[8px]">
          {actor.type === "Cybercriminal" ? (
            <CybercriminalIcon className="h-[17px] w-[17px]" aria-label="Cybercriminal" />
          ) : (
            <NationStateIcon className="h-[17px] w-[17px]" aria-label="Nation-State" />
          )}
          {actor.country && <FlagIcon country={actor.country} />}
        </div>
      </div>

      {/* Metrics grid */}
      <div className="mt-[14px] grid grid-cols-[0.95fr_0.72fr_1.33fr] gap-2">
        <div>
          <div className="text-[11px] text-[#838C9E]">Attacks</div>
          <div className="mt-[3px] text-[13.5px] font-medium tabular-nums text-[#EEF1F7]">
            {actor.attacks}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#838C9E]">IoC</div>
          <div className="mt-[3px] text-[13.5px] font-medium tabular-nums text-[#EEF1F7]">
            {actor.ioc}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#838C9E]">Type</div>
          <div className="mt-[3px] text-[13.5px] font-medium text-[#EEF1F7]">
            {actor.type}
          </div>
        </div>
      </div>

      {/* Inactivity days & gradient bar */}
      <div className="mt-[14px]">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="text-[#838C9E]">Inactivity days</span>
          <span className="font-medium tabular-nums text-[#EEF1F7]">
            {actor.inactivityDays}
          </span>
        </div>
        <div
          className="mt-[8px] h-[3px] w-full rounded-full"
          style={{ background: INACTIVITY_GRADIENTS[actor.type] }}
        />
      </div>
    </article>
  )
}
