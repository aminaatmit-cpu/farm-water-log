import { useEffect, useMemo, useState, type KeyboardEvent } from "react"
import { Home, Moon, Search, ShieldCheck, Tractor, type LucideIcon } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"
import type { Farm } from "@/types"

interface Action {
  id: string
  label: string
  hint?: string
  icon: LucideIcon
  run: () => void
}

/** Ctrl+K / ⌘K: jump to any farm or page without the mouse. */
export default function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const [farms, setFarms] = useState<Farm[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener("keydown", onKey)
    window.addEventListener("open-command-menu", onOpen)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("open-command-menu", onOpen)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    setQuery("")
    setActive(0)
    api.listFarms().then(setFarms, () => setFarms([]))
  }, [open])

  const actions = useMemo<Action[]>(() => {
    const go = (path: string) => () => (navigate(path), setOpen(false))
    const all: Action[] = [
      ...farms.map((f) => ({ id: `farm-${f.id}`, label: f.name, hint: `${f.crop} · ${f.owner_name}`, icon: Tractor, run: go(`/farms/${f.id}`) })),
      { id: "home", label: "All farms", icon: Home, run: go("/") },
      { id: "verify", label: "Verify an evidence pack", icon: ShieldCheck, run: go("/verify") },
      {
        id: "theme", label: "Toggle dark mode", icon: Moon, run: () => {
          const dark = document.documentElement.classList.toggle("dark")
          localStorage.setItem("theme", dark ? "dark" : "light")
          window.dispatchEvent(new Event("theme-change"))
          setOpen(false)
        },
      },
    ]
    const q = query.trim().toLowerCase()
    return q ? all.filter((a) => `${a.label} ${a.hint ?? ""}`.toLowerCase().includes(q)) : all
  }, [farms, query, navigate])

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown") (e.preventDefault(), setActive((i) => Math.min(i + 1, actions.length - 1)))
    if (e.key === "ArrowUp") (e.preventDefault(), setActive((i) => Math.max(i - 1, 0)))
    if (e.key === "Enter" && actions[active]) (e.preventDefault(), actions[active].run())
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => (setQuery(e.target.value), setActive(0))}
            onKeyDown={onKeyDown}
            placeholder="Search farms or jump to…"
            className="h-12 flex-1 bg-transparent text-sm outline-none"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-list"
            aria-activedescendant={actions[active]?.id}
          />
          <kbd className="rounded border px-1.5 text-xs text-muted-foreground">Esc</kbd>
        </div>
        <ul id="command-list" role="listbox" className="max-h-80 overflow-y-auto p-1.5">
          {actions.length === 0 && <li className="p-4 text-center text-sm text-muted-foreground">Nothing found</li>}
          {actions.map((a, i) => (
            <li
              key={a.id}
              id={a.id}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={a.run}
              className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm", i === active && "bg-accent")}
            >
              <a.icon className="size-4 text-primary" />
              <span className="font-medium">{a.label}</span>
              {a.hint && <span className="ml-auto truncate text-xs capitalize text-muted-foreground">{a.hint}</span>}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
