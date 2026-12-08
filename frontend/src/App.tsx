import { BrowserRouter, Link, Route, Routes } from "react-router-dom"
import AddReadingsPage from "@/pages/AddReadingsPage"
import FarmDetailPage from "@/pages/FarmDetailPage"
import FarmsPage from "@/pages/FarmsPage"

export default function App() {
  return (
    <BrowserRouter>
      <header className="border-b">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <Link to="/" className="text-xl font-semibold">Farm Water Log</Link>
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
