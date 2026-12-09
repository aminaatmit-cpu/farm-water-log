import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import type { Reading } from "@/types"

const NORMAL_COLOR = "var(--chart-1)" // mint
const FLAGGED_COLOR = "var(--chart-5)" // rose
const BASELINE_COLOR = "var(--chart-2)" // sky
const POST_COLOR = "var(--chart-4)" // lavender

const chartConfig = {
  volume_m3: { label: "Volume (m³)", color: NORMAL_COLOR },
} satisfies ChartConfig

interface Props {
  readings: Reading[]
  automationDate: string
  baselineDaily: number | null
  postDaily: number | null
}

function LegendSwatch({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      {dashed ? (
        <span className="inline-block w-4 border-t-2 border-dashed" style={{ borderColor: color }} />
      ) : (
        <span className="inline-block size-3 rounded-sm" style={{ background: color }} />
      )}
      {label}
    </span>
  )
}

export default function ReadingsChart({ readings, automationDate, baselineDaily, postDaily }: Props) {
  // The reference line needs an x value that exists on the axis: use the first reading on/after the date
  const markerDate = readings.find((r) => r.reading_date >= automationDate)?.reading_date

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily water use</CardTitle>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <LegendSwatch color={NORMAL_COLOR} label="Normal" />
          <LegendSwatch color={FLAGGED_COLOR} label="Flagged (excluded)" />
          <LegendSwatch color="var(--foreground)" label={`Automation installed (${automationDate})`} dashed />
          {baselineDaily !== null && <LegendSwatch color={BASELINE_COLOR} label="Baseline average" dashed />}
          {postDaily !== null && <LegendSwatch color={POST_COLOR} label="Post-automation average" dashed />}
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-80 w-full">
          <BarChart data={readings}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="reading_date" tickLine={false} minTickGap={24} tickFormatter={(d: string) => d.slice(5)} />
            <YAxis unit=" m³" width={70} />
            <ChartTooltip cursor={{ fill: "var(--pastel-lavender)" }} content={<ChartTooltipContent />} />
            <Bar dataKey="volume_m3" radius={[3, 3, 0, 0]}>
              {readings.map((r) => (
                <Cell key={r.id} fill={r.is_flagged ? FLAGGED_COLOR : NORMAL_COLOR} />
              ))}
            </Bar>
            {baselineDaily !== null && (
              <ReferenceLine y={baselineDaily} stroke={BASELINE_COLOR} strokeDasharray="4 4" strokeWidth={2} />
            )}
            {postDaily !== null && (
              <ReferenceLine y={postDaily} stroke={POST_COLOR} strokeDasharray="4 4" strokeWidth={2} />
            )}
            {markerDate && (
              <ReferenceLine x={markerDate} stroke="var(--foreground)" strokeDasharray="6 4" strokeWidth={2}
                             label={{ value: "Automation", position: "insideTopRight" }} />
            )}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
