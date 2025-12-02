"use client"

import { useState, useEffect } from "react"
import { Plus, Edit, Trash2, Eye, EyeOff } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  getAiConfigForCurrentWorkspace,
  updateAiConfig,
  updateAiConfigPermissions,
  updateAiConfigCalendars,
} from "@/modules/ai/config-actions"
import {
  listKnowledgeDocuments,
  createKnowledgeDocument,
  updateKnowledgeDocument,
  deleteKnowledgeDocument,
  type KnowledgeDocument,
  type CreateKnowledgeDocumentInput,
} from "@/modules/ai/knowledge-actions"
import { listCalendars } from "@/modules/calendar/actions"
import type { CalendarListItem } from "@/modules/calendar/actions"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"

export function AIConfigView() {
  const [isLoading, setIsLoading] = useState(true)
  const [aiConfig, setAiConfig] = useState<any>(null)
  const [calendars, setCalendars] = useState<CalendarListItem[]>([])
  const [knowledgeDocs, setKnowledgeDocs] = useState<KnowledgeDocument[]>([])
  const [isSaving, setIsSaving] = useState(false)

  // Estados para formulários
  const [showApiKey, setShowApiKey] = useState(false)
  const [apiKeyValue, setApiKeyValue] = useState("")
  const [modelValue, setModelValue] = useState("gpt-4o-mini")
  const [temperatureValue, setTemperatureValue] = useState([0.3])
  const [maxTokensValue, setMaxTokensValue] = useState(1024)
  const [systemPromptValue, setSystemPromptValue] = useState("")
  const [isEnabledValue, setIsEnabledValue] = useState(true)
  const [autoStartValue, setAutoStartValue] = useState(true)

  // Estados para permissões
  const [canSchedule, setCanSchedule] = useState(false)
  const [canReschedule, setCanReschedule] = useState(false)
  const [canCancel, setCanCancel] = useState(false)
  const [selectedCalendarIds, setSelectedCalendarIds] = useState<string[]>([])

  // Estados para Knowledge Documents
  const [isKnowledgeModalOpen, setIsKnowledgeModalOpen] = useState(false)
  const [editingDoc, setEditingDoc] = useState<KnowledgeDocument | null>(null)
  const [docTitle, setDocTitle] = useState("")
  const [docContent, setDocContent] = useState("")
  const [docTags, setDocTags] = useState("")
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null)

  useEffect(() => {
    loadData().catch((error) => {
      console.error("Erro ao carregar dados:", error)
    })
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [config, calendarsData, docs] = await Promise.all([
        getAiConfigForCurrentWorkspace(),
        listCalendars(),
        listKnowledgeDocuments(),
      ])
      setAiConfig(config)
      setCalendars(calendarsData)
      setKnowledgeDocs(docs)

      if (config) {
        setModelValue(config.defaultModel)
        setTemperatureValue([config.temperature])
        setMaxTokensValue(config.maxTokens)
        setSystemPromptValue(config.systemPrompt || "")
        setIsEnabledValue(config.isEnabled)
        setAutoStartValue(config.autoStartOnNewConversations)
        setCanSchedule(config.canScheduleAppointments)
        setCanReschedule(config.canRescheduleAppointments)
        setCanCancel(config.canCancelAppointments)
        setSelectedCalendarIds(config.allowedCalendarIds || [])
      }
    } catch (error) {
      console.error("Erro ao carregar configurações:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveConfig = async () => {
    setIsSaving(true)
    try {
      await updateAiConfig({
        openaiApiKey: apiKeyValue || undefined,
        defaultModel: modelValue,
        temperature: temperatureValue[0],
        maxTokens: maxTokensValue,
        systemPrompt: systemPromptValue,
        isEnabled: isEnabledValue,
        autoStartOnNewConversations: autoStartValue,
      })
      setApiKeyValue("") // Limpar após salvar
      await loadData()
    } catch (error) {
      console.error("Erro ao salvar configurações:", error)
      alert("Erro ao salvar configurações. Tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleSavePermissions = async () => {
    setIsSaving(true)
    try {
      await Promise.all([
        updateAiConfigPermissions(canSchedule, canReschedule, canCancel),
        updateAiConfigCalendars(selectedCalendarIds),
      ])
      await loadData()
    } catch (error) {
      console.error("Erro ao salvar permissões:", error)
      alert("Erro ao salvar permissões. Tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleOpenKnowledgeModal = (doc?: KnowledgeDocument) => {
    if (doc) {
      setEditingDoc(doc)
      setDocTitle(doc.title)
      setDocContent(doc.content)
      setDocTags(doc.tags || "")
    } else {
      setEditingDoc(null)
      setDocTitle("")
      setDocContent("")
      setDocTags("")
    }
    setIsKnowledgeModalOpen(true)
  }

  const handleSaveKnowledgeDoc = async () => {
    if (!docTitle.trim() || !docContent.trim()) {
      alert("Título e conteúdo são obrigatórios")
      return
    }

    setIsSaving(true)
    try {
      const input: CreateKnowledgeDocumentInput = {
        title: docTitle.trim(),
        content: docContent.trim(),
        tags: docTags.trim() || undefined,
        sourceType: "manual",
      }

      if (editingDoc) {
        await updateKnowledgeDocument(editingDoc.id, input)
      } else {
        await createKnowledgeDocument(input)
      }

      setIsKnowledgeModalOpen(false)
      await loadData()
    } catch (error) {
      console.error("Erro ao salvar documento:", error)
      alert("Erro ao salvar documento. Tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteKnowledgeDoc = async () => {
    if (!deletingDocId) return

    setIsSaving(true)
    try {
      await deleteKnowledgeDocument(deletingDocId)
      setDeletingDocId(null)
      await loadData()
    } catch (error) {
      console.error("Erro ao excluir documento:", error)
      alert("Erro ao excluir documento. Tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleCalendarToggle = (calendarId: string) => {
    setSelectedCalendarIds((prev) =>
      prev.includes(calendarId)
        ? prev.filter((id) => id !== calendarId)
        : [...prev, calendarId]
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!aiConfig) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">
            Configuração de IA não encontrada. Execute o seed para criar.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-6">
      {/* 4.1. Configurações do Modelo */}
      <Card>
        <CardHeader>
          <CardTitle>Configurações da IA</CardTitle>
          <CardDescription>
            Configure a chave da OpenAI e parâmetros do modelo
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="openai-key">Chave da API OpenAI</Label>
            <div className="flex gap-2">
              <Input
                id="openai-key"
                type={showApiKey ? "text" : "password"}
                placeholder={aiConfig.hasApiKey ? aiConfig.openaiApiKey : "sk-..."}
                value={apiKeyValue}
                onChange={(e) => setApiKeyValue(e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {aiConfig.hasApiKey
                ? "Digite uma nova chave para substituir a atual"
                : "Digite sua chave da API OpenAI. Ela será mascarada após salvar."}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="model">Modelo Padrão</Label>
            <Select value={modelValue} onValueChange={setModelValue}>
              <SelectTrigger id="model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gpt-4o-mini">gpt-4o-mini</SelectItem>
                <SelectItem value="gpt-4o">gpt-4o</SelectItem>
                <SelectItem value="gpt-4-turbo">gpt-4-turbo</SelectItem>
                <SelectItem value="gpt-3.5-turbo">gpt-3.5-turbo</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="temperature">
              Temperatura: {temperatureValue[0].toFixed(1)}
            </Label>
            <Slider
              id="temperature"
              min={0}
              max={2}
              step={0.1}
              value={temperatureValue}
              onValueChange={setTemperatureValue}
            />
            <p className="text-xs text-muted-foreground">
              Valores menores (0.1-0.3) geram respostas mais focadas. Valores maiores (0.7-1.0) geram respostas mais criativas.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="max-tokens">Máximo de Tokens</Label>
            <Input
              id="max-tokens"
              type="number"
              min={100}
              max={4000}
              value={maxTokensValue}
              onChange={(e) => setMaxTokensValue(Number(e.target.value))}
            />
            <p className="text-xs text-muted-foreground">
              Limite de tokens na resposta da IA (1 token ≈ 4 caracteres)
            </p>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>IA habilitada para este workspace</Label>
              <p className="text-sm text-muted-foreground">
                Liga ou desliga a IA para todo o workspace
              </p>
            </div>
            <Switch checked={isEnabledValue} onCheckedChange={setIsEnabledValue} />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Iniciar IA automaticamente em novas conversas</Label>
              <p className="text-sm text-muted-foreground">
                A IA inicia automaticamente em novas conversas
              </p>
            </div>
            <Switch checked={autoStartValue} onCheckedChange={setAutoStartValue} />
          </div>

          <Button onClick={handleSaveConfig} disabled={isSaving} className="w-full">
            {isSaving ? "Salvando..." : "Salvar configurações"}
          </Button>
        </CardContent>
      </Card>

      {/* 4.2. Prompt do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle>Prompt Principal da IA</CardTitle>
          <CardDescription>
            Defina o comportamento e personalidade da IA
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="system-prompt">Prompt do Sistema</Label>
            <Textarea
              id="system-prompt"
              placeholder="Você é um assistente virtual..."
              value={systemPromptValue}
              onChange={(e) => setSystemPromptValue(e.target.value)}
              rows={10}
            />
            <p className="text-xs text-muted-foreground">
              Este prompt define o comportamento do agente (linguagem, tom, regras, etc.)
            </p>
          </div>
          <Button onClick={handleSaveConfig} disabled={isSaving} className="w-full">
            {isSaving ? "Salvando..." : "Salvar prompt"}
          </Button>
        </CardContent>
      </Card>

      {/* 4.3. Permissões de Agenda */}
      <Card>
        <CardHeader>
          <CardTitle>Permissões de Agenda</CardTitle>
          <CardDescription>
            Controle o que a IA pode fazer com compromissos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>IA pode agendar compromissos</Label>
              <p className="text-sm text-muted-foreground">
                Permite que a IA crie novos agendamentos
              </p>
            </div>
            <Switch checked={canSchedule} onCheckedChange={setCanSchedule} />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>IA pode remarcar compromissos</Label>
              <p className="text-sm text-muted-foreground">
                Permite que a IA altere datas de agendamentos existentes
              </p>
            </div>
            <Switch checked={canReschedule} onCheckedChange={setCanReschedule} />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>IA pode cancelar compromissos</Label>
              <p className="text-sm text-muted-foreground">
                Permite que a IA cancele agendamentos
              </p>
            </div>
            <Switch checked={canCancel} onCheckedChange={setCanCancel} />
          </div>

          <Separator />

          <div className="space-y-3">
            <Label>Calendários que a IA pode utilizar:</Label>
            {calendars.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum calendário disponível. Crie calendários na página de Calendário.
              </p>
            ) : (
              <div className="space-y-2">
                {calendars.map((calendar) => (
                  <div
                    key={calendar.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: calendar.color || "#3B82F6" }}
                      />
                      <div>
                        <p className="text-sm font-medium">{calendar.name}</p>
                        <p className="text-xs text-muted-foreground">{calendar.type}</p>
                      </div>
                    </div>
                    <Switch
                      checked={selectedCalendarIds.includes(calendar.id)}
                      onCheckedChange={() => handleCalendarToggle(calendar.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button onClick={handleSavePermissions} disabled={isSaving} className="w-full">
            {isSaving ? "Salvando..." : "Salvar permissões"}
          </Button>
        </CardContent>
      </Card>

      {/* 4.4. Base de Conhecimento */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Base de Conhecimento</CardTitle>
              <CardDescription>
                Documentos que a IA usa como contexto para responder
              </CardDescription>
            </div>
            <Button onClick={() => handleOpenKnowledgeModal()}>
              <Plus className="h-4 w-4 mr-2" />
              Novo documento
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {knowledgeDocs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhum documento criado ainda. Clique em "Novo documento" para começar.
            </p>
          ) : (
            <div className="space-y-3">
              {knowledgeDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-start justify-between p-4 rounded-lg border border-border"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{doc.title}</h4>
                    {doc.tags && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Tags: {doc.tags}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      Criado em {format(new Date(doc.createdAt), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenKnowledgeModal(doc)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingDocId(doc.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Knowledge Document */}
      <Dialog open={isKnowledgeModalOpen} onOpenChange={setIsKnowledgeModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingDoc ? "Editar Documento" : "Novo Documento"}
            </DialogTitle>
            <DialogDescription>
              Adicione informações que a IA usará como contexto
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="doc-title">Título *</Label>
              <Input
                id="doc-title"
                placeholder="Ex: Sobre o ChatBrain"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-tags">Tags (separadas por vírgula)</Label>
              <Input
                id="doc-tags"
                placeholder="Ex: produto, atendimento, regras"
                value={docTags}
                onChange={(e) => setDocTags(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-content">Conteúdo *</Label>
              <Textarea
                id="doc-content"
                placeholder="Digite o conteúdo do documento..."
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                rows={12}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsKnowledgeModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveKnowledgeDoc} disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alert Dialog para deletar */}
      <AlertDialog open={!!deletingDocId} onOpenChange={(open) => !open && setDeletingDocId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir documento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O documento será permanentemente removido.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteKnowledgeDoc} className="bg-destructive">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
