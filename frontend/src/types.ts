export type IrrigationType = "flood" | "drip" | "sprinkler"

export interface Farm {
  id: number
  name: string
  owner_name: string
  area_hectares: number
  crop: string
  irrigation_type: IrrigationType
  automation_installed_on: string // "YYYY-MM-DD"
  latitude: number | null
  longitude: number | null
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

export interface RainCheck {
  plain_reduction_percent: number
  baseline_rain_mm_per_day: number
  post_rain_mm_per_day: number
  m3_per_mm_rain: number
  rain_effect_used: boolean
  expected_post_daily: number
  actual_post_daily: number
  adjusted_reduction_percent: number
  adjusted_water_saved_m3: number
  days_matched: number
  verdict: string
}

export interface PortfolioFarm {
  farm: Farm
  summary: Summary
  reading_count: number
  flagged_count: number
  trend: { date: string; volume_m3: number }[]
}

export interface Portfolio {
  farms: PortfolioFarm[]
  total_farms: number
  total_water_saved_m3: number
  total_credits: number
  total_flagged: number
}
