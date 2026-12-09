import os from "node:os"
import path from "node:path"
import { defineConfig } from "@playwright/test"

// End-to-end tests run their own backend (port 8001, throwaway database) and frontend (port 5174),
// so they never touch the app you have open on 8000/5173.
const db = path.join(os.tmpdir(), `farm-e2e-${Date.now()}.db`)
const python = process.env.CI ? "python" : path.join(".venv", "Scripts", "python")

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:5174",
    // Locally use the installed Edge; CI downloads Playwright's own Chromium
    channel: process.env.CI ? undefined : "msedge",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `${python} -m uvicorn app.main:app --port 8001`,
      cwd: "../backend",
      url: "http://localhost:8001/docs",
      env: { FARM_DB_PATH: db, CORS_ORIGINS: "http://localhost:5174" },
      reuseExistingServer: false,
    },
    {
      command: "npx vite --port 5174 --strictPort --bypass-lock",
      url: "http://localhost:5174",
      env: { VITE_API_URL: "http://localhost:8001" },
      reuseExistingServer: false,
    },
  ],
})
