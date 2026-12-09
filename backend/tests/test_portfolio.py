from pathlib import Path

SAMPLE = Path(__file__).parent / "green_acres_readings.csv"


def test_empty_portfolio(client):
    body = client.get("/portfolio").json()
    assert body == {"farms": [], "total_farms": 0, "total_water_saved_m3": 0, "total_credits": 0, "total_flagged": 0}


def test_portfolio_totals_and_trend(client, farm_id):
    with SAMPLE.open("rb") as f:
        client.post(f"/farms/{farm_id}/readings/upload", files={"file": ("d.csv", f, "text/csv")})
    client.post("/farms", json={"name": "Empty Farm", "owner_name": "A", "area_hectares": 1, "crop": "wheat",
                                "irrigation_type": "flood", "automation_installed_on": "2026-09-01"})
    body = client.get("/portfolio").json()
    assert body["total_farms"] == 2
    assert body["total_credits"] == 2
    assert body["total_water_saved_m3"] == 2252.2
    assert body["total_flagged"] == 2
    green = next(f for f in body["farms"] if f["farm"]["name"] == "Green Acres")
    assert green["reading_count"] == 122 and len(green["trend"]) == 120  # flagged days left out
    empty = next(f for f in body["farms"] if f["farm"]["name"] == "Empty Farm")
    assert empty["summary"]["status"] == "insufficient_data"


def test_portfolio_crop_filter(client, farm_id):
    assert client.get("/portfolio?crop=WHEAT").json()["total_farms"] == 0
    assert client.get("/portfolio?crop=sugarcane").json()["total_farms"] == 1
