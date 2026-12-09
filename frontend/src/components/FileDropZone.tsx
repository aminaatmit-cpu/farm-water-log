import { useRef, useState, type DragEvent } from "react"
import { FileUp } from "lucide-react"
import { cn } from "@/lib/utils"

interface Props {
  file: File | null
  onFile: (file: File | null) => void
  hint?: string
}

/** Drag a .csv here or click to browse. Keyboard users can focus it and press Enter or Space. */
export default function FileDropZone({ file, onFile, hint = "CSV files only" }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    onFile(event.dataTransfer.files?.[0] ?? null)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Choose a CSV file"
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
      onDragOver={(e) => (e.preventDefault(), setDragging(true))}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
        "outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        dragging ? "border-primary bg-pastel-lavender" : "border-border hover:bg-muted/50",
      )}
    >
      <FileUp className={cn("size-7 text-primary transition-transform", dragging && "scale-110")} />
      {file ? (
        <p className="text-sm font-medium">{file.name}</p>
      ) : (
        <p className="text-sm"><span className="font-medium text-primary">Click to choose</span> or drag a file here</p>
      )}
      <p className="text-xs text-muted-foreground">{hint}</p>
      <input
        ref={input}
        type="file"
        accept=".csv"
        className="hidden"
        data-testid="file-input"
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
    </div>
  )
}
