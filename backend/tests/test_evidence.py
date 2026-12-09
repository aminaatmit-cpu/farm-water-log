from pathlib import Path

SAMPLE = Path(__file__).parent / "green_acres_readings.csv"


def export(client, farm_id) -> str:
    with SAMPLE.open("rb") as f:
        client.post(f"/farms/{farm_id}/readings/upload", files={"file": ("data.csv", f, "text/csv")})
    return client.get(f"/farms/{farm_id}/export.csv").text


def verify(client, text: str):
    return client.post("/evidence/verify", files={"file": ("pack.csv", text.encode(), "text/csv")}).json()


def test_untouched_export_verifies(client, farm_id):
    result = verify(client, export(client, farm_id))
    assert result["valid"] is True
    assert result["farm_name"] == "Green Acres"


def test_changing_one_reading_is_detected(client, farm_id):
    text = export(client, farm_id)
    tampered = text.replace("2026-09-01,", "2026-09-01,1", 1)
    assert tampered != text
    assert verify(client, tampered)["valid"] is False


def test_changing_the_credits_is_detected(client, farm_id):
    text = export(client, farm_id)
    tampered = text.replace("summary,credits,2", "summary,credits,20")
    assert tampered != text
    assert verify(client, tampered)["valid"] is False


def test_windows_line_endings_still_verify(client, farm_id):
    assert verify(client, export(client, farm_id).replace("\n", "\r\n"))["valid"] is True


def test_file_without_signature_is_rejected(client):
    result = verify(client, "reading_date,volume_m3\n2026-08-01,100\n")
    assert result["valid"] is False
    assert "No signature" in result["reason"]


def test_forged_signature_is_rejected(client, farm_id):
    text = export(client, farm_id)
    body, _, _ = text.rstrip("\n").rpartition("\n")
    assert verify(client, body + "\nsignature,hmac-sha256," + "0" * 64 + "\n")["valid"] is False
