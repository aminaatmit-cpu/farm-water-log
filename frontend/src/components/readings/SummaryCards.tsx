import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Summary } from "@/types"

const fmt = (n: number | null, digits = 1) =>
  n === null ? "–" : n.toLocaleString(undefined, { maximumFractionDigits: digits })

export default function SummaryCards({ summary }: { summary: Summary }) {
  if (summary.status === "insufficient_data") {
    return (
      <Alert>
        <AlertTitle>Not enough data for a summary</AlertTitle>
        <AlertDescription>
          {summary.message} (baseline readings: {summary.baseline_count}, post readings: {summary.post_count})
        </AlertDescription>
      </Alert>
    )
  }

  const cards = [
    { title: "Baseline daily use", value: `${fmt(summary.baseline_daily)} m³`, note: `${summary.baseline_count} readings` },
    { title: "Post-automation daily use", value: `${fmt(summary.post_daily)} m³`, note: `${summary.post_count} readings` },
    { title: "Reduction", value: `${fmt(summary.reduction_percent)} %` },
    { title: "Water saved", value: `${fmt(summary.water_saved_m3, 0)} m³` },
    { title: "Credits earned", value: fmt(summary.credits, 0), note: "1 credit = 1,000 m³" },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader><CardTitle className="text-sm text-muted-foreground">{card.title}</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{card.value}</p>
            {card.note && <p className="text-xs text-muted-foreground">{card.note}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
