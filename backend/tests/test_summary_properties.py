"""Property-based tests: Hypothesis generates hundreds of random reading sets and checks rules
that must hold for every one of them, not just for the examples we thought of."""
from datetime import date, timedelta

from hypothesis import given, settings
from hypothesis import strategies as st

from app.models import MeterReading
from app.services.summary import M3_PER_CREDIT, compute_summary

AUTOMATION = date(2026, 9, 1)
volumes = st.floats(min_value=0, max_value=10_000, allow_nan=False, allow_infinity=False)


def build(before: list[float], after: list[float]) -> list[MeterReading]:
    def r(day: date, v: float) -> MeterReading:
        return MeterReading(reading_date=day, volume_m3=v, is_flagged=False)
    return [r(AUTOMATION - timedelta(days=i + 1), v) for i, v in enumerate(before)] + [
        r(AUTOMATION + timedelta(days=i), v) for i, v in enumerate(after)
    ]


periods = st.tuples(st.lists(volumes, min_size=1, max_size=40), st.lists(volumes, min_size=1, max_size=40))


@settings(max_examples=200, deadline=None)
@given(periods)
def test_saving_and_credits_are_never_negative(data):
    result = compute_summary(AUTOMATION, build(*data))
    assert result["water_saved_m3"] >= 0
    assert result["credits"] >= 0


@settings(max_examples=200, deadline=None)
@given(periods)
def test_credits_never_exceed_the_water_saved(data):
    result = compute_summary(AUTOMATION, build(*data))
    assert result["credits"] * M3_PER_CREDIT <= result["water_saved_m3"] + 0.01


@settings(max_examples=200, deadline=None)
@given(periods)
def test_counts_add_up_to_all_readings(data):
    before, after = data
    result = compute_summary(AUTOMATION, build(before, after))
    assert result["baseline_count"] == len(before)
    assert result["post_count"] == len(after)


@settings(max_examples=50, deadline=None)
@given(st.tuples(st.lists(volumes.filter(lambda v: v > 1), min_size=2, max_size=30),
                 st.lists(volumes, min_size=2, max_size=30)))
def test_confidence_range_brackets_the_reduction(data):
    result = compute_summary(AUTOMATION, build(*data))
    assert result["reduction_ci_low"] - 0.01 <= result["reduction_percent"] <= result["reduction_ci_high"] + 0.01


@settings(max_examples=100, deadline=None)
@given(periods)
def test_order_of_readings_does_not_change_the_result(data):
    readings = build(*data)
    assert compute_summary(AUTOMATION, readings) == compute_summary(AUTOMATION, list(reversed(readings)))
