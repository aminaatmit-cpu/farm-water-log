from pathlib import Path

SAMPLE_CSV = Path(__file__).parent / "green_acres_readings.csv"


def add(client, farm_id, day, volume):
    return client.post(f"/farms/{farm_id}/readings", json={"reading_date": day, "volume_m3": volume})


def test_negative_volume_rejected(client, farm_id):
    response = add(client, farm_id, "2026-08-01", -5)
    assert response.status_code == 422
    assert "Negative" in response.json()["detail"]


def test_future_date_rejected(client, farm_id):
    response = add(client, farm_id, "2099-01-01", 10)
    assert response.status_code == 422


def test_duplicate_date_returns_409(client, farm_id):
    assert add(client, farm_id, "2026-08-01", 100).status_code == 201
    assert add(client, farm_id, "2026-08-01", 100).status_code == 409


def test_spike_flagged_after_five_readings(client, farm_id):
    for day in range(1, 6):
        add(client, farm_id, f"2026-08-0{day}", 100)
    response = add(client, farm_id, "2026-08-06", 301)
    assert response.json()["is_flagged"] is True
    assert "median 100.0" in response.json()["flag_reason"]


def test_unknown_farm_returns_404(client):
    assert client.get("/farms/999").status_code == 404


def test_invalid_farm_returns_readable_422(client):
    response = client.post("/farms", json={"name": "X", "owner_name": "Y", "area_hectares": 0,
                                           "crop": "wheat", "irrigation_type": "drip",
                                           "automation_installed_on": "2026-09-01"})
    assert response.status_code == 422
    assert "area_hectares" in response.json()["detail"]


def test_sample_csv_end_to_end(client, farm_id):
    with SAMPLE_CSV.open("rb") as f:
        result = client.post(f"/farms/{farm_id}/readings/upload",
                             files={"file": ("green_acres_readings.csv", f, "text/csv")}).json()
    assert result["saved"] == 122
    assert result["flagged"] == 2
    assert len(result["rejected"]) == 4

    summary = client.get(f"/farms/{farm_id}/summary").json()
    assert summary["baseline_count"] == 60
    assert summary["post_count"] == 60
    assert summary["credits"] == 2


def test_evidence_export_contains_summary_and_readings(client, farm_id):
    with SAMPLE_CSV.open("rb") as f:
        client.post(f"/farms/{farm_id}/readings/upload",
                    files={"file": ("green_acres_readings.csv", f, "text/csv")})
    response = client.get(f"/farms/{farm_id}/export.csv")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    body = response.text
    assert "summary,credits,2" in body
    assert "2026-08-20,395.0,csv,baseline,no," in body  # flagged spike is listed but excluded
    assert body.count("\n2026-") == 122


def test_evidence_export_unknown_farm_returns_404(client):
    assert client.get("/farms/999/export.csv").status_code == 404
