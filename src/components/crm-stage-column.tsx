"use client"

import { useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { CRMDealCard } from "@/components/crm-deal-card"
import type { StageWithDeals, DealListItem } from "@/modules/crm/actions"

interface CRMStageColumnProps {
  stage: StageWithDeals
  deals: DealListItem[]
}

export function CRMStageColumn({ stage, deals }: CRMStageColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage.id,
  })

  const dealIds = deals.map((deal) => deal.id)

  return (
    <Card
      ref={setNodeRef}
      className={`flex-shrink-0 w-80 flex flex-col ${
        isOver ? "ring-2 ring-primary" : ""
      }`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">{stage.name}</CardTitle>
          <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
            {deals.length}
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full px-3">
          <SortableContext items={dealIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-2 pb-4">
              {deals.map((deal) => (
                <CRMDealCard key={deal.id} deal={deal} />
              ))}
              {deals.length === 0 && (
                <div className="flex items-center justify-center h-32 text-sm text-muted-foreground border-2 border-dashed border-border rounded-lg">
                  Nenhum negócio
                </div>
              )}
            </div>
          </SortableContext>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

