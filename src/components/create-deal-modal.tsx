"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createDeal } from "@/modules/crm/actions"
import type { StageWithDeals } from "@/modules/crm/actions"

interface CreateDealModalProps {
  pipelineId: string
  stages: StageWithDeals[]
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  initialData?: {
    title?: string
    contactId?: string
    conversationId?: string
  }
}

export function CreateDealModal({
  pipelineId,
  stages,
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: CreateDealModalProps) {
  const [title, setTitle] = useState("")
  const [value, setValue] = useState("")
  const [selectedStageId, setSelectedStageId] = useState("")
  const [contactId, setContactId] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (isOpen) {
      // Resetar formulário
      setTitle(initialData?.title || "")
      setValue("")
      setContactId(initialData?.contactId || "")
      // Selecionar primeiro stage por padrão
      if (stages.length > 0) {
        setSelectedStageId(stages[0].id)
      }
    }
  }, [isOpen, initialData, stages])

  const handleSubmit = async () => {
    if (!title.trim()) {
      alert("Título é obrigatório")
      return
    }

    if (!selectedStageId) {
      alert("Selecione um estágio")
      return
    }

    setIsLoading(true)
    try {
      const valueCents = value
        ? Math.round(parseFloat(value.replace(/[^\d,.-]/g, "").replace(",", ".")) * 100)
        : undefined

      await createDeal({
        pipelineId,
        stageId: selectedStageId,
        title: title.trim(),
        valueCents,
        currency: "BRL",
        contactId: contactId || initialData?.contactId || undefined,
        conversationId: initialData?.conversationId || undefined,
      })
      onSuccess()
    } catch (error) {
      console.error("Erro ao criar deal:", error)
      alert("Erro ao criar negócio. Tente novamente.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo Negócio</DialogTitle>
          <DialogDescription>
            Crie um novo negócio no pipeline
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              placeholder="Ex: Oportunidade - Cliente ABC"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="value">Valor (R$)</Label>
            <Input
              id="value"
              type="text"
              placeholder="Ex: 5000,00"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Digite o valor em reais (opcional)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="stage">Estágio Inicial *</Label>
            <Select value={selectedStageId} onValueChange={setSelectedStageId}>
              <SelectTrigger id="stage">
                <SelectValue placeholder="Selecione um estágio" />
              </SelectTrigger>
              <SelectContent>
                {stages.map((stage) => (
                  <SelectItem key={stage.id} value={stage.id}>
                    {stage.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact">Contato (opcional)</Label>
            <Input
              id="contact"
              placeholder="ID do contato"
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              A seleção de contato será melhorada em breve
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? "Criando..." : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

