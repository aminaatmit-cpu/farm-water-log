from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

IrrigationType = Literal["flood", "drip", "sprinkler"]
ReadingSource = Literal["manual", "csv"]


class FarmCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    owner_name: str = Field(min_length=1, max_length=100)
    area_hectares: float = Field(gt=0)
    crop: str = Field(min_length=1, max_length=50)
    irrigation_type: IrrigationType
    automation_installed_on: date
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class FarmUpdate(BaseModel):
    """PATCH body: every field optional, same rules when present."""

    name: str | None = Field(default=None, min_length=1, max_length=100)
    owner_name: str | None = Field(default=None, min_length=1, max_length=100)
    area_hectares: float | None = Field(default=None, gt=0)
    crop: str | None = Field(default=None, min_length=1, max_length=50)
    irrigation_type: IrrigationType | None = None
    automation_installed_on: date | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class FarmOut(FarmCreate):
    model_config = ConfigDict(from_attributes=True)  # build from a SQLAlchemy object
    id: int


class ReadingCreate(BaseModel):
    reading_date: date
    volume_m3: float


class ReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    farm_id: int
    reading_date: date
    volume_m3: float
    source: ReadingSource
    is_flagged: bool
    flag_reason: str | None


class RejectedRow(BaseModel):
    row: int
    reason: str


class UploadResult(BaseModel):
    saved: int
    flagged: int
    rejected: list[RejectedRow]


class Summary(BaseModel):
    status: Literal["ok", "insufficient_data"]
    baseline_count: int
    post_count: int
    baseline_daily: float | None = None
    post_daily: float | None = None
    reduction_percent: float | None = None
    reduction_ci_low: float | None = None  # 95% bootstrap range for reduction_percent
    reduction_ci_high: float | None = None
    water_saved_m3: float | None = None
    credits: int | None = None
    message: str | None = None


class VerifyResult(BaseModel):
    valid: bool
    reason: str
    farm_name: str | None = None


class RainCheck(BaseModel):
    plain_reduction_percent: float
    baseline_rain_mm_per_day: float
    post_rain_mm_per_day: float
    m3_per_mm_rain: float
    rain_effect_used: bool
    expected_post_daily: float
    actual_post_daily: float
    adjusted_reduction_percent: float
    adjusted_water_saved_m3: float
    days_matched: int
    verdict: str


class TrendPoint(BaseModel):
    date: date
    volume_m3: float


class PortfolioFarm(BaseModel):
    farm: FarmOut
    summary: Summary
    reading_count: int
    flagged_count: int
    trend: list[TrendPoint]  # unflagged daily volumes, for the sparkline


class Portfolio(BaseModel):
    farms: list[PortfolioFarm]
    total_farms: int
    total_water_saved_m3: float
    total_credits: int
    total_flagged: int
