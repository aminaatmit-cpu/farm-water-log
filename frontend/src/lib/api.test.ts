import { afterEach, describe, expect, it, vi } from "vitest"
import { api } from "@/lib/api"

afterEach(() => vi.unstubAllGlobals())

describe("api client", () => {
  it("turns a network failure into a helpful message", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))))
    await expect(api.listFarms()).rejects.toThrow("Cannot reach the API. Is the backend running on port 8000?")
  })

  it("passes the backend's detail message through", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ detail: "Farm 9 not found" }), { status: 404 })))
    await expect(api.getFarm(9)).rejects.toThrow("Farm 9 not found")
  })

  it("encodes the crop filter", async () => {
    const fetchMock = vi.fn(async () => new Response("[]"))
    vi.stubGlobal("fetch", fetchMock)
    await api.listFarms("sugar cane")
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8000/farms?crop=sugar%20cane", undefined)
  })
})
