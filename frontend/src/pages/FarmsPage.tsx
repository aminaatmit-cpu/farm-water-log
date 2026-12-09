import { useState } from "react"
import { AlertTriangle, Award, Loader2, Sparkles, Sprout, Tractor, Waves, type LucideIcon } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import AddFarmDialog from "@/components/farms/AddFarmDialog"
import FarmCard from "@/components/farms/FarmCard"
import { ErrorAlert } from "@/components/StatusMessage"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { createDemoFarm } from "@/lib/demo"
import { useApi } from "@/lib/useApi"
import { useCountUp } from "@/lib/useCountUp"

const ALL = "all"
const CROPS = ["wheat", "sugarcane", "rice", "cotton", "maize"]

export default function FarmsPage() {
  const [crop, setCrop] = useState(ALL)
  const navigate = useNavigate()
  const portfolio = useApi(() => api.getPortfolio(crop === ALL ? undefined : crop), [crop])
  const data = portfolio.data

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Your farms</h1>
          <p className="text-sm text-muted-foreground">Water use before and after automation, and the credits it earned.</p>
        </div>
        <div className="flex gap-2">
          <Select value={crop} onValueChange={setCrop}>
            <SelectTrigger className="w-40" aria-label="Filter by crop"><SelectValue placeholder="Filter by crop" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All crops</SelectItem>
              {CROPS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <AddFarmDialog onCreated={portfolio.reload} />
        </div>
      </div>

      {portfolio.error && <ErrorAlert message={portfolio.error} />}

      {!data && portfolio.loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-52 rounded-2xl" />)}
        </div>
      )}

      {data && data.total_farms > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi icon={Tractor} label="Farms" value={data.total_farms} tint="bg-pastel-lavender" />
            <Kpi icon={Waves} label="Water saved" value={data.total_water_saved_m3} unit=" m³" tint="bg-pastel-sky" />
            <Kpi icon={Award} label="Credits earned" value={data.total_credits} tint="bg-pastel-pink" />
            <Kpi icon={AlertTriangle} label="Unusual days flagged" value={data.total_flagged} tint="bg-pastel-peach" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.farms.map((item) => <FarmCard key={item.farm.id} item={item} />)}
          </div>
        </>
      )}

      {data && data.total_farms === 0 && (
        crop === ALL
          ? <Welcome onDemo={(id) => navigate(`/farms/${id}`)} />
          : <p className="rounded-2xl border-2 border-dashed p-10 text-center text-muted-foreground">No <span className="capitalize">{crop}</span> farms yet.</p>
      )}
    </div>
  )
}

function Kpi({ icon: Icon, label, value, unit = "", tint }: { icon: LucideIcon; label: string; value: number; unit?: string; tint: string }) {
  const shown = useCountUp(value)
  return (
    <div className={`rounded-2xl p-4 ${tint}`}>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Icon className="size-4 text-primary" />{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{Math.round(shown).toLocaleString()}{unit}</p>
    </div>
  )
}

/** First-run screen: explain the app in one line and offer a one-click example. */
function Welcome({ onDemo }: { onDemo: (farmId: number) => void }) {
  const [busy, setBusy] = useState(false)

  async function demo() {
    setBusy(true)
    try {
      const farm = await createDemoFarm()
      toast.success("Demo farm ready", { description: "Green Acres, with 4 months of meter readings" })
      onDemo(farm.id)
    } catch (e) {
      toast.error((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-gradient-to-br from-pastel-lavender via-pastel-sky to-pastel-mint px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-card shadow-sm"><Sprout className="size-7 text-primary" /></span>
      <div className="max-w-md space-y-1">
        <h2 className="text-xl font-semibold">Prove the water your farms save</h2>
        <p className="text-sm text-muted-foreground">
          Add a farm and its daily meter readings. You'll see how much less water it uses since automation,
          the credits that earns, and the evidence behind every number.
        </p>
      </div>
      <p className="text-sm text-muted-foreground">Use <span className="font-medium text-foreground">Add farm</span> above, or</p>
      <Button variant="outline" onClick={demo} disabled={busy} className="bg-card">
        {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} Try a demo farm
      </Button>
    </div>
  )
}
