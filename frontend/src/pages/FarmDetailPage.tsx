import { Download, Plus } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import ImpactHero from "@/components/readings/ImpactHero"
import TrustPanel from "@/components/readings/TrustPanel"
import RainCheckCard from "@/components/readings/RainCheckCard"
import ReadingsChart from "@/components/readings/ReadingsChart"
import ReadingsTable from "@/components/readings/ReadingsTable"
import SummaryCards from "@/components/readings/SummaryCards"
import { EmptyState, ErrorAlert, LoadingBlock } from "@/components/StatusMessage"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useApi } from "@/lib/useApi"

export default function FarmDetailPage() {
  const farmId = Number(useParams().farmId)
  // One call that loads everything this page needs
  const page = useApi(
    () => Promise.all([api.getFarm(farmId), api.getSummary(farmId), api.listReadings(farmId)]),
    [farmId],
  )

  if (page.loading) return <LoadingBlock />
  if (page.error) return <ErrorAlert message={page.error} />
  if (!page.data) return null
  const [farm, summary, readings] = page.data

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/" className="text-sm text-muted-foreground">← All farms</Link>
          <h1 className="text-2xl font-semibold">{farm.name}</h1>
          <p className="text-muted-foreground">
            {farm.owner_name} · <span className="capitalize">{farm.crop}</span> · {farm.area_hectares} ha ·{" "}
            {farm.irrigation_type} · automation since {farm.automation_installed_on}
          </p>
        </div>
        <div className="flex gap-2">
          {readings.length > 0 && (
            <Button asChild variant="outline">
              <a href={api.evidenceCsvUrl(farm.id)}><Download /> Evidence pack</a>
            </Button>
          )}
          <Button asChild><Link to={`/farms/${farm.id}/add`}><Plus /> Add readings</Link></Button>
        </div>
      </div>

      {summary.status === "ok" && (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <ImpactHero farm={farm} summary={summary} />
          <TrustPanel farm={farm} summary={summary} readings={readings} />
        </div>
      )}

      <SummaryCards summary={summary} />

      {summary.status === "ok" && <div id="rain-check" className="scroll-mt-24"><RainCheckCard farm={farm} /></div>}

      {readings.length === 0 ? (
        <EmptyState text="No readings yet. Use “Add readings” to log one or upload a CSV." />
      ) : (
        <>
          <ReadingsChart
            readings={readings}
            automationDate={farm.automation_installed_on}
            baselineDaily={summary.baseline_daily}
            postDaily={summary.post_daily}
          />
          <ReadingsTable readings={readings} />
        </>
      )}
    </div>
  )
}
