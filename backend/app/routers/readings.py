from datetime import date

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_farm_or_404
from ..models import MeterReading
from ..schemas import RainCheck, ReadingCreate, ReadingOut, Summary, UploadResult
from ..services.export import build_evidence_csv
from ..services.readings import import_csv, save_reading
from ..services.summary import compute_summary
from ..services.weather import build_rain_check

router = APIRouter(prefix="/farms/{farm_id}", tags=["readings"])


@router.post("/readings", response_model=ReadingOut, status_code=201)
def add_reading(farm_id: int, payload: ReadingCreate, db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    return save_reading(db, farm, payload.reading_date, payload.volume_m3, source="manual")


@router.get("/readings", response_model=list[ReadingOut])
def list_readings(
    farm_id: int,
    date_from: date | None = Query(default=None, alias="from"),
    date_to: date | None = Query(default=None, alias="to"),
    db: Session = Depends(get_db),
):
    get_farm_or_404(db, farm_id)
    if date_from and date_to and date_from > date_to:
        raise HTTPException(status_code=400, detail="'from' must be on or before 'to'")
    query = select(MeterReading).where(MeterReading.farm_id == farm_id)
    if date_from:
        query = query.where(MeterReading.reading_date >= date_from)
    if date_to:
        query = query.where(MeterReading.reading_date <= date_to)
    return db.scalars(query.order_by(MeterReading.reading_date)).all()


@router.post("/readings/upload", response_model=UploadResult)
def upload_readings(farm_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    if not (file.filename or "").lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file")
    return import_csv(db, farm, file.file.read())


@router.get("/summary", response_model=Summary)
def get_summary(farm_id: int, db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    return compute_summary(farm.automation_installed_on, farm.readings)


@router.get("/export.csv")
def export_evidence(farm_id: int, db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    return Response(
        content=build_evidence_csv(farm),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="farm-{farm.id}-evidence.csv"'},
    )


@router.get("/rain-check", response_model=RainCheck)
def rain_check(farm_id: int, db: Session = Depends(get_db)):
    """Is the saving real, or did it just rain more? Uses daily rainfall from Open-Meteo."""
    return build_rain_check(get_farm_or_404(db, farm_id))
