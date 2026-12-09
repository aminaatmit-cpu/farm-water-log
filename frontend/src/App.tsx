import { Droplets, ShieldCheck } from "lucide-react"
import { Toaster } from "sonner"
import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom"
import ThemeToggle from "@/components/ThemeToggle"
import AddReadingsPage from "@/pages/AddReadingsPage"
import FarmDetailPage from "@/pages/FarmDetailPage"
import FarmsPage from "@/pages/FarmsPage"
import VerifyPage from "@/pages/VerifyPage"

export default function App() {
  return (
    <BrowserRouter>
      <header className="sticky top-0 z-10 border-b bg-gradient-to-r from-pastel-lavender via-pastel-sky to-pastel-mint">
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
          <NavLink
            to="/verify"
            className={({ isActive }) =>
              `ml-auto flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors hover:bg-white/60 dark:hover:bg-white/10 ${isActive ? "bg-white/70 dark:bg-white/15" : ""}`
            }
          >
            <ShieldCheck className="size-4" /> <span className="hidden sm:inline">Verify evidence</span>
          </NavLink>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<FarmsPage />} />
          <Route path="/farms/:farmId" element={<FarmDetailPage />} />
          <Route path="/farms/:farmId/add" element={<AddReadingsPage />} />
          <Route path="/verify" element={<VerifyPage />} />
        </Routes>
      </main>
      <Toaster richColors position="bottom-right" />
    </BrowserRouter>
  )
}
