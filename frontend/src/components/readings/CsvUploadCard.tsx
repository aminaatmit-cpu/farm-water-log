import { useState, type FormEvent } from "react"
import { ErrorAlert } from "@/components/StatusMessage"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import type { UploadResult } from "@/types"

export default function CsvUploadCard({ farmId }: { farmId: number }) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<UploadResult | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) return setError("Choose a CSV file first")
    setUploading(true)
    setError(null)
    setResult(null)
    try {
      setResult(await api.uploadCsv(farmId, file))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload CSV</CardTitle>
        <p className="text-sm text-muted-foreground">Columns: reading_date,volume_m3</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <Button type="submit" disabled={uploading}>{uploading ? "Uploading…" : "Upload"}</Button>
        </form>
        {error && <ErrorAlert message={error} />}
        {result && (
          <div className="space-y-3">
            <div className="flex gap-6">
              <p><span className="text-2xl font-semibold">{result.saved}</span> saved</p>
              <p><span className="text-2xl font-semibold text-amber-600">{result.flagged}</span> flagged</p>
              <p><span className="text-2xl font-semibold text-destructive">{result.rejected.length}</span> rejected</p>
            </div>
            {result.rejected.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Row</TableHead><TableHead>Reason</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {result.rejected.map((r) => (
                    <TableRow key={r.row}><TableCell>{r.row}</TableCell><TableCell>{r.reason}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
