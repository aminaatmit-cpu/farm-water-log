import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"
import CommandMenu from "@/components/CommandMenu"

vi.mock("@/lib/api", () => ({
  api: {
    listFarms: vi.fn(async () => [
      { id: 7, name: "Green Acres", owner_name: "R. Sharma", crop: "sugarcane" },
      { id: 8, name: "Sunny Fields", owner_name: "K. Rao", crop: "wheat" },
    ]),
  },
}))

describe("CommandMenu", () => {
  it("opens with Ctrl+K, filters farms and jumps to one with Enter", async () => {
    render(
      <MemoryRouter>
        <CommandMenu />
        <Routes>
          <Route path="/" element={<p>home</p>} />
          <Route path="/farms/:id" element={<p>farm page</p>} />
        </Routes>
      </MemoryRouter>,
    )
    await userEvent.keyboard("{Control>}k{/Control}")
    const input = await screen.findByPlaceholderText("Search farms or jump to…")
    expect(await screen.findByText("Sunny Fields")).toBeInTheDocument()

    await userEvent.type(input, "green")
    expect(screen.queryByText("Sunny Fields")).not.toBeInTheDocument()
    await userEvent.keyboard("{Enter}")
    expect(await screen.findByText("farm page")).toBeInTheDocument()
  })
})
