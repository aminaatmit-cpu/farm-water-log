import { Bath, Users } from "lucide-react"
import { useCountUp } from "@/lib/useCountUp"
import type { Farm, Summary } from "@/types"

const OLYMPIC_POOL_M3 = 2500
const LITRES_PER_PERSON_DAY = 135 // India's urban drinking-water benchmark (CPHEEO)
const M3_PER_CREDIT = 1000

/** The headline as a story: how much was saved, what that means, and how close the next credit is. */
export default function ImpactHero({ farm, summary }: { farm: Farm; summary: Summary }) {
  const saved = summary.water_saved_m3 ?? 0
  const shown = useCountUp(saved)
  const credits = summary.credits ?? 0
  const towardNext = saved - credits * M3_PER_CREDIT
  const progress = Math.min(100, (towardNext / M3_PER_CREDIT) * 100)
  const pools = saved / OLYMPIC_POOL_M3
  const peopleForAYear = (saved * 1000) / LITRES_PER_PERSON_DAY / 365

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-pastel-lavender via-pastel-sky to-pastel-mint p-6">
      <p className="text-sm font-medium text-muted-foreground">Since automation on {farm.automation_installed_on}, {farm.name} saved</p>
      <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums" aria-label={`${Math.round(saved)} cubic metres`}>
        {Math.round(shown).toLocaleString()} <span className="text-2xl font-semibold">m³</span>
      </p>
      <p className="text-sm text-muted-foreground">of water, a {summary.reduction_percent?.toFixed(1)}% drop in daily use</p>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <span className="flex items-center gap-1.5 rounded-full bg-card/70 px-3 py-1">
          <Bath className="size-4 text-primary" /> ≈ {pools.toFixed(1)} Olympic swimming pools
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-card/70 px-3 py-1" title="At 135 litres per person per day">
          <Users className="size-4 text-primary" /> ≈ a year of water for {Math.round(peopleForAYear)} people
        </span>
      </div>

      <div className="mt-5 space-y-1.5">
        <div className="flex justify-between text-sm">
          <span className="font-medium">{credits} {credits === 1 ? "credit" : "credits"} earned</span>
          <span className="text-muted-foreground">{Math.ceil(M3_PER_CREDIT - towardNext).toLocaleString()} m³ to credit #{credits + 1}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-card/70" role="progressbar" aria-valuenow={Math.round(progress)}
             aria-valuemin={0} aria-valuemax={100} aria-label="Progress to the next credit">
          <div className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-out" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </section>
  )
}
