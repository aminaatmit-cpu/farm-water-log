# Farm Water Log

![CI](https://github.com/aminaatmit-cpu/farm-water-log/actions/workflows/ci.yml/badge.svg)

A small full-stack app that records a farm's daily water use and works out how much water it saved
after irrigation automation was installed (Airrigate intern assignment).

- **Backend:** Python 3.11+, FastAPI, SQLAlchemy, SQLite
- **Frontend:** React + TypeScript (Vite), Tailwind CSS, shadcn/ui (chart = shadcn chart / Recharts), sonner toasts
- **Tests:** pytest + Hypothesis (property-based), Vitest + Testing Library, Playwright end-to-end; all in CI
- **Rainfall:** [Open-Meteo](https://open-meteo.com/) historical archive (free, no API key)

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
Add farm → Green Acres / R. Sharma / 4.5 ha / sugarcane / drip / 2026-09-01 / latitude 18.52 / longitude 73.86
(Pune) → open it → Add readings → upload `backend/tests/green_acres_readings.csv` → back on the farm page,
**Run rain check**, download the **Evidence pack**, then drop it on **Verify evidence**.

### Tests
```
cd backend && pytest -q            # 39 tests: API rules, summary maths, Hypothesis properties, evidence, rain check
cd frontend && npm test            # 17 component tests (Vitest + Testing Library)
cd frontend && npm run test:e2e    # Playwright: demo farm, the whole journey, Ctrl+K, in a real browser
```
The end-to-end test starts its own backend (port 8001, throwaway database via `FARM_DB_PATH`) and frontend
(port 5174), so it never touches your data. Locally it uses the installed Microsoft Edge; CI uses Chromium.

## Data model

| Table | Columns |
|---|---|
| **farms** | id, name, owner_name, area_hectares (> 0), crop, irrigation_type (flood / drip / sprinkler), automation_installed_on, latitude?, longitude? (optional, for the rain check) |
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
| GET | /farms/{id}/export.csv | signed evidence pack download (see below) |
| GET | /farms/{id}/rain-check | rain-adjusted saving; 400 without a location; 502 if Open-Meteo is down |
| GET | /portfolio?crop= | every farm with its summary, flagged count and trend, plus totals |
| POST | /evidence/verify | multipart field `file`; returns {valid, reason, farm_name} |

Errors are always `{"detail": "<readable message>"}`.

## Design
- All reading rules live in `backend/app/services/readings.py` (`save_reading`), used by both the
  single-reading endpoint and the CSV import, so the rules exist in one place.
- The summary maths is a pure function in `services/summary.py`, unit-tested with the brief's worked example.
- Routers only handle HTTP (lookup, status codes). The frontend talks to the API only through `src/lib/api.ts`.

## Beyond the brief
The theme: **a water credit is a promise, so make it checkable.** Each extra answers a question a sceptical
credit buyer would ask.

- **"Is 31% real, or luck from a few odd days?" → 95% confidence range.** The Reduction card shows a
  bootstrap range (readings re-sampled 2,000 times, middle 95% of the recomputed reductions). The seed is fixed
  and values are sorted first, so the same readings always give the same range: anyone can re-check it.
  A Hypothesis property test found the original version changed with reading order; that is now fixed and tested.
- **"Was it the automation, or did it just rain more?" → Rain check.** A weather-normalised baseline (the
  approach used to verify energy savings): fit `volume = a + b × rain` on the baseline days, predict what each
  post-automation day would have used without automation given its real rain, and compare with what it used.
  A positive slope (more rain → more irrigation) is treated as noise and ignored. For the sample farm near Pune
  the baseline was the rainy monsoon (8.5 mm/day) and the post period drier (1.7 mm/day), and the saving holds:
  **31.6% after adjustment** vs 31.4% plain.
- **"Has this file been edited?" → Signed evidence packs + Verify page.** Each export ends with an HMAC-SHA256
  signature of its contents (secret from `EVIDENCE_SECRET`; set it in production). The Verify page recomputes it:
  changing one reading or the credit count makes it "Not authentic". Windows line endings don't count as tampering.
- **Evidence pack export.** A water credit is only worth something if the saving can be shown, so the farm
  page has an *Evidence pack* button (`GET /farms/{id}/export.csv`). It returns one CSV with the farm
  details, the summary numbers and every reading, marked as baseline/post and whether it counted towards
  the summary (flagged readings are listed with their reason, not hidden).
- **Chart shows the result, not just the data.** Besides the automation line, dashed lines mark the baseline
  and post-automation averages, so the reduction is visible at a glance.
- **Stale responses are ignored.** `useApi` tags each request; if the crop filter changes while a request is
  in flight, the older response is dropped instead of overwriting the newer one.
- **Testing in layers.** Example tests for every rule in the brief; property-based tests (Hypothesis) for rules
  that must hold for *any* data (saving never negative, credits never exceed water saved, order doesn't matter);
  component tests for the UI; one Playwright test for the whole journey, including catching a tampered pack.
- **CI.** GitHub Actions runs backend tests, frontend lint + unit tests + build, and the Playwright journey.
- **UX, borrowed from how irrigation platforms and good SaaS dashboards present savings.**
  - *Portfolio home* (multi-site dashboards like Rachio/Hydrawise): totals across all farms, and a card per farm
    with a before/after sparkline, the reduction, credits, and an alert chip for flagged days. One request
    (`GET /portfolio`) instead of one per farm.
  - *Impact hero* ("prove the savings" reports): the saving counts up, is translated into everyday terms
    (Olympic pools; a year of water for N people at 135 L/person/day), and shows progress to the next credit.
  - *"Why you can trust this number"*: every safeguard behind the headline in one checklist.
  - *Time to value*: on an empty install, **Try a demo farm** builds Green Acres with the sample readings in one click.
  - *Ctrl+K / ⌘K command menu* to jump to any farm or page; drag-and-drop CSV upload; toasts; dark mode
    (remembered, no flash on load); skeleton loading; animations respect `prefers-reduced-motion`.
- **Pastel theme** done entirely through shadcn's CSS variables in `src/index.css`, so components stay stock.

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
- Note: row 92 (2027-01-15) is rejected because it is in the future *today*. From 15 January 2027
  the same file would accept it, and the counts above (and the end-to-end test) would change.

## With another week I would
- Use Alembic migrations instead of `create_all`, and PostgreSQL for concurrent writes.
- Do CSV import in one transaction with a preview/confirm step (and batch inserts for big files).
- Recalculate flags when readings are deleted or the automation date changes; add edit/delete for readings.
- Generate a typed API client from the OpenAPI spec.
- Sign evidence packs with a public/private key pair (Ed25519) so anyone can verify them without our server,
  and store the rainfall used inside the pack so the rain check is reproducible offline.
- Rain check: use a longer baseline (a full year, to cover seasons) and add temperature/evapotranspiration.
- Add docker-compose, a PDF version of the evidence pack, pagination for long reading lists.
- Polish the mobile layout and add a date-range filter on the farm detail page.
