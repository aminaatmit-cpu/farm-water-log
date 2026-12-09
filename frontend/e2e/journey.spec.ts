import fs from "node:fs"
import path from "node:path"
import { expect, test } from "@playwright/test"

const SAMPLE_CSV = path.join(import.meta.dirname, "..", "..", "backend", "tests", "green_acres_readings.csv")

test("the demo button builds a complete example farm", async ({ page }) => {
  await page.goto("/")
  const demo = page.getByRole("button", { name: "Try a demo farm" })
  // Runs first: the demo button only shows while there are no farms
  await demo.click()
  // Generous timeout: on a cold dev server the first create + import can take a few seconds
  await expect(page.getByText("Demo farm ready")).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText("31.4 %")).toBeVisible()
})

test("a farm's whole journey: create, import, summarise, export, verify, detect tampering", async ({ page }, testInfo) => {
  // 1. Create the farm
  await page.goto("/")
  await page.getByRole("button", { name: "Add farm" }).click()
  await page.getByLabel("Farm name").fill("Riverside")
  await page.getByLabel("Owner name").fill("R. Sharma")
  await page.getByLabel("Area (hectares)").fill("4.5")
  await page.getByLabel("Crop (e.g. wheat, sugarcane)").fill("Sugarcane")
  await page.getByLabel("Automation installed on").fill("2026-09-01")
  await page.getByRole("button", { name: "Create farm" }).click()
  await expect(page.getByText("Riverside added")).toBeVisible()

  // 2. Open it: no data yet
  await page.getByRole("link", { name: "Open Riverside" }).click()
  await expect(page.getByText("Not enough data for a summary")).toBeVisible()

  // 3. Import the sample CSV
  await page.getByRole("link", { name: "Add readings" }).click()
  await page.getByTestId("file-input").setInputFiles(SAMPLE_CSV)
  await page.getByRole("button", { name: "Upload" }).click()
  await expect(page.getByText("Imported 122 readings")).toBeVisible()

  // 4. The summary matches the numbers we present
  await page.getByRole("link", { name: "View farm summary →" }).click()
  await expect(page.getByText("31.4 %")).toBeVisible()
  await expect(page.getByText(/95% range: 29\.5–33\.3 %/)).toBeVisible()
  await expect(page.getByText("2,252 m³").first()).toBeVisible()
  await expect(page.getByLabel("2252 cubic metres")).toBeVisible() // the impact hero

  // The story panels agree with the cards
  await expect(page.getByText("Why you can trust this number")).toBeVisible()
  await expect(page.getByText("2 unusual days are kept on record but left out of the maths")).toBeVisible()

  // 5. Download the evidence pack
  const download = page.waitForEvent("download")
  await page.getByRole("link", { name: "Evidence pack", exact: true }).click()
  const pack = testInfo.outputPath("evidence.csv")
  await (await download).saveAs(pack)

  // 6. The untouched pack verifies...
  await page.getByRole("link", { name: "Verify evidence" }).click()
  await page.getByTestId("file-input").setInputFiles(pack)
  await page.getByRole("button", { name: "Verify" }).click()
  await expect(page.getByText("Authentic", { exact: true })).toBeVisible()

  // 7. ...and claiming 20 credits instead of 2 is caught
  const tampered = testInfo.outputPath("tampered.csv")
  fs.writeFileSync(tampered, fs.readFileSync(pack, "utf8").replace("summary,credits,2", "summary,credits,20"))
  await page.getByTestId("file-input").setInputFiles(tampered)
  await page.getByRole("button", { name: "Verify" }).click()
  await expect(page.getByText("Not authentic")).toBeVisible()
})

test("Ctrl+K jumps to the Verify page", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Your farms" })).toBeVisible() // app has loaded
  await page.keyboard.press("Control+k")
  await page.getByPlaceholder("Search farms or jump to…").fill("verify")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { name: "Verify an evidence pack" })).toBeVisible()
})
