import { api } from "@/lib/api"
import type { Farm } from "@/types"

/** One click to a full example: creates Green Acres and imports the sample meter readings. */
export async function createDemoFarm(): Promise<Farm> {
  const farm = await api.createFarm({
    name: "Green Acres", owner_name: "R. Sharma", area_hectares: 4.5, crop: "sugarcane",
    irrigation_type: "drip", automation_installed_on: "2026-09-01", latitude: 18.52, longitude: 73.86,
  })
  const csv = await fetch("/demo/green_acres_readings.csv").then((r) => r.blob())
  await api.uploadCsv(farm.id, new File([csv], "green_acres_readings.csv", { type: "text/csv" }))
  return farm
}
