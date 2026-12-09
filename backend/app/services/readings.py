"""All reading validation lives here, used by both the single-reading endpoint and CSV upload."""
import csv
import io
import math
import statistics
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Farm, MeterReading

FLAG_MULTIPLIER = 3
MIN_READINGS_FOR_FLAG_CHECK = 5
CSV_HEADER = ["reading_date", "volume_m3"]


class ReadingRejected(Exception):
    """A reading broke a rule and must not be stored."""

    def __init__(self, reason: str, status_code: int = 422):
        super().__init__(reason)
        self.reason = reason
        self.status_code = status_code


def save_reading(db: Session, farm: Farm, reading_date: date, volume_m3: float, source: str) -> MeterReading:
    """Apply the reject rules, then the flag rule, then store the reading."""
    if not math.isfinite(volume_m3):
        raise ReadingRejected(f"Volume must be a number, got {volume_m3}")
    if volume_m3 < 0:
        raise ReadingRejected(f"Negative volume {volume_m3} m³")
    if reading_date > date.today():
        raise ReadingRejected(f"Date {reading_date} is in the future")

    duplicate = db.scalar(
        select(MeterReading.id).where(
            MeterReading.farm_id == farm.id, MeterReading.reading_date == reading_date
        )
    )
    if duplicate is not None:
        raise ReadingRejected(f"Duplicate date {reading_date}", status_code=409)

    flag_reason = _flag_reason(db, farm, volume_m3)
    reading = MeterReading(
        farm_id=farm.id,
        reading_date=reading_date,
        volume_m3=volume_m3,
        source=source,
        is_flagged=flag_reason is not None,
        flag_reason=flag_reason,
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)
    return reading


def _flag_reason(db: Session, farm: Farm, volume_m3: float) -> str | None:
    """Return a reason if the volume is over 3x the median of the farm's stored readings."""
    stored = db.scalars(select(MeterReading.volume_m3).where(MeterReading.farm_id == farm.id)).all()
    if len(stored) < MIN_READINGS_FOR_FLAG_CHECK:
        return None
    median = statistics.median(stored)
    if volume_m3 > FLAG_MULTIPLIER * median:
        return f"Over {FLAG_MULTIPLIER}× farm median ({volume_m3:.1f} m³ vs median {median:.1f} m³)"
    return None


def import_csv(db: Session, farm: Farm, content: bytes) -> dict:
    """Process a CSV row by row: save valid rows, skip and report invalid ones."""
    try:
        text = content.decode("utf-8-sig")  # utf-8-sig also strips Excel's BOM
    except UnicodeDecodeError:
        raise ReadingRejected("File is not a UTF-8 text CSV", status_code=400) from None

    rows = csv.reader(io.StringIO(text))
    header = next(rows, None)
    if header is None or [h.strip().lower() for h in header] != CSV_HEADER:
        raise ReadingRejected("CSV header must be: reading_date,volume_m3", status_code=400)

    saved, flagged, rejected = 0, 0, []
    for row_number, row in enumerate(rows, start=2):  # row 1 is the header
        if not any(cell.strip() for cell in row):
            continue  # ignore blank lines
        try:
            reading_date, volume_m3 = _parse_row(row)
            reading = save_reading(db, farm, reading_date, volume_m3, source="csv")
        except ReadingRejected as error:
            rejected.append({"row": row_number, "reason": error.reason})
            continue
        saved += 1
        if reading.is_flagged:
            flagged += 1

    return {"saved": saved, "flagged": flagged, "rejected": rejected}


def _parse_row(row: list[str]) -> tuple[date, float]:
    if len(row) != 2:
        raise ReadingRejected(f"Expected 2 columns, got {len(row)}")
    date_text, volume_text = (cell.strip() for cell in row)
    try:
        reading_date = date.fromisoformat(date_text)
    except ValueError:
        raise ReadingRejected(f"Invalid date '{date_text}' (expected YYYY-MM-DD)") from None
    try:
        volume_m3 = float(volume_text)
    except ValueError:
        raise ReadingRejected(f"Invalid volume '{volume_text}'") from None
    return reading_date, volume_m3
