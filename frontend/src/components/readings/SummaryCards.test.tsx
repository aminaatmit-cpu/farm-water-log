import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import SummaryCards from "@/components/readings/SummaryCards"
import type { Summary } from "@/types"

const ok: Summary = {
  status: "ok", baseline_count: 60, post_count: 60, baseline_daily: 119.57, post_daily: 82.03,
  reduction_percent: 31.39, reduction_ci_low: 29.45, reduction_ci_high: 33.29,
  water_saved_m3: 2252.2, credits: 2, message: null,
}

describe("SummaryCards", () => {
  it("shows the headline numbers and the 95% range", () => {
    render(<SummaryCards summary={ok} />)
    expect(screen.getByText("31.4 %")).toBeInTheDocument()
    expect(screen.getByText(/95% range: 29\.5–33\.3 %/)).toBeInTheDocument()
    expect(screen.getByText("2,252 m³")).toBeInTheDocument()
    expect(screen.getByText("Credits earned").closest("[data-slot=card]")).toHaveTextContent("2")
  })

  it("explains when there is too little data for a range", () => {
    render(<SummaryCards summary={{ ...ok, reduction_ci_low: null, reduction_ci_high: null }} />)
    expect(screen.getByText(/Range needs 2\+ readings per period/)).toBeInTheDocument()
  })

  it("shows a friendly message instead of cards when data is insufficient", () => {
    render(
      <SummaryCards
        summary={{ ...ok, status: "insufficient_data", baseline_count: 3, post_count: 0, message: "Need more data." }}
      />,
    )
    expect(screen.getByText("Not enough data for a summary")).toBeInTheDocument()
    expect(screen.getByText(/post readings: 0/)).toBeInTheDocument()
    expect(screen.queryByText("Credits earned")).not.toBeInTheDocument()
  })
})
