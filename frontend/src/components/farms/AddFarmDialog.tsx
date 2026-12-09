import { toast } from "sonner"
import { useState, type FormEvent } from "react"
import { ErrorAlert } from "@/components/StatusMessage"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"
import type { FarmInput, IrrigationType } from "@/types"

const EMPTY_FORM = {
  name: "", owner_name: "", area_hectares: "", crop: "",
  irrigation_type: "drip" as IrrigationType, automation_installed_on: "",
  latitude: "", longitude: "",
}
type FormState = typeof EMPTY_FORM

/** Client-side checks; the backend checks the same rules again. */
function validate(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!form.name.trim()) errors.name = "Name is required"
  if (!form.owner_name.trim()) errors.owner_name = "Owner is required"
  if (!(Number(form.area_hectares) > 0)) errors.area_hectares = "Area must be greater than 0"
  if (!form.crop.trim()) errors.crop = "Crop is required"
  if (!form.automation_installed_on) errors.automation_installed_on = "Pick a date"
  // Location is optional (only used for the rain check), but it needs both halves and real ranges
  if ((form.latitude === "") !== (form.longitude === "")) errors.longitude = "Give both latitude and longitude, or neither"
  if (form.latitude !== "" && !(Math.abs(Number(form.latitude)) <= 90)) errors.latitude = "Latitude must be between -90 and 90"
  if (form.longitude !== "" && !(Math.abs(Number(form.longitude)) <= 180)) errors.longitude = "Longitude must be between -180 and 180"
  return errors
}

export default function AddFarmDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const update = (field: keyof FormState, value: string) => setForm({ ...form, [field]: value })

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      // reopening the dialog should not show messages from the last attempt
      setErrors({})
      setServerError(null)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payload: FarmInput = {
      ...form,
      name: form.name.trim(),
      owner_name: form.owner_name.trim(),
      crop: form.crop.trim().toLowerCase(),
      area_hectares: Number(form.area_hectares),
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
    }
    setSaving(true)
    setServerError(null)
    try {
      const farm = await api.createFarm(payload)
      toast.success(`${farm.name} added`)
      setForm(EMPTY_FORM)
      handleOpenChange(false)
      onCreated()
    } catch (e) {
      setServerError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const field = (id: keyof FormState, label: string, type = "text") => (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} step={type === "number" ? "any" : undefined}
             value={form[id]} onChange={(e) => update(id, e.target.value)} />
      {errors[id] && <p className="text-sm text-destructive">{errors[id]}</p>}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild><Button>Add farm</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add farm</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          {field("name", "Farm name")}
          {field("owner_name", "Owner name")}
          {field("area_hectares", "Area (hectares)", "number")}
          {field("crop", "Crop (e.g. wheat, sugarcane)")}
          <div className="space-y-1">
            <Label>Irrigation type</Label>
            <Select value={form.irrigation_type} onValueChange={(v) => update("irrigation_type", v)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="flood">Flood</SelectItem>
                <SelectItem value="drip">Drip</SelectItem>
                <SelectItem value="sprinkler">Sprinkler</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {field("automation_installed_on", "Automation installed on", "date")}
          <div className="grid grid-cols-2 gap-3">
            {field("latitude", "Latitude (optional)", "number")}
            {field("longitude", "Longitude (optional)", "number")}
          </div>
          <p className="-mt-1 text-xs text-muted-foreground">Location lets the app check the saving against real rainfall.</p>
          {serverError && <ErrorAlert message={serverError} />}
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? "Saving…" : "Create farm"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
