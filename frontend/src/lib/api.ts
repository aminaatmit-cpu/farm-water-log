import type { Farm, FarmInput, Portfolio, RainCheck, Reading, Summary, UploadResult, VerifyResult } from "@/types"

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000"

/** Calls the API and throws an Error with the backend's message if the request fails. */
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(API_URL + path, options)
  } catch {
    throw new Error("Cannot reach the API. Is the backend running on port 8000?")
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(body?.detail ?? `Request failed (${response.status})`)
  }
  return body as T
}

const jsonPost = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})

const filePost = (file: File): RequestInit => {
  const form = new FormData()
  form.append("file", file)
  return { method: "POST", body: form }
}

export const api = {
  listFarms: (crop?: string) =>
    request<Farm[]>(`/farms${crop ? `?crop=${encodeURIComponent(crop)}` : ""}`),
  getPortfolio: (crop?: string) =>
    request<Portfolio>(`/portfolio${crop ? `?crop=${encodeURIComponent(crop)}` : ""}`),
  getFarm: (id: number) => request<Farm>(`/farms/${id}`),
  createFarm: (farm: FarmInput) => request<Farm>("/farms", jsonPost(farm)),
  listReadings: (farmId: number) => request<Reading[]>(`/farms/${farmId}/readings`),
  addReading: (farmId: number, reading: { reading_date: string; volume_m3: number }) =>
    request<Reading>(`/farms/${farmId}/readings`, jsonPost(reading)),
  uploadCsv: (farmId: number, file: File) =>
    request<UploadResult>(`/farms/${farmId}/readings/upload`, filePost(file)),
  verifyEvidence: (file: File) => request<VerifyResult>("/evidence/verify", filePost(file)),
  getSummary: (farmId: number) => request<Summary>(`/farms/${farmId}/summary`),
  getRainCheck: (farmId: number) => request<RainCheck>(`/farms/${farmId}/rain-check`),
  /** A plain link, not a fetch: the browser downloads the file itself. */
  evidenceCsvUrl: (farmId: number) => `${API_URL}/farms/${farmId}/export.csv`,
}
