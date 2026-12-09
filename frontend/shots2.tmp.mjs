import { chromium } from "@playwright/test"
const out = process.argv[2]
const browser = await chromium.launch({ channel: "msedge" })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
await page.goto("http://localhost:5173/")
await page.waitForTimeout(1200)
await page.screenshot({ path: `${out}/home.png` })
