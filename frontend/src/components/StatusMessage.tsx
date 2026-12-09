import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"

export function LoadingBlock() {
  return <Skeleton className="h-32 w-full" />
}

export function ErrorAlert({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Something went wrong</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

export function EmptyState({ text }: { text: string }) {
  return <p className="rounded-xl border-2 border-dashed bg-pastel-lavender/40 p-10 text-center text-muted-foreground">{text}</p>
}
