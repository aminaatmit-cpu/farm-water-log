import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { api } from "@/lib/api"
import VerifyPage from "@/pages/VerifyPage"

vi.mock("@/lib/api", () => ({ api: { verifyEvidence: vi.fn() } }))
const verify = vi.mocked(api.verifyEvidence)
const pack = new File(["..."], "farm-1-evidence.csv", { type: "text/csv" })

async function submit() {
  render(<VerifyPage />)
  await userEvent.upload(screen.getByTestId("file-input"), pack)
  await userEvent.click(screen.getByRole("button", { name: "Verify" }))
}

describe("VerifyPage", () => {
  beforeEach(() => verify.mockReset())

  it("shows Authentic for an untouched pack", async () => {
    verify.mockResolvedValue({ valid: true, reason: "Untouched since export.", farm_name: "Green Acres" })
    await submit()
    expect(await screen.findByText("Authentic")).toBeInTheDocument()
    expect(screen.getByText("Farm: Green Acres")).toBeInTheDocument()
    expect(verify).toHaveBeenCalledWith(pack)
  })

  it("shows Not authentic for an edited pack", async () => {
    verify.mockResolvedValue({ valid: false, reason: "The file was changed after it was exported.", farm_name: null })
    await submit()
    expect(await screen.findByText("Not authentic")).toBeInTheDocument()
  })

  it("asks for a file before calling the API", async () => {
    render(<VerifyPage />)
    await userEvent.click(screen.getByRole("button", { name: "Verify" }))
    expect(screen.getByText("Choose an evidence pack first")).toBeInTheDocument()
    expect(verify).not.toHaveBeenCalled()
  })
})
