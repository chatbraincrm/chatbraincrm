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
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  createLeadForm,
  updateLeadForm,
  type CreateLeadFormInput,
} from "@/modules/crm/lead-form-actions"

type LeadFormModalProps = {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  form?: any
  pipelines: any[]
  users: any[]
}

export function LeadFormModal({
  isOpen,
  onClose,
  onSuccess,
  form,
  pipelines,
  users,
}: LeadFormModalProps) {
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [description, setDescription] = useState("")
  const [pipelineId, setPipelineId] = useState<string>("")
  const [stageId, setStageId] = useState<string>("")
  const [assignUserId, setAssignUserId] = useState<string>("")
  const [tags, setTags] = useState("")
  const [redirectUrl, setRedirectUrl] = useState("")
  const [active, setActive] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  // Filtrar stages do pipeline selecionado
  const selectedPipeline = pipelines.find((p) => p.id === pipelineId)
  const availableStages = selectedPipeline?.stages || []

  // Gerar slug a partir do nome
  useEffect(() => {
    if (!form && name) {
      const generatedSlug = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
      setSlug(generatedSlug)
    }
  }, [name, form])

  // Preencher campos se estiver editando
  useEffect(() => {
    if (form) {
      setName(form.name)
      setSlug(form.slug)
      setDescription(form.description || "")
      setPipelineId(form.pipelineId || "")
      setStageId(form.stageId || "")
      setAssignUserId(form.assignUserId || "")
      setTags(form.tags?.join(", ") || "")
      setRedirectUrl(form.redirectUrl || "")
      setActive(form.active ?? true)
    } else {
      // Resetar campos
      setName("")
      setSlug("")
      setDescription("")
      setPipelineId("")
      setStageId("")
      setAssignUserId("")
      setTags("")
      setRedirectUrl("")
      setActive(true)
    }
  }, [form, isOpen])

  const handleSubmit = async () => {
    if (!name.trim() || !slug.trim()) {
      alert("Nome e slug são obrigatórios")
      return
    }

    setIsLoading(true)
    try {
      const tagsArray = tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      const input: CreateLeadFormInput = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || undefined,
        pipelineId: pipelineId || undefined,
        stageId: stageId || undefined,
        assignUserId: assignUserId || undefined,
        tags: tagsArray,
        redirectUrl: redirectUrl.trim() || undefined,
        active,
      }

      if (form) {
        await updateLeadForm(form.id, input)
      } else {
        await createLeadForm(input)
      }

      onSuccess()
    } catch (error: any) {
      console.error("Erro ao salvar formulário:", error)
      alert(error.message || "Erro ao salvar formulário")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {form ? "Editar formulário" : "Criar formulário"}
          </DialogTitle>
          <DialogDescription>
            Configure o formulário de captura de leads
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="name">
              Nome do formulário <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Formulário Principal"
            />
          </div>

          <div>
            <Label htmlFor="slug">
              Slug (URL) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="lead-principal"
            />
            <p className="text-xs text-muted-foreground mt-1">
              URL: /forms/{slug || "..."}
            </p>
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição do formulário (opcional)"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="pipeline">Pipeline</Label>
              <Select value={pipelineId || undefined} onValueChange={(value) => {
                const newPipelineId = value === "__none__" ? "" : value
                setPipelineId(newPipelineId)
                // Resetar stage quando pipeline mudar
                if (newPipelineId !== pipelineId) {
                  setStageId("")
                }
              }}>
                <SelectTrigger id="pipeline">
                  <SelectValue placeholder="Selecione um pipeline" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhum</SelectItem>
                  {pipelines.map((pipeline) => (
                    <SelectItem key={pipeline.id} value={pipeline.id}>
                      {pipeline.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="stage">Etapa</Label>
              <Select
                value={stageId || undefined}
                onValueChange={(value) => setStageId(value === "__none__" ? "" : value)}
                disabled={!pipelineId}
              >
                <SelectTrigger id="stage">
                  <SelectValue placeholder={pipelineId ? "Selecione uma etapa" : "Selecione um pipeline primeiro"} />
                </SelectTrigger>
                <SelectContent>
                  {pipelineId && (
                    <>
                      <SelectItem value="__none__">Nenhuma</SelectItem>
                      {availableStages.map((stage: any) => (
                        <SelectItem key={stage.id} value={stage.id}>
                          {stage.name}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="assignUser">Usuário responsável</Label>
            <Select value={assignUserId || undefined} onValueChange={(value) => setAssignUserId(value === "__none__" ? "" : value)}>
              <SelectTrigger id="assignUser">
                <SelectValue placeholder="Selecione um usuário" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Nenhum</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="tags">Tags (separadas por vírgula)</Label>
            <Input
              id="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="form, landing-page, marketing"
            />
          </div>

          <div>
            <Label htmlFor="redirectUrl">URL de redirecionamento</Label>
            <Input
              id="redirectUrl"
              type="url"
              value={redirectUrl}
              onChange={(e) => setRedirectUrl(e.target.value)}
              placeholder="https://exemplo.com/obrigado"
            />
            <p className="text-xs text-muted-foreground mt-1">
              URL para redirecionar após o envio (opcional)
            </p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="active">Formulário ativo</Label>
              <p className="text-xs text-muted-foreground">
                Desative para pausar o formulário temporariamente
              </p>
            </div>
            <Switch id="active" checked={active} onCheckedChange={setActive} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? "Salvando..." : form ? "Salvar" : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

