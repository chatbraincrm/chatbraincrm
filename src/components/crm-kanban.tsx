"use client"

import { useState } from "react"
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { CRMStageColumn } from "@/components/crm-stage-column"
import { CRMDealCard } from "@/components/crm-deal-card"
import { moveDeal } from "@/modules/crm/actions"
import type { PipelineWithStages, DealListItem } from "@/modules/crm/actions"

interface CRMKanbanProps {
  pipeline: PipelineWithStages
  onRefresh: () => void
}

export function CRMKanban({ pipeline, onRefresh }: CRMKanbanProps) {
  const [activeDeal, setActiveDeal] = useState<DealListItem | null>(null)
  const [isMoving, setIsMoving] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event
    const dealId = active.id as string

    // Encontrar o deal em qualquer stage
    for (const stage of pipeline.stages) {
      const deal = stage.deals.find((d) => d.id === dealId)
      if (deal) {
        setActiveDeal(deal)
        break
      }
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveDeal(null)

    if (!over) return

    const dealId = active.id as string
    const targetStageId = over.id as string

    // Verificar se o deal está sendo movido para um stage diferente
    const currentStage = pipeline.stages.find((stage) =>
      stage.deals.some((deal) => deal.id === dealId)
    )

    if (!currentStage || currentStage.id === targetStageId) {
      return
    }

    setIsMoving(true)
    try {
      await moveDeal(dealId, targetStageId)
      onRefresh()
    } catch (error) {
      console.error("Erro ao mover deal:", error)
      alert("Erro ao mover negócio. Tente novamente.")
    } finally {
      setIsMoving(false)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: "600px" }}>
        {pipeline.stages.map((stage) => (
          <CRMStageColumn
            key={stage.id}
            stage={stage}
            deals={stage.deals}
          />
        ))}
      </div>

      <DragOverlay>
        {activeDeal ? (
          <div className="opacity-90">
            <CRMDealCard deal={activeDeal} isDragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

