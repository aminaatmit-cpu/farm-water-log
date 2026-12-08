"""Baseline, savings and credits for one farm. Pure function: no database, easy to test."""
import math
from collections.abc import Iterable
from datetime import date

from ..models import MeterReading

M3_PER_CREDIT = 1000


def compute_summary(automation_date: date, readings: Iterable[MeterReading]) -> dict:
    usable = [r for r in readings if not r.is_flagged]
    baseline = [r.volume_m3 for r in usable if r.reading_date < automation_date]
    post = [r.volume_m3 for r in usable if r.reading_date >= automation_date]

    if not baseline or not post:
        return {
            "status": "insufficient_data",
            "baseline_count": len(baseline),
            "post_count": len(post),
            "message": "Need at least one unflagged reading before and after the automation date.",
        }

    baseline_daily = sum(baseline) / len(baseline)
    post_daily = sum(post) / len(post)
    water_saved_m3 = max(0.0, sum(baseline_daily - volume for volume in post))
    reduction_percent = (baseline_daily - post_daily) / baseline_daily * 100 if baseline_daily else 0.0

    return {
        "status": "ok",
        "baseline_count": len(baseline),
        "post_count": len(post),
        "baseline_daily": round(baseline_daily, 2),
        "post_daily": round(post_daily, 2),
        "reduction_percent": round(reduction_percent, 2),
        "water_saved_m3": round(water_saved_m3, 2),
        "credits": math.floor(water_saved_m3 / M3_PER_CREDIT),
    }
