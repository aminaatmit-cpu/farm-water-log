import { useState, type FormEvent } from "react"
import { ShieldAlert, ShieldCheck } from "lucide-react"
import FileDropZone from "@/components/FileDropZone"
import { ErrorAlert } from "@/components/StatusMessage"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import type { VerifyResult } from "@/types"

export default function VerifyPage() {
  const [file, setFile] = useState<File | null>(null)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<VerifyResult | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) return setError("Choose an evidence pack first")
    setChecking(true)
    setError(null)
    setResult(null)
    try {
      setResult(await api.verifyEvidence(file))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Verify an evidence pack</h1>
        <p className="text-sm text-muted-foreground">
          Every evidence pack is signed when it is exported. Drop one here to check that no reading,
          total or credit has been changed since.
        </p>
      </div>
      <Card>
        <CardHeader><CardTitle>Evidence pack</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <FileDropZone file={file} onFile={(f) => (setFile(f), setResult(null))} hint="The farm-…-evidence.csv you downloaded" />
            <Button type="submit" className="w-full" disabled={checking}>{checking ? "Checking…" : "Verify"}</Button>
          </form>
        </CardContent>
      </Card>
      {error && <ErrorAlert message={error} />}
      {result && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl p-4 animate-in fade-in zoom-in-95 ${result.valid ? "bg-pastel-mint" : "bg-pastel-pink"}`}
        >
          {result.valid ? <ShieldCheck className="size-8 shrink-0 text-emerald-700 dark:text-emerald-300" /> : <ShieldAlert className="size-8 shrink-0 text-rose-700 dark:text-rose-300" />}
          <div>
            <p className="text-lg font-semibold">{result.valid ? "Authentic" : "Not authentic"}</p>
            {result.farm_name && <p className="text-sm">Farm: {result.farm_name}</p>}
            <p className="text-sm text-muted-foreground">{result.reason}</p>
          </div>
        </div>
      )}
    </div>
  )
}
