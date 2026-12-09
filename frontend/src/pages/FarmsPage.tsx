import { useState } from "react"
import { useNavigate } from "react-router-dom"
import AddFarmDialog from "@/components/farms/AddFarmDialog"
import { EmptyState, ErrorAlert, LoadingBlock } from "@/components/StatusMessage"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { useApi } from "@/lib/useApi"

const ALL = "all"
const CROPS = ["wheat", "sugarcane", "rice", "cotton", "maize"]

export default function FarmsPage() {
  const [crop, setCrop] = useState(ALL)
  const navigate = useNavigate()
  const farms = useApi(() => api.listFarms(crop === ALL ? undefined : crop), [crop])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Farms</h1>
        <div className="flex gap-2">
          <Select value={crop} onValueChange={setCrop}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Filter by crop" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All crops</SelectItem>
              {CROPS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <AddFarmDialog onCreated={farms.reload} />
        </div>
      </div>

      {farms.loading && <LoadingBlock />}
      {farms.error && <ErrorAlert message={farms.error} />}
      {farms.data?.length === 0 && <EmptyState text="No farms yet. Click “Add farm” to create one." />}
      {farms.data && farms.data.length > 0 && (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Crop</TableHead>
                <TableHead className="text-right">Area (ha)</TableHead>
                <TableHead>Automation date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {farms.data.map((farm) => (
                <TableRow key={farm.id} className="cursor-pointer hover:bg-pastel-lavender/60"
                          onClick={() => navigate(`/farms/${farm.id}`)}>
                  <TableCell className="font-medium">{farm.name}</TableCell>
                  <TableCell>{farm.owner_name}</TableCell>
                  <TableCell><Badge variant="secondary" className="capitalize">{farm.crop}</Badge></TableCell>
                  <TableCell className="text-right">{farm.area_hectares}</TableCell>
                  <TableCell>{farm.automation_installed_on}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
