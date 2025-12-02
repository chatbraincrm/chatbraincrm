"use client"

import { useState, useEffect } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { CRMKanban } from "@/components/crm-kanban"
import { CreateDealModal } from "@/components/create-deal-modal"
import {
  getDefaultPipelineWithStages,
  type PipelineWithStages,
} from "@/modules/crm/actions"

export function CRMView() {
  const [pipeline, setPipeline] = useState<PipelineWithStages | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  const loadPipeline = async () => {
    setIsLoading(true)
    try {
      const data = await getDefaultPipelineWithStages()
      setPipeline(data)
    } catch (error) {
      console.error("Erro ao carregar pipeline:", error)
      setPipeline(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadPipeline()
  }, [])

  const handleRefresh = () => {
    loadPipeline()
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!pipeline) {
    return (
      <div className="flex items-center justify-center h-64 border-2 border-dashed border-border rounded-lg">
        <div className="text-center space-y-2">
          <p className="text-muted-foreground">
            Pipeline não encontrado. Execute o seed para criar.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">{pipeline.name}</h2>
          <p className="text-sm text-muted-foreground">
            {pipeline.stages.reduce((sum, stage) => sum + stage.deals.length, 0)}{" "}
            negócios em andamento
          </p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Novo negócio
        </Button>
      </div>

      <CRMKanban pipeline={pipeline} onRefresh={handleRefresh} />

      {isCreateModalOpen && (
        <CreateDealModal
          pipelineId={pipeline.id}
          stages={pipeline.stages}
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => {
            setIsCreateModalOpen(false)
            handleRefresh()
          }}
        />
      )}
    </div>
  )
}

