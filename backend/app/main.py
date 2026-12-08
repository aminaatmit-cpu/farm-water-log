from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import Base, engine
from .routers import farms, readings
from .services.readings import ReadingRejected

Base.metadata.create_all(bind=engine)  # creates the tables on first run

app = FastAPI(title="Farm Water Log API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],  # the Vite dev server
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ReadingRejected)
def handle_rejected_reading(request: Request, exc: ReadingRejected):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.reason})


app.include_router(farms.router)
app.include_router(readings.router)
