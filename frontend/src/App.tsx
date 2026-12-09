import { Droplets } from "lucide-react"
import { BrowserRouter, Link, Route, Routes } from "react-router-dom"
import AddReadingsPage from "@/pages/AddReadingsPage"
import FarmDetailPage from "@/pages/FarmDetailPage"
import FarmsPage from "@/pages/FarmsPage"

export default function App() {
  return (
    <BrowserRouter>
      <header className="border-b bg-gradient-to-r from-pastel-lavender via-pastel-sky to-pastel-mint">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
          <Link to="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Droplets className="size-5" />
            </span>
            <span className="text-xl font-semibold">Farm Water Log</span>
          </Link>
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Track water use and savings after irrigation automation
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<FarmsPage />} />
          <Route path="/farms/:farmId" element={<FarmDetailPage />} />
          <Route path="/farms/:farmId/add" element={<AddReadingsPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
