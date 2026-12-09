import { Award, Droplet, Gauge, TrendingDown, Waves, type LucideIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Summary } from "@/types"

const fmt = (n: number | null, digits = 1) =>
  n === null ? "–" : n.toLocaleString(undefined, { maximumFractionDigits: digits })

interface StatCard {
  title: string
  value: string
  note?: string
  hint?: string
  icon: LucideIcon
  tint: string
}

export default function SummaryCards({ summary }: { summary: Summary }) {
  if (summary.status === "insufficient_data") {
    return (
      <Alert className="bg-pastel-peach">
        <AlertTitle>Not enough data for a summary</AlertTitle>
        <AlertDescription>
          {summary.message} (baseline readings: {summary.baseline_count}, post readings: {summary.post_count})
        </AlertDescription>
      </Alert>
    )
  }

  const cards: StatCard[] = [
    { title: "Baseline daily use", value: `${fmt(summary.baseline_daily)} m³`, note: `${summary.baseline_count} readings`, icon: Gauge, tint: "bg-pastel-sky" },
    { title: "Post-automation daily use", value: `${fmt(summary.post_daily)} m³`, note: `${summary.post_count} readings`, icon: Droplet, tint: "bg-pastel-lavender" },
    {
      title: "Reduction",
      value: `${fmt(summary.reduction_percent)} %`,
      note:
        summary.reduction_ci_low !== null && summary.reduction_ci_high !== null
          ? `95% range: ${fmt(summary.reduction_ci_low)}–${fmt(summary.reduction_ci_high)} %`
          : "Range needs 2+ readings per period",
      hint: "Bootstrap: the readings are re-sampled 2,000 times and the reduction recomputed each time. 95% of the results fall in this range, so the saving is not luck from a few odd days.",
      icon: TrendingDown,
      tint: "bg-pastel-mint",
    },
    { title: "Water saved", value: `${fmt(summary.water_saved_m3, 0)} m³`, icon: Waves, tint: "bg-pastel-sky" },
    { title: "Credits earned", value: fmt(summary.credits, 0), note: "1 credit = 1,000 m³", icon: Award, tint: "bg-pastel-pink" },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {cards.map(({ title, value, note, hint, icon: Icon, tint }) => (
        <Card key={title} className={`${tint} border-none transition-transform hover:-translate-y-0.5 hover:shadow-md`}>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
            <Icon className="size-4 shrink-0 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{value}</p>
            {note && (
              <p className="text-xs text-muted-foreground" title={hint}>
                {note}
                {hint && <span className="ml-1 cursor-help underline decoration-dotted">ⓘ</span>}
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
