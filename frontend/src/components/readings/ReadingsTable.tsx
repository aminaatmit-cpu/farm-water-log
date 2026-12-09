import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Reading } from "@/types"

export default function ReadingsTable({ readings }: { readings: Reading[] }) {
  return (
    <Card>
      <CardHeader><CardTitle>Readings ({readings.length})</CardTitle></CardHeader>
      <CardContent className="max-h-[480px] overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Volume (m³)</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Flag</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {readings.map((r) => (
              <TableRow key={r.id} className={r.is_flagged ? "bg-pastel-pink hover:bg-pastel-pink/70" : undefined}>
                <TableCell>{r.reading_date}</TableCell>
                <TableCell className="text-right">{r.volume_m3.toFixed(1)}</TableCell>
                <TableCell>{r.source}</TableCell>
                <TableCell>
                  {r.is_flagged && (
                    <span className="flex items-center gap-2">
                      <Badge variant="destructive">Flagged</Badge>
                      <span className="text-sm">{r.flag_reason}</span>
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
