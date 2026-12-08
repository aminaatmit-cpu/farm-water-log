from datetime import date

from app.models import MeterReading
from app.services.summary import compute_summary

AUTOMATION = date(2026, 9, 1)


def reading(day: str, volume: float, flagged: bool = False) -> MeterReading:
    return MeterReading(reading_date=date.fromisoformat(day), volume_m3=volume, is_flagged=flagged)


def test_worked_example_from_brief():
    readings = [
        reading("2026-08-01", 100), reading("2026-08-02", 110), reading("2026-08-03", 90),
        reading("2026-09-01", 70), reading("2026-09-02", 80),
    ]
    result = compute_summary(AUTOMATION, readings)
    assert result["baseline_daily"] == 100
    assert result["post_daily"] == 75
    assert result["reduction_percent"] == 25
    assert result["water_saved_m3"] == 50
    assert result["credits"] == 0


def test_flagged_readings_are_ignored():
    readings = [reading("2026-08-01", 100), reading("2026-08-02", 999, flagged=True), reading("2026-09-01", 60)]
    result = compute_summary(AUTOMATION, readings)
    assert result["baseline_daily"] == 100
    assert result["baseline_count"] == 1


def test_insufficient_data_when_a_period_is_empty():
    result = compute_summary(AUTOMATION, [reading("2026-08-01", 100)])
    assert result["status"] == "insufficient_data"
    assert result["post_count"] == 0


def test_saving_never_negative():
    result = compute_summary(AUTOMATION, [reading("2026-08-01", 50), reading("2026-09-01", 80)])
    assert result["water_saved_m3"] == 0
