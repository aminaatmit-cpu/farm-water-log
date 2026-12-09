"""Rain check: was the saving the automation, or just the weather?

Method (a weather-normalised baseline, as used to verify energy savings):
1. On the baseline days, fit a straight line: volume = a + b * rain_mm.
2. For each post-automation day, predict what the farm would have used *without* automation,
   given that day's real rain.
3. Rain-adjusted saving = predicted - actual. If rain explains the drop, this shrinks.
The maths is a pure function (unit-tested); fetching the rainfall is separate.
"""
import json
import urllib.error
import urllib.request
from collections.abc import Sequence
from datetime import date
from functools import lru_cache

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"


class WeatherUnavailable(Exception):
    pass


def fit_line(xs: Sequence[float], ys: Sequence[float]) -> tuple[float, float]:
    """Least-squares line y = a + b*x. If x never varies, the slope is 0 (rain tells us nothing)."""
    n = len(xs)
    mean_x, mean_y = sum(xs) / n, sum(ys) / n
    var_x = sum((x - mean_x) ** 2 for x in xs)
    if var_x == 0:
        return mean_y, 0.0
    b = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys)) / var_x
    return mean_y - b * mean_x, b


def rain_adjusted(baseline: Sequence[tuple[float, float]], post: Sequence[tuple[float, float]]) -> dict:
    """baseline/post: (rain_mm, volume_m3) per day. Returns the rain-adjusted comparison."""
    a, b = fit_line([r for r, _ in baseline], [v for _, v in baseline])
    # More rain should never mean *more* irrigation. A positive slope is noise, so ignore it.
    rain_used = b < 0
    if not rain_used:
        a, b = sum(v for _, v in baseline) / len(baseline), 0.0

    expected = [max(0.0, a + b * rain) for rain, _ in post]
    actual = [v for _, v in post]
    expected_daily = sum(expected) / len(expected)
    actual_daily = sum(actual) / len(actual)
    adjusted_reduction = (expected_daily - actual_daily) / expected_daily * 100 if expected_daily else 0.0

    return {
        "baseline_rain_mm_per_day": round(sum(r for r, _ in baseline) / len(baseline), 2),
        "post_rain_mm_per_day": round(sum(r for r, _ in post) / len(post), 2),
        "m3_per_mm_rain": round(b, 3),
        "rain_effect_used": rain_used,
        "expected_post_daily": round(expected_daily, 2),
        "actual_post_daily": round(actual_daily, 2),
        "adjusted_reduction_percent": round(adjusted_reduction, 2),
        "adjusted_water_saved_m3": round(max(0.0, sum(expected) - sum(actual)), 2),
    }


@lru_cache(maxsize=128)  # past weather never changes, so a cache is safe
def fetch_daily_rain(latitude: float, longitude: float, start: date, end: date) -> dict[date, float]:
    query = (
        f"?latitude={latitude}&longitude={longitude}&start_date={start}&end_date={end}"
        "&daily=precipitation_sum&timezone=auto"
    )
    try:
        with urllib.request.urlopen(ARCHIVE_URL + query, timeout=10) as response:
            daily = json.load(response)["daily"]
    except (urllib.error.URLError, TimeoutError, KeyError, ValueError):
        raise WeatherUnavailable("Could not get rainfall data from Open-Meteo. Try again later.") from None
    return {
        date.fromisoformat(day): mm
        for day, mm in zip(daily["time"], daily["precipitation_sum"])
        if mm is not None
    }


def _verdict(plain: float, adjusted: float) -> str:
    if adjusted <= 0:
        return "After allowing for rain there is no saving left: the drop looks like weather, not automation."
    if adjusted < plain - 2:
        return f"Rain explains part of the drop. {adjusted:.1f}% of the {plain:.1f}% saving holds after adjusting for rain."
    if adjusted > plain + 2:
        return f"The period after automation was drier, so the real saving is larger: {adjusted:.1f}% after adjusting for rain (vs {plain:.1f}%)."
    return f"Rain does not explain the saving: it is about {adjusted:.1f}% with or without the rain adjustment."


def build_rain_check(farm, fetch=None) -> dict:
    """Join each usable reading with that day's rain, then compare. `fetch` is injectable for tests."""
    from fastapi import HTTPException

    from .summary import compute_summary

    if farm.latitude is None or farm.longitude is None:
        raise HTTPException(status_code=400, detail="Add the farm's latitude and longitude to run the rain check.")
    summary = compute_summary(farm.automation_installed_on, farm.readings)
    if summary["status"] != "ok":
        raise HTTPException(status_code=400, detail="Need readings before and after automation to run the rain check.")

    usable = [r for r in farm.readings if not r.is_flagged]
    start, end = min(r.reading_date for r in usable), max(r.reading_date for r in usable)
    rain = (fetch or fetch_daily_rain)(farm.latitude, farm.longitude, start, end)

    baseline, post = [], []
    for r in usable:
        if r.reading_date in rain:
            period = baseline if r.reading_date < farm.automation_installed_on else post
            period.append((rain[r.reading_date], r.volume_m3))
    if not baseline or not post:
        raise HTTPException(status_code=400, detail="No rainfall data for these dates yet (the archive lags a few days).")

    result = rain_adjusted(baseline, post)
    plain = summary["reduction_percent"]
    return {
        **result,
        "plain_reduction_percent": plain,
        "days_matched": len(baseline) + len(post),
        "verdict": _verdict(plain, result["adjusted_reduction_percent"]),
    }
