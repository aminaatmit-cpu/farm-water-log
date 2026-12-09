# Farm Water Log

A small full-stack app that records a farm's daily water use and works out how much water it saved
after irrigation automation was installed (Airrigate intern assignment).

- **Backend:** Python 3.11+, FastAPI, SQLAlchemy, SQLite
- **Frontend:** React + TypeScript (Vite), Tailwind CSS, shadcn/ui (chart = shadcn chart / Recharts)

## Run it (about 5 minutes)

Prerequisites: Python 3.11+, Node.js 22+.

### 1. Backend (terminal 1)
```
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
API: http://localhost:8000. Interactive docs: http://localhost:8000/docs.
The SQLite file `backend/farm_water_log.db` is created on first start. Delete it to reset.

### 2. Frontend (terminal 2)
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

### 3. Try the sample data
Add farm → Green Acres / R. Sharma / 4.5 ha / sugarcane / drip / 2026-09-01 →
open it → Add readings → upload `backend/tests/green_acres_readings.csv`.

### Tests
```
cd backend
pytest -q
```

## Data model

| Table | Columns |
|---|---|
| **farms** | id, name, owner_name, area_hectares (> 0), crop, irrigation_type (flood / drip / sprinkler), automation_installed_on |
| **meter_readings** | id, farm_id → farms.id, reading_date, volume_m3, source (manual / csv), is_flagged, flag_reason |

One farm has many readings. `(farm_id, reading_date)` is unique in the database.

## API

| Method | Path | Notes |
|---|---|---|
| POST | /farms | 201, 422 on invalid fields |
| GET | /farms?crop= | case-insensitive crop filter |
| GET / PATCH | /farms/{id} | 404 if missing; PATCH changes only the fields sent |
| POST | /farms/{id}/readings | 201; 409 duplicate date; 422 negative or future |
| GET | /farms/{id}/readings?from=&to= | sorted by date; 400 if from > to |
| POST | /farms/{id}/readings/upload | multipart field `file`; returns {saved, flagged, rejected[]} |
| GET | /farms/{id}/summary | status "ok" or "insufficient_data" |

Errors are always `{"detail": "<readable message>"}`.

## Design
- All reading rules live in `backend/app/services/readings.py` (`save_reading`), used by both the
  single-reading endpoint and the CSV import, so the rules exist in one place.
- The summary maths is a pure function in `services/summary.py`, unit-tested with the brief's worked example.
- Routers only handle HTTP (lookup, status codes). The frontend talks to the API only through `src/lib/api.ts`.

## Assumptions
- **CSV row numbers** are line numbers in the file; the header is row 1, so the first data row is row 2.
- **Median for flagging** uses all readings already stored for the farm, including previously flagged ones
  ("readings already stored"). The check needs at least 5 stored readings. During a CSV upload each row is
  committed before the next is checked, so earlier rows in the same file count.
- **Future date** means later than the server's current date when the reading is submitted.
- **Rejected statuses:** negative, future or non-numeric values → 422; duplicate date → 409; a file
  that isn't a CSV with the header `reading_date,volume_m3` → 400 and nothing is imported.
- Blank lines in a CSV are ignored (not reported as rejected). An Excel UTF-8 BOM is accepted.
- `reduction_percent = (baseline_daily − post_daily) / baseline_daily × 100`; numbers are rounded to 2 decimals
  in the response. Water saved is `max(0, Σ(baseline_daily − post volume))`, credits are `floor(saved / 1000)`.
- The crop filter is case-insensitive; the UI stores crop names in lower case.
- Changing `automation_installed_on` via PATCH simply changes how future summaries split the periods;
  existing flags are not recalculated.

## What the app found in the sample CSV
- **Rejected (4):** row 22 duplicate date 2026-07-15 · row 47 invalid date `2026-08-12x` ·
  row 62 negative volume −14.0 · row 92 future date 2027-01-15.
- **Flagged (2):** 2026-08-20 = 395.0 m³ (median 119.3) and 2026-10-05 = 365.0 m³ (median 113.7).
- **Saved:** 122. **Summary:** baseline 119.57 m³/day (60 readings), post 82.03 m³/day (60 readings),
  reduction 31.39 %, water saved 2,252.2 m³, **2 credits**.

## With another week I would
- Use Alembic migrations instead of `create_all`, and PostgreSQL for concurrent writes.
- Do CSV import in one transaction with a preview/confirm step (and batch inserts for big files).
- Recalculate flags when readings are deleted or the automation date changes; add edit/delete for readings.
- Generate a typed API client from the OpenAPI spec; add frontend tests (Vitest + Testing Library).
- Add docker-compose, an evidence-pack export (CSV/PDF), pagination for long reading lists.
- Polish the mobile layout and add a date-range filter on the farm detail page.
