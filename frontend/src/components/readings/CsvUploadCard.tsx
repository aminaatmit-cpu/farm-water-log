import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import FileDropZone from "@/components/FileDropZone"
import { ErrorAlert } from "@/components/StatusMessage"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
      const uploaded = await api.uploadCsv(farmId, file)
      setResult(uploaded)
      toast.success(`Imported ${uploaded.saved} readings`, {
        description: `${uploaded.flagged} flagged, ${uploaded.rejected.length} rejected`,
      })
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
          <FileDropZone file={file} onFile={setFile} hint="Columns: reading_date,volume_m3" />
          <Button type="submit" className="w-full" disabled={uploading}>{uploading ? "Uploading…" : "Upload"}</Button>
        </form>
        {error && <ErrorAlert message={error} />}
        {result && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <p className="rounded-lg bg-pastel-mint p-3"><span className="block text-2xl font-semibold">{result.saved}</span>saved</p>
              <p className="rounded-lg bg-pastel-peach p-3"><span className="block text-2xl font-semibold">{result.flagged}</span>flagged</p>
              <p className="rounded-lg bg-pastel-pink p-3"><span className="block text-2xl font-semibold">{result.rejected.length}</span>rejected</p>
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
            <Button asChild variant="outline" className="w-full">
              <Link to={`/farms/${farmId}`}>View farm summary →</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
