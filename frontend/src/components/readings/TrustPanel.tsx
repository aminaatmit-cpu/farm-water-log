import { CheckCircle2, CircleDashed, ShieldCheck } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { api } from "@/lib/api"
import type { Farm, Reading, Summary } from "@/types"

interface Check {
  done: boolean
  text: ReactNode
}

/** "Why you can trust this number": each safeguard behind the headline, in plain words. */
export default function TrustPanel({ farm, summary, readings }: { farm: Farm; summary: Summary; readings: Reading[] }) {
  const flagged = readings.filter((r) => r.is_flagged).length
  const hasRange = summary.reduction_ci_low !== null && summary.reduction_ci_high !== null
  const hasLocation = farm.latitude !== null && farm.longitude !== null

  const checks: Check[] = [
    { done: true, text: <>Every reading was checked: no negatives, future dates or duplicates got in</> },
    {
      done: true,
      text: flagged
        ? <>{flagged} unusual {flagged === 1 ? "day is" : "days are"} kept on record but left out of the maths</>
        : <>No unusual spikes found</>,
    },
    {
      done: hasRange,
      text: hasRange
        ? <>95% sure the drop is between {summary.reduction_ci_low!.toFixed(1)}% and {summary.reduction_ci_high!.toFixed(1)}%</>
        : <>Add more readings to measure how sure we are</>,
    },
    {
      done: hasLocation,
      text: hasLocation
        ? <>Can be checked against real rainfall: <a href="#rain-check" className="underline underline-offset-2">run the rain check</a></>
        : <>Add a location to check the saving against rainfall</>,
    },
    {
      done: true,
      text: <>The <a href={api.evidenceCsvUrl(farm.id)} className="underline underline-offset-2">evidence pack</a> is signed, so any edit is <Link to="/verify" className="underline underline-offset-2">detectable</Link></>,
    },
  ]

  return (
    <section className="rounded-3xl border bg-card p-5">
      <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-primary" /> Why you can trust this number</h2>
      <ul className="mt-3 space-y-2.5">
        {checks.map((c, i) => (
          <li key={i} className="flex gap-2.5 text-sm animate-in fade-in slide-in-from-left-1 fill-mode-both" style={{ animationDelay: `${i * 80}ms` }}>
            {c.done
              ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              : <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
            <span className={c.done ? "" : "text-muted-foreground"}>{c.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
