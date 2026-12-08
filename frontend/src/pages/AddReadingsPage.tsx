import { Link, useParams } from "react-router-dom"
import CsvUploadCard from "@/components/readings/CsvUploadCard"
import SingleReadingForm from "@/components/readings/SingleReadingForm"

export default function AddReadingsPage() {
  const farmId = Number(useParams().farmId)
  return (
    <div className="space-y-6">
      <div>
        <Link to={`/farms/${farmId}`} className="text-sm text-muted-foreground">← Back to farm</Link>
        <h1 className="text-2xl font-semibold">Add readings</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <SingleReadingForm farmId={farmId} />
        <CsvUploadCard farmId={farmId} />
      </div>
    </div>
  )
}
