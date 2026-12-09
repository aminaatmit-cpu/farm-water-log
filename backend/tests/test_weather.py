"""Rain check maths. No network: rainfall is passed in directly."""
from datetime import date, timedelta

import pytest
from fastapi import HTTPException

from app.models import Farm, MeterReading
from app.services.weather import build_rain_check, fit_line, rain_adjusted

AUTOMATION = date(2026, 9, 1)


def test_fit_line_recovers_a_known_line():
    a, b = fit_line([0, 10, 20], [120, 100, 80])
    assert a == pytest.approx(120) and b == pytest.approx(-2)


def test_fit_line_with_constant_rain_has_no_slope():
    assert fit_line([5, 5, 5], [90, 100, 110]) == (100, 0.0)


def test_saving_disappears_when_rain_explains_it():
    # Use falls 2 m³ per mm of rain. After "automation" it simply rained 20 mm/day more.
    baseline = [(rain, 120 - 2 * rain) for rain in (0, 5, 10, 15, 20)]
    post = [(rain + 20, 120 - 2 * (rain + 20)) for rain in (0, 5, 10, 15, 20)]
    result = rain_adjusted(baseline, post)
    assert result["rain_effect_used"] is True
    assert result["adjusted_reduction_percent"] == pytest.approx(0, abs=0.01)
    assert result["adjusted_water_saved_m3"] == 0


def test_saving_grows_when_the_post_period_was_drier():
    baseline = [(rain, 120 - 2 * rain) for rain in (10, 20, 30)]  # rainy baseline, ~80 m³/day
    post = [(0, 84), (0, 84), (0, 84)]  # dry after; without automation it would be 120
    result = rain_adjusted(baseline, post)
    assert result["expected_post_daily"] == pytest.approx(120)
    assert result["adjusted_reduction_percent"] == pytest.approx(30)


def test_rain_that_increases_use_is_ignored():
    baseline = [(0, 100), (10, 110), (20, 120)]  # nonsense slope: more rain, more irrigation
    result = rain_adjusted(baseline, [(30, 80)])
    assert result["rain_effect_used"] is False
    assert result["expected_post_daily"] == 110


def make_farm(lat=18.52, lon=73.86) -> Farm:
    farm = Farm(name="Green Acres", owner_name="R", area_hectares=1, crop="cane", irrigation_type="drip",
                automation_installed_on=AUTOMATION, latitude=lat, longitude=lon)
    farm.readings = [
        MeterReading(reading_date=AUTOMATION + timedelta(days=d), volume_m3=v, is_flagged=False)
        for d, v in [(-3, 100), (-2, 100), (-1, 100), (0, 70), (1, 70)]
    ]
    return farm


def test_build_rain_check_joins_readings_with_rain():
    farm = make_farm()
    rain = {r.reading_date: 0.0 for r in farm.readings}
    result = build_rain_check(farm, fetch=lambda *_: rain)
    assert result["days_matched"] == 5
    assert result["plain_reduction_percent"] == 30
    assert result["adjusted_reduction_percent"] == 30
    assert "does not explain" in result["verdict"]


def test_build_rain_check_needs_a_location():
    with pytest.raises(HTTPException) as err:
        build_rain_check(make_farm(lat=None, lon=None), fetch=lambda *_: {})
    assert err.value.status_code == 400


def test_rain_check_endpoint_asks_for_location(client, farm_id):
    response = client.get(f"/farms/{farm_id}/rain-check")
    assert response.status_code == 400
    assert "latitude" in response.json()["detail"]


def test_farm_location_is_validated(client):
    response = client.post("/farms", json={
        "name": "X", "owner_name": "Y", "area_hectares": 1, "crop": "c", "irrigation_type": "drip",
        "automation_installed_on": "2026-09-01", "latitude": 123,
    })
    assert response.status_code == 422
