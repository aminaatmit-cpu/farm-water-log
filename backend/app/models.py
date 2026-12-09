from datetime import date

from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Farm(Base):
    __tablename__ = "farms"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    owner_name: Mapped[str] = mapped_column(String(100))
    area_hectares: Mapped[float]
    crop: Mapped[str] = mapped_column(String(50), index=True)
    irrigation_type: Mapped[str] = mapped_column(String(20))
    automation_installed_on: Mapped[date]
    # Optional location, used only for the rain check
    latitude: Mapped[float | None] = mapped_column(default=None)
    longitude: Mapped[float | None] = mapped_column(default=None)

    readings: Mapped[list["MeterReading"]] = relationship(
        back_populates="farm",
        cascade="all, delete-orphan",
        order_by="MeterReading.reading_date",
    )


class MeterReading(Base):
    __tablename__ = "meter_readings"
    # The database itself also refuses two readings for the same farm and day
    __table_args__ = (UniqueConstraint("farm_id", "reading_date", name="uq_farm_reading_date"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    farm_id: Mapped[int] = mapped_column(ForeignKey("farms.id"), index=True)
    reading_date: Mapped[date]
    volume_m3: Mapped[float]
    source: Mapped[str] = mapped_column(String(10))  # "manual" or "csv"
    is_flagged: Mapped[bool] = mapped_column(default=False)
    flag_reason: Mapped[str | None] = mapped_column(String(255), default=None)

    farm: Mapped[Farm] = relationship(back_populates="readings")
