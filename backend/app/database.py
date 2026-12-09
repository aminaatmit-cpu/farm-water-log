import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# The database file lives in backend/, no matter which folder you start the server from
# (FARM_DB_PATH overrides it, e.g. so end-to-end tests never touch your real data)
DB_PATH = Path(os.environ.get("FARM_DB_PATH") or Path(__file__).resolve().parent.parent / "farm_water_log.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"

# check_same_thread=False lets FastAPI use the SQLite connection from different threads
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """FastAPI dependency: opens a DB session per request and always closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
