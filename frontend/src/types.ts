export type IrrigationType = "flood" | "drip" | "sprinkler"

export interface Farm {
  id: number
  name: string
  owner_name: string
  area_hectares: number
  crop: string
  irrigation_type: IrrigationType
  automation_installed_on: string // "YYYY-MM-DD"
}

export type FarmInput = Omit<Farm, "id">

export interface Reading {
  id: number
  farm_id: number
  reading_date: string
  volume_m3: number
  source: "manual" | "csv"
  is_flagged: boolean
  flag_reason: string | null
}

export interface UploadResult {
  saved: number
  flagged: number
  rejected: { row: number; reason: string }[]
}

export interface Summary {
  status: "ok" | "insufficient_data"
  baseline_count: number
  post_count: number
  baseline_daily: number | null
  post_daily: number | null
  reduction_percent: number | null
  reduction_ci_low: number | null
  reduction_ci_high: number | null
  water_saved_m3: number | null
  credits: number | null
  message: string | null
}

export interface VerifyResult {
  valid: boolean
  reason: string
  farm_name: string | null
}
