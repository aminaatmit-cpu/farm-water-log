import { AlertTriangle, ArrowDownRight, Award, Hourglass } from "lucide-react"
import { Link } from "react-router-dom"
import Sparkline from "@/components/Sparkline"
import { Badge } from "@/components/ui/badge"
import type { PortfolioFarm } from "@/types"

export default function FarmCard({ item }: { item: PortfolioFarm }) {
  const { farm, summary, flagged_count, reading_count, trend } = item
  const ok = summary.status === "ok"

  return (
    <Link
      to={`/farms/${farm.id}`}
      aria-label={`Open ${farm.name}`}
      className="group flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs outline-none transition-all
                 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold group-hover:text-primary">{farm.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {farm.owner_name} · {farm.area_hectares} ha · {farm.irrigation_type}
          </p>
        </div>
        <Badge variant="secondary" className="shrink-0 capitalize">{farm.crop}</Badge>
      </div>

      <Sparkline points={trend} splitDate={farm.automation_installed_on} className="h-12 w-full" />

      {ok ? (
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="flex items-center gap-1 text-2xl font-semibold text-emerald-700 dark:text-emerald-300">
              <ArrowDownRight className="size-5" />
              {summary.reduction_percent!.toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground">less water since {farm.automation_installed_on}</p>
          </div>
          <div className="text-right">
            <p className="flex items-center justify-end gap-1 font-semibold"><Award className="size-4 text-primary" />{summary.credits} credits</p>
            <p className="text-xs text-muted-foreground">{Math.round(summary.water_saved_m3!).toLocaleString()} m³ saved</p>
          </div>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Hourglass className="size-4" />
          {reading_count === 0 ? "No readings yet" : `Needs readings on both sides of ${farm.automation_installed_on}`}
        </p>
      )}

      {flagged_count > 0 && (
        <p className="flex w-fit items-center gap-1.5 rounded-full bg-pastel-peach px-2.5 py-1 text-xs font-medium">
          <AlertTriangle className="size-3.5" /> {flagged_count} unusual {flagged_count === 1 ? "day" : "days"} flagged
        </p>
      )}
    </Link>
  )
}
