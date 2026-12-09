import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import FileDropZone from "@/components/FileDropZone"

const csv = new File(["reading_date,volume_m3\n"], "readings.csv", { type: "text/csv" })

describe("FileDropZone", () => {
  it("passes a chosen file up", async () => {
    const onFile = vi.fn()
    render(<FileDropZone file={null} onFile={onFile} />)
    await userEvent.upload(screen.getByTestId("file-input"), csv)
    expect(onFile).toHaveBeenCalledWith(csv)
  })

  it("accepts a dropped file", () => {
    const onFile = vi.fn()
    render(<FileDropZone file={null} onFile={onFile} />)
    fireEvent.drop(screen.getByRole("button", { name: "Choose a CSV file" }), { dataTransfer: { files: [csv] } })
    expect(onFile).toHaveBeenCalledWith(csv)
  })

  it("shows the selected file name", () => {
    render(<FileDropZone file={csv} onFile={() => {}} />)
    expect(screen.getByText("readings.csv")).toBeInTheDocument()
  })

  it("is reachable from the keyboard", async () => {
    render(<FileDropZone file={null} onFile={() => {}} />)
    await userEvent.tab()
    expect(screen.getByRole("button", { name: "Choose a CSV file" })).toHaveFocus()
  })
})
