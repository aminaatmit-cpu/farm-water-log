import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { ErrorAlert } from "@/components/StatusMessage"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api } from "@/lib/api"
import type { Reading } from "@/types"

export default function SingleReadingForm({ farmId }: { farmId: number }) {
  const [date, setDate] = useState("")
  const [volume, setVolume] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<Reading | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaved(null)
    if (!date || volume === "") return setError("Date and volume are both required")
    if (Number(volume) < 0) return setError("Volume cannot be negative")
    setSaving(true)
    setError(null)
    try {
      const reading = await api.addReading(farmId, { reading_date: date, volume_m3: Number(volume) })
      setSaved(reading)
      toast.success(`Saved ${reading.volume_m3} m³ for ${reading.reading_date}`)
      setVolume("")
    } catch (e) {
      setError((e as Error).message) // e.g. "Duplicate date 2026-07-01" from the API
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle>Single reading</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className="space-y-1">
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="volume">Volume (m³)</Label>
            <Input id="volume" type="number" step="any" min="0" value={volume}
                   onChange={(e) => setVolume(e.target.value)} />
          </div>
          {error && <ErrorAlert message={error} />}
          {saved && (
            <Alert className={saved.is_flagged ? "bg-pastel-peach" : "bg-pastel-mint"}>
              <AlertDescription>
                Saved {saved.volume_m3} m³ for {saved.reading_date}.
                {saved.is_flagged && ` Flagged: ${saved.flag_reason}`}
              </AlertDescription>
            </Alert>
          )}
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save reading"}</Button>
        </form>
      </CardContent>
    </Card>
  )
}
