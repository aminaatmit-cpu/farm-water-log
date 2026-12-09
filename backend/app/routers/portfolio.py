"""One call for the home dashboard: every farm with its headline numbers, plus totals.
(The farms list page used to need one request per farm to show this.)"""
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Farm
from ..schemas import Portfolio
from ..services.summary import compute_summary

router = APIRouter(tags=["portfolio"])


@router.get("/portfolio", response_model=Portfolio)
def portfolio(crop: str | None = None, db: Session = Depends(get_db)):
    query = select(Farm).options(selectinload(Farm.readings)).order_by(Farm.name)
    if crop:
        query = query.where(func.lower(Farm.crop) == crop.strip().lower())

    farms = []
    for farm in db.scalars(query).all():
        summary = compute_summary(farm.automation_installed_on, farm.readings)
        farms.append({
            "farm": farm,
            "summary": summary,
            "reading_count": len(farm.readings),
            "flagged_count": sum(r.is_flagged for r in farm.readings),
            "trend": [
                {"date": r.reading_date, "volume_m3": r.volume_m3}
                for r in farm.readings if not r.is_flagged
            ],
        })

    ok = [f["summary"] for f in farms if f["summary"]["status"] == "ok"]
    return {
        "farms": farms,
        "total_farms": len(farms),
        "total_water_saved_m3": round(sum(s["water_saved_m3"] for s in ok), 2),
        "total_credits": sum(s["credits"] for s in ok),
        "total_flagged": sum(f["flagged_count"] for f in farms),
    }
