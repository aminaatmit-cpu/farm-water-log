"""Baseline, savings and credits for one farm. Pure function: no database, easy to test."""
import math
import random
from collections.abc import Iterable, Sequence
from datetime import date

from ..models import MeterReading

M3_PER_CREDIT = 1000
BOOTSTRAP_ROUNDS = 2000
BOOTSTRAP_SEED = 42  # fixed, so the same readings always give the same range (anyone can re-check it)


def _mean(values: Sequence[float]) -> float:
    return sum(values) / len(values)


def reduction_confidence_interval(
    baseline: Sequence[float], post: Sequence[float], rounds: int = BOOTSTRAP_ROUNDS
) -> tuple[float, float] | None:
    """95% range for the reduction %, by bootstrap: resample each period with replacement many times,
    recompute the reduction each time, and keep the middle 95% of the results.
    Needs at least 2 readings in each period, otherwise there is no spread to measure."""
    if len(baseline) < 2 or len(post) < 2:
        return None
    # Sort first: the range must depend only on the values, not on the order they were stored in.
    baseline, post = sorted(baseline), sorted(post)
    rng = random.Random(BOOTSTRAP_SEED)
    results = []
    for _ in range(rounds):
        b = _mean(rng.choices(baseline, k=len(baseline)))
        p = _mean(rng.choices(post, k=len(post)))
        if b:
            results.append((b - p) / b * 100)
    if not results:
        return None
    results.sort()
    low = results[int(0.025 * (len(results) - 1))]
    high = results[int(0.975 * (len(results) - 1))]
    return round(low, 2), round(high, 2)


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

    baseline_daily = _mean(baseline)
    post_daily = _mean(post)
    water_saved_m3 = max(0.0, sum(baseline_daily - volume for volume in post))
    reduction_percent = (baseline_daily - post_daily) / baseline_daily * 100 if baseline_daily else 0.0
    interval = reduction_confidence_interval(baseline, post)

    return {
        "status": "ok",
        "baseline_count": len(baseline),
        "post_count": len(post),
        "baseline_daily": round(baseline_daily, 2),
        "post_daily": round(post_daily, 2),
        "reduction_percent": round(reduction_percent, 2),
        "reduction_ci_low": interval[0] if interval else None,
        "reduction_ci_high": interval[1] if interval else None,
        "water_saved_m3": round(water_saved_m3, 2),
        "credits": math.floor(water_saved_m3 / M3_PER_CREDIT),
    }
