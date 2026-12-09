import { useState } from "react"
import { CloudRain, Loader2 } from "lucide-react"
import { ErrorAlert } from "@/components/StatusMessage"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import type { Farm, RainCheck } from "@/types"

const pct = (n: number) => `${n.toLocaleString(undefined, { maximumFractionDigits: 1 })} %`

/** "Was it the automation, or just the weather?" Runs on demand, so the page still works offline. */
export default function RainCheckCard({ farm }: { farm: Farm }) {
  const [result, setResult] = useState<RainCheck | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const hasLocation = farm.latitude !== null && farm.longitude !== null

  async function run() {
    setLoading(true)
    setError(null)
    try {
      setResult(await api.getRainCheck(farm.id))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="border-none bg-pastel-sky">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2"><CloudRain className="size-5 text-primary" /> Rain check</CardTitle>
          <p className="text-sm text-muted-foreground">Was it the automation, or did it just rain more? Uses real daily rainfall for this farm.</p>
        </div>
        {hasLocation && (
          <Button onClick={run} disabled={loading} variant="outline">
            {loading && <Loader2 className="animate-spin" />} {result ? "Run again" : "Run rain check"}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {!hasLocation && (
          <p className="text-sm text-muted-foreground">Add the farm's latitude and longitude to run the rain check.</p>
        )}
        {error && <ErrorAlert message={error} />}
        {result && (
          <div className="space-y-3 animate-in fade-in slide-in-from-bottom-1">
            <p className="font-medium">{result.verdict}</p>
            <div className="grid grid-cols-2 gap-2 text-center md:grid-cols-4">
              <Stat label="Rain before" value={`${result.baseline_rain_mm_per_day} mm/day`} />
              <Stat label="Rain after" value={`${result.post_rain_mm_per_day} mm/day`} />
              <Stat label="Plain reduction" value={pct(result.plain_reduction_percent)} />
              <Stat label="Rain-adjusted" value={pct(result.adjusted_reduction_percent)} strong />
            </div>
            <p className="text-xs text-muted-foreground">
              Method: a line fitted on the baseline days gives {result.m3_per_mm_rain} m³ per mm of rain
              {result.rain_effect_used ? "" : " (ignored, because more rain never means more irrigation)"}. Without automation, the
              farm would have used about {result.expected_post_daily} m³/day after the install, given that period's rain. It
              actually used {result.actual_post_daily}. {result.days_matched} days matched. Rainfall: Open-Meteo.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`rounded-lg p-3 ${strong ? "bg-pastel-mint" : "bg-card/70"}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  )
}
