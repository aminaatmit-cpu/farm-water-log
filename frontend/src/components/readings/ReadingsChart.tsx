import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import type { Reading } from "@/types"

const NORMAL_COLOR = "#16a34a" // green
const FLAGGED_COLOR = "#dc2626" // red

const chartConfig = {
  volume_m3: { label: "Volume (m³)", color: NORMAL_COLOR },
} satisfies ChartConfig

interface Props {
  readings: Reading[]
  automationDate: string
}

export default function ReadingsChart({ readings, automationDate }: Props) {
  // The reference line needs an x value that exists on the axis: use the first reading on/after the date
  const markerDate = readings.find((r) => r.reading_date >= automationDate)?.reading_date

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily water use</CardTitle>
        <p className="flex gap-4 text-sm text-muted-foreground">
          <span><span className="mr-1 inline-block size-3 rounded-sm" style={{ background: NORMAL_COLOR }} />Normal</span>
          <span><span className="mr-1 inline-block size-3 rounded-sm" style={{ background: FLAGGED_COLOR }} />Flagged</span>
          <span>Dashed line = automation installed ({automationDate})</span>
        </p>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-80 w-full">
          <BarChart data={readings}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="reading_date" tickLine={false} minTickGap={24} tickFormatter={(d: string) => d.slice(5)} />
            <YAxis unit=" m³" width={70} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="volume_m3">
              {readings.map((r) => (
                <Cell key={r.id} fill={r.is_flagged ? FLAGGED_COLOR : NORMAL_COLOR} />
              ))}
            </Bar>
            {markerDate && (
              <ReferenceLine x={markerDate} stroke="#111827" strokeDasharray="6 4" strokeWidth={2}
                             label={{ value: "Automation", position: "insideTopRight" }} />
            )}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
