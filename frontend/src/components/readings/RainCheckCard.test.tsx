import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import RainCheckCard from "@/components/readings/RainCheckCard"
import { api } from "@/lib/api"
import type { Farm } from "@/types"

vi.mock("@/lib/api", () => ({ api: { getRainCheck: vi.fn() } }))

const farm: Farm = {
  id: 1, name: "Green Acres", owner_name: "R. Sharma", area_hectares: 4.5, crop: "sugarcane",
  irrigation_type: "drip", automation_installed_on: "2026-09-01", latitude: 18.52, longitude: 73.86,
}

describe("RainCheckCard", () => {
  it("asks for a location when the farm has none", () => {
    render(<RainCheckCard farm={{ ...farm, latitude: null, longitude: null }} />)
    expect(screen.getByText(/Add the farm's latitude and longitude/)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("shows the verdict and the adjusted reduction", async () => {
    vi.mocked(api.getRainCheck).mockResolvedValue({
      plain_reduction_percent: 31.39, baseline_rain_mm_per_day: 8.48, post_rain_mm_per_day: 1.67,
      m3_per_mm_rain: -0.057, rain_effect_used: true, expected_post_daily: 119.96, actual_post_daily: 82.03,
      adjusted_reduction_percent: 31.62, adjusted_water_saved_m3: 2275.47, days_matched: 120,
      verdict: "Rain does not explain the saving.",
    })
    render(<RainCheckCard farm={farm} />)
    await userEvent.click(screen.getByRole("button", { name: /Run rain check/ }))
    expect(await screen.findByText("Rain does not explain the saving.")).toBeInTheDocument()
    expect(screen.getByText("31.6 %")).toBeInTheDocument()
    expect(screen.getByText("8.48 mm/day")).toBeInTheDocument()
  })
})
