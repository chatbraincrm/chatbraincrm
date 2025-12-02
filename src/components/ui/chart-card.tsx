import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

interface ChartCardProps {
  title: string
  description?: string
  children: React.ReactNode
  isLoading?: boolean
  isEmpty?: boolean
  emptyMessage?: string
}

export function ChartCard({
  title,
  description,
  children,
  isLoading = false,
  isEmpty = false,
  emptyMessage = "Ainda não há dados suficientes para este período.",
}: ChartCardProps) {
  return (
    <Card className="bg-card border border-border rounded-xl shadow-sm min-h-[360px] flex flex-col">
      <CardHeader className="pb-2 flex-shrink-0">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {description && (
          <CardDescription className="text-xs">{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex-1 flex flex-col min-h-0 p-4">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Skeleton className="h-full w-full min-h-[280px]" />
          </div>
        ) : isEmpty ? (
          <div className="flex items-center justify-center flex-1 min-h-[280px]">
            <p className="text-sm text-muted-foreground text-center px-4">
              {emptyMessage}
            </p>
          </div>
        ) : (
          <div className="flex-1 w-full">
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

