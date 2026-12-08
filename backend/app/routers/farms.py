from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_farm_or_404
from ..models import Farm
from ..schemas import FarmCreate, FarmOut, FarmUpdate

router = APIRouter(prefix="/farms", tags=["farms"])


@router.post("", response_model=FarmOut, status_code=201)
def create_farm(payload: FarmCreate, db: Session = Depends(get_db)):
    farm = Farm(**payload.model_dump())
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return farm


@router.get("", response_model=list[FarmOut])
def list_farms(crop: str | None = None, db: Session = Depends(get_db)):
    query = select(Farm).order_by(Farm.name)
    if crop:
        query = query.where(func.lower(Farm.crop) == crop.strip().lower())
    return db.scalars(query).all()


@router.get("/{farm_id}", response_model=FarmOut)
def get_farm(farm_id: int, db: Session = Depends(get_db)):
    return get_farm_or_404(db, farm_id)


@router.patch("/{farm_id}", response_model=FarmOut)
def update_farm(farm_id: int, payload: FarmUpdate, db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    # only fields the client actually sent (and not null) are changed
    for field, value in payload.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(farm, field, value)
    db.commit()
    db.refresh(farm)
    return farm
