"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { updateWhatsappCrmSettings, getWhatsappCrmSettings } from "@/modules/whatsapp/whatsapp-crm-settings-actions"
import { useRouter } from "next/navigation"

interface Pipeline {
  id: string
  name: string
  isDefault: boolean
  stages: Array<{
    id: string
    name: string
    order: number
  }>
}

interface User {
  id: string
  name: string
  email: string
}

interface WhatsappCrmSettingsFormProps {
  initialSettings: {
    id: string
    workspaceId: string
    autoCreateDeal: boolean
    pipelineId: string | null
    stageId: string | null
    assignUserId: string | null
    tags: string[]
  } | null
  pipelines: Pipeline[]
  users: User[]
}

export function WhatsappCrmSettingsForm({
  initialSettings,
  pipelines,
  users,
}: WhatsappCrmSettingsFormProps) {
  const router = useRouter()
  const [autoCreateDeal, setAutoCreateDeal] = useState(initialSettings?.autoCreateDeal ?? false)
  const [pipelineId, setPipelineId] = useState<string | undefined>(initialSettings?.pipelineId || undefined)
  const [stageId, setStageId] = useState<string | undefined>(initialSettings?.stageId || undefined)
  const [assignUserId, setAssignUserId] = useState<string | undefined>(initialSettings?.assignUserId || undefined)
  const [tags, setTags] = useState<string>(initialSettings?.tags.join(", ") || "")
  const [isLoading, setIsLoading] = useState(false)

  // Filtrar stages baseado no pipeline selecionado
  const selectedPipeline = pipelines.find((p) => p.id === pipelineId)
  const availableStages = selectedPipeline?.stages || []

  // Quando o pipeline mudar, resetar o stage se não for válido
  useEffect(() => {
    if (pipelineId && stageId) {
      const isValidStage = availableStages.some((s) => s.id === stageId)
      if (!isValidStage) {
        setStageId(undefined)
      }
    }
  }, [pipelineId, stageId, availableStages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const tagsArray = tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      await updateWhatsappCrmSettings({
        autoCreateDeal,
        pipelineId: pipelineId || null,
        stageId: stageId || null,
        assignUserId: assignUserId || null,
        tags: tagsArray,
      })

      router.refresh()
      alert("Configurações salvas com sucesso!")
    } catch (error) {
      console.error("Erro ao salvar configurações:", error)
      alert(error instanceof Error ? error.message : "Erro ao salvar configurações. Tente novamente.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>Configurações de Integração</CardTitle>
          <CardDescription>
            Configure como os negócios serão criados automaticamente a partir
            das conversas do WhatsApp.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Toggle: Criar negócio automaticamente */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="autoCreateDeal" className="text-base">
                Criar negócio automaticamente
              </Label>
              <p className="text-sm text-gray-500">
                Quando ativado, um negócio será criado automaticamente para
                cada novo contato que enviar mensagem via WhatsApp.
              </p>
            </div>
            <Switch
              id="autoCreateDeal"
              checked={autoCreateDeal}
              onCheckedChange={setAutoCreateDeal}
            />
          </div>

          {autoCreateDeal && (
            <div className="space-y-4 pt-4 border-t">
              {/* Pipeline */}
              <div className="space-y-2">
                <Label htmlFor="pipelineId">Pipeline</Label>
                <Select
                  value={pipelineId || undefined}
                  onValueChange={setPipelineId}
                  required={autoCreateDeal}
                >
                  <SelectTrigger id="pipelineId">
                    <SelectValue placeholder="Selecione um pipeline" />
                  </SelectTrigger>
                  <SelectContent>
                    {pipelines.map((pipeline) => (
                      <SelectItem key={pipeline.id} value={pipeline.id}>
                        {pipeline.name}
                        {pipeline.isDefault && " (Padrão)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  Pipeline onde os negócios serão criados. Se não selecionado,
                  será usado o pipeline padrão.
                </p>
              </div>

              {/* Stage */}
              {pipelineId && (
                <div className="space-y-2">
                  <Label htmlFor="stageId">Etapa Inicial</Label>
                  <Select
                    value={stageId || undefined}
                    onValueChange={setStageId}
                    required={autoCreateDeal && !!pipelineId}
                    disabled={availableStages.length === 0}
                  >
                    <SelectTrigger id="stageId">
                      <SelectValue placeholder="Selecione uma etapa" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableStages.map((stage) => (
                        <SelectItem key={stage.id} value={stage.id}>
                          {stage.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500">
                    Etapa inicial onde os negócios serão criados. Se não
                    selecionado, será usada a primeira etapa do pipeline.
                  </p>
                </div>
              )}

              {/* Responsável */}
              <div className="space-y-2">
                <Label htmlFor="assignUserId">Responsável (Opcional)</Label>
                <Select
                  value={assignUserId || undefined}
                  onValueChange={(value) => setAssignUserId(value || undefined)}
                >
                  <SelectTrigger id="assignUserId">
                    <SelectValue placeholder="Nenhum (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  Usuário que será atribuído como responsável pelos negócios
                  criados automaticamente.
                </p>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label htmlFor="tags">Tags (Opcional)</Label>
                <Input
                  id="tags"
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="whatsapp, inbound, automático"
                />
                <p className="text-xs text-gray-500">
                  Tags que serão aplicadas aos negócios criados. Separe
                  múltiplas tags por vírgula (ex: whatsapp, inbound).
                </p>
              </div>
            </div>
          )}

          {/* Botão de salvar */}
          <div className="flex justify-end pt-4 border-t">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Salvando..." : "Salvar Configurações"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}

