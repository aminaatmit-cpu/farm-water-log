import { useEffect, useState } from "react"
import { Moon, Sun } from "lucide-react"

/** Light/dark switch. The choice is remembered; index.html applies it before first paint. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"))

  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"))
    window.addEventListener("theme-change", sync)
    return () => window.removeEventListener("theme-change", sync)
  }, [])

  function toggle() {
    const next = !dark
    document.documentElement.classList.toggle("dark", next)
    localStorage.setItem("theme", next ? "dark" : "light")
    setDark(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="flex size-9 items-center justify-center rounded-lg transition-colors hover:bg-white/60 dark:hover:bg-white/10"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  )
}
