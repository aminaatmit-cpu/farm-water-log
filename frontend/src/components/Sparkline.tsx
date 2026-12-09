interface Props {
  points: { date: string; volume_m3: number }[]
  splitDate: string // automation date: before = sky, after = mint
  className?: string
}

const W = 240
const H = 48

/** A tiny before/after trend line. Plain SVG: no chart library needed for 120 points. */
export default function Sparkline({ points, splitDate, className }: Props) {
  if (points.length < 2) return <div className={className} style={{ height: H }} />
  const max = Math.max(...points.map((p) => p.volume_m3)) || 1
  const x = (i: number) => (i / (points.length - 1)) * W
  const y = (v: number) => H - 4 - (v / max) * (H - 8)
  const path = (from: number, to: number) =>
    points.slice(from, to).map((p, i) => `${i ? "L" : "M"}${x(from + i).toFixed(1)},${y(p.volume_m3).toFixed(1)}`).join("")

  const split = points.findIndex((p) => p.date >= splitDate)
  const cut = split === -1 ? points.length : split

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className} role="img"
         aria-label="Daily water use trend, before and after automation">
      {cut > 0 && <path d={path(0, Math.min(cut + 1, points.length))} fill="none" stroke="var(--chart-2)" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
      {cut < points.length && <path d={path(cut, points.length)} fill="none" stroke="var(--chart-1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
      {cut > 0 && cut < points.length && (
        <line x1={x(cut)} x2={x(cut)} y1="0" y2={H} stroke="currentColor" strokeDasharray="3 3" opacity="0.35" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  )
}
