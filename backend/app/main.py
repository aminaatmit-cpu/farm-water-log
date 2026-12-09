import os

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import Base, engine
from .routers import evidence, farms, portfolio, readings
from .services.readings import ReadingRejected
from .services.weather import WeatherUnavailable

Base.metadata.create_all(bind=engine)  # creates the tables on first run

app = FastAPI(title="Farm Water Log API")

app.add_middleware(
    CORSMiddleware,
    # the Vite dev server; CORS_ORIGINS (comma-separated) adds more, e.g. for the end-to-end tests
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173",
                   *filter(None, os.environ.get("CORS_ORIGINS", "").split(","))],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ReadingRejected)
def handle_rejected_reading(request: Request, exc: ReadingRejected):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.reason})


@app.exception_handler(WeatherUnavailable)
def handle_weather_unavailable(request: Request, exc: WeatherUnavailable):
    return JSONResponse(status_code=502, content={"detail": str(exc)})


@app.exception_handler(RequestValidationError)
def handle_validation_error(request: Request, exc: RequestValidationError):
    """Turn Pydantic's list of errors into one readable sentence for the frontend."""
    messages = []
    for error in exc.errors():
        field = ".".join(str(part) for part in error["loc"] if part not in ("body", "query", "path"))
        messages.append(f"{field}: {error['msg']}" if field else error["msg"])
    return JSONResponse(status_code=422, content={"detail": "; ".join(messages)})


app.include_router(farms.router)
app.include_router(readings.router)
app.include_router(evidence.router)
app.include_router(portfolio.router)
