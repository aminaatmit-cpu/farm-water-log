from fastapi import HTTPException
from sqlalchemy.orm import Session

from .models import Farm


def get_farm_or_404(db: Session, farm_id: int) -> Farm:
    farm = db.get(Farm, farm_id)
    if farm is None:
        raise HTTPException(status_code=404, detail=f"Farm {farm_id} not found")
    return farm
