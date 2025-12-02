"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Bot, User, Send, AlertCircle, Pause, Play, X, Briefcase, Clock, Info, Calendar, Pencil } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import type { ConversationDetails } from "@/modules/inbox/actions"
import {
  sendHumanMessage,
  takeOverConversation,
  handoffToAI,
  disableAIForConversation,
  markHumanRequested,
  setConversationHandler,
  toggleConversationAiStatus,
  updateConversationDepartment,
} from "@/modules/inbox/actions"
import { getActiveWorkspaceDepartments } from "@/modules/departments/departments"
import type { Department } from "@/modules/departments/departments"
import { requestAIReply } from "@/modules/inbox/ai-actions"
import { getDefaultPipelineWithStages } from "@/modules/crm/actions"
import { CreateDealModal } from "@/components/create-deal-modal"
import { getDealByConversationId } from "@/modules/crm/inbox-integration"
import { getAIAllowedCalendars, createTestAppointment } from "@/modules/calendar/ai-scheduling"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"
import { Switch } from "@/components/ui/switch"

interface InboxChatPanelProps {
  workspaceId: string
  conversation: ConversationDetails | null
  isLoading: boolean
  onRefresh: () => void
  onShowLeadDetails?: () => void
}

export function InboxChatPanel({
  workspaceId,
  conversation,
  isLoading,
  onRefresh,
  onShowLeadDetails,
}: InboxChatPanelProps) {
  const [messageContent, setMessageContent] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isAIReplying, setIsAIReplying] = useState(false)
  const [disableReason, setDisableReason] = useState("")
  const [isDisableDialogOpen, setIsDisableDialogOpen] = useState(false)
  const [isCreateDealModalOpen, setIsCreateDealModalOpen] = useState(false)
  const [pipelineData, setPipelineData] = useState<any>(null)
  const [associatedDeal, setAssociatedDeal] = useState<{ id: string; title: string } | null>(null)
  const [allowedCalendars, setAllowedCalendars] = useState<Array<{ id: string; name: string; color: string | null }>>([])
  const [isCreatingTestAppointment, setIsCreatingTestAppointment] = useState(false)
  const [departments, setDepartments] = useState<Department[]>([])
  const [isUpdatingDepartment, setIsUpdatingDepartment] = useState(false)

  const handleSendMessage = async () => {
    if (!conversation || !messageContent.trim()) return

    setIsSending(true)
    try {
      await sendHumanMessage(conversation.id, messageContent.trim())
      setMessageContent("")
      onRefresh()
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error)
    } finally {
      setIsSending(false)
    }
  }

  const handleTakeOver = async () => {
    if (!conversation) return
    try {
      await takeOverConversation(conversation.id)
      onRefresh()
    } catch (error) {
      console.error("Erro ao assumir conversa:", error)
    }
  }

  const handleHandoffToAI = async () => {
    if (!conversation) return
    try {
      await handoffToAI(conversation.id)
      onRefresh()
    } catch (error) {
      console.error("Erro ao devolver para IA:", error)
    }
  }

  const handleDisableAI = async () => {
    if (!conversation || !disableReason.trim()) return
    try {
      await disableAIForConversation(conversation.id, disableReason.trim())
      setIsDisableDialogOpen(false)
      setDisableReason("")
      onRefresh()
    } catch (error) {
      console.error("Erro ao desativar IA:", error)
    }
  }

  const handleMarkHumanRequested = async () => {
    if (!conversation) return
    try {
      await markHumanRequested(conversation.id)
      onRefresh()
    } catch (error) {
      console.error("Erro ao marcar solicitação:", error)
    }
  }

  const handleAIReply = async () => {
    if (!conversation) return
    setIsAIReplying(true)
    try {
      await requestAIReply(conversation.id)
      onRefresh()
    } catch (error) {
      console.error("Erro ao gerar resposta da IA:", error)
      alert("Erro ao gerar resposta da IA. Tente novamente.")
    } finally {
      setIsAIReplying(false)
    }
  }

  // Verificar se há Deal associado quando a conversa muda
  useEffect(() => {
    if (conversation?.id) {
      getDealByConversationId(conversation.id)
        .then((deal) => setAssociatedDeal(deal))
        .catch((error) => {
          console.error("Erro ao buscar deal:", error)
          setAssociatedDeal(null)
        })
    } else {
      setAssociatedDeal(null)
    }
  }, [conversation?.id])

  // Carregar calendários permitidos
  useEffect(() => {
    getAIAllowedCalendars()
      .then((calendars) => setAllowedCalendars(calendars))
      .catch((error) => {
        console.error("Erro ao carregar calendários permitidos:", error)
        setAllowedCalendars([])
      })
  }, [])

  // Carregar departamentos
  useEffect(() => {
    async function loadDepartments() {
      try {
        const depts = await getActiveWorkspaceDepartments(workspaceId)
        setDepartments(depts)
      } catch (error) {
        console.error("Erro ao carregar departamentos:", error)
        setDepartments([])
      }
    }
    if (workspaceId) {
      loadDepartments()
    }
  }, [workspaceId])

  const handleDepartmentChange = async (departmentId: string | null) => {
    if (!conversation) return
    setIsUpdatingDepartment(true)
    try {
      await updateConversationDepartment(conversation.id, departmentId)
      onRefresh()
      // eslint-disable-next-line no-alert
      alert("Departamento atualizado com sucesso")
    } catch (error: any) {
      console.error("Erro ao atualizar departamento:", error)
      // eslint-disable-next-line no-alert
      alert(`Erro ao atualizar departamento: ${error.message}`)
    } finally {
      setIsUpdatingDepartment(false)
    }
  }

  const handleCreateTestAppointment = async () => {
    if (!conversation || allowedCalendars.length === 0) {
      alert("Nenhum calendário permitido disponível. Configure as permissões de agendamento em /app/ai")
      return
    }

    setIsCreatingTestAppointment(true)
    try {
      const calendarId = allowedCalendars[0].id
      const now = new Date()
      const start = new Date(now.getTime() + 60 * 60 * 1000) // +1 hora
      const end = new Date(now.getTime() + 90 * 60 * 1000) // +1h30

      const result = await createTestAppointment({
        conversationId: conversation.id,
        contactId: conversation.contactId,
        calendarId,
        title: `Agendamento de teste – ${conversation.contactName}`,
        start,
        end,
      })

      alert(`Agendamento criado com sucesso!\n\nTítulo: ${result.title}\nInício: ${new Date(result.startDate).toLocaleString("pt-BR")}\nFim: ${new Date(result.endDate).toLocaleString("pt-BR")}`)
      onRefresh()
    } catch (error: any) {
      console.error("Erro ao criar agendamento de teste:", error)
      alert(`Erro ao criar agendamento: ${error.message}`)
    } finally {
      setIsCreatingTestAppointment(false)
    }
  }

  if (isLoading) {
    return (
      <Card className="h-full flex flex-col">
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="flex-1 space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (!conversation) {
    return (
      <Card className="h-full flex flex-col">
        <CardContent className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-lg font-medium">Selecione uma conversa</p>
            <p className="text-sm text-muted-foreground">
              Escolha uma conversa para visualizar as mensagens
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const isAIActive = conversation.currentHandler === "AI" && conversation.aiStatus === "ENABLED"
  const isAIDisabled = conversation.aiStatus === "DISABLED"

  return (
    <Card className="h-full flex flex-col bg-card border border-border rounded-xl shadow-sm">
      {/* Cabeçalho */}
      <CardHeader className="space-y-3 border-b border-border bg-muted/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src="" />
              <AvatarFallback>
                {conversation.contactName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold">{conversation.contactName}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Badge className="text-xs bg-accent/10 text-accent border border-accent/20">
                  {conversation.channelName || 
                   (conversation.channelType === "WHATSAPP_OFFICIAL" ? "WhatsApp Oficial" :
                    conversation.channelType === "WHATSAPP_UNOFFICIAL" ? "WhatsApp" :
                    conversation.channelType === "INSTAGRAM_DM" ? "Instagram" :
                    conversation.channelType === "FACEBOOK_MESSENGER" ? "Messenger" :
                    conversation.channelType === "INTERNAL_WEBCHAT" ? "Webchat" :
                    conversation.channelType)}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  • {conversation.channelType}
                </span>
              </div>
            </div>
          </div>
          {onShowLeadDetails && (
            <Button
              size="sm"
              variant="outline"
              onClick={onShowLeadDetails}
              className="lg:hidden text-xs"
            >
              <Info className="h-3 w-3 mr-1" />
              Detalhes
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {conversation.currentHandler === "AI" ? (
            <Badge className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100">
              <Bot className="h-3 w-3 mr-1" />
              IA Atendendo
            </Badge>
          ) : (
            <Badge className="text-xs bg-sky-50 text-sky-700 border border-sky-100">
              <User className="h-3 w-3 mr-1" />
              Humano Atendendo
            </Badge>
          )}

          {isAIActive && (
            <Badge className="text-xs bg-accent/10 text-accent border border-accent/20">
              Atendimento automatizado ativo
            </Badge>
          )}

          {conversation.humanRequested && (
            <Badge className="text-xs bg-red-50 text-red-700 border border-red-100">
              <AlertCircle className="h-3 w-3 mr-1" />
              Cliente solicitou humano
            </Badge>
          )}

          {/* Badge de Departamento - sempre exibir */}
          {conversation.departmentName ? (
            <Badge
              className="text-xs border"
              style={{
                backgroundColor: conversation.departmentColor
                  ? `${conversation.departmentColor}15`
                  : undefined,
                color: conversation.departmentColor || undefined,
                borderColor: conversation.departmentColor
                  ? `${conversation.departmentColor}40`
                  : undefined,
                opacity: conversation.departmentIsActive === false ? 0.6 : 1,
              }}
              title={
                conversation.departmentIsActive === false
                  ? `${conversation.departmentName} (inativo)`
                  : conversation.departmentName
              }
            >
              {conversation.departmentName}
              {conversation.departmentIsActive === false && " (inativo)"}
            </Badge>
          ) : (
            <Badge className="text-xs bg-gray-50 text-gray-600 border border-gray-200">
              Sem departamento
            </Badge>
          )}

          {associatedDeal && (
            <Link href="/app/crm">
              <Badge className="text-xs cursor-pointer bg-accent/10 text-accent border border-accent/20 hover:bg-accent/20">
                <Briefcase className="h-3 w-3 mr-1" />
                Ver negócio no CRM
              </Badge>
            </Link>
          )}
        </div>

        {/* Seção de Departamento com edição */}
        <div className="flex items-center gap-2 pt-2 border-t border-border">
          <Label className="text-xs text-muted-foreground whitespace-nowrap">
            Departamento:
          </Label>
          <Select
            value={conversation.departmentId || "none"}
            onValueChange={(value) =>
              handleDepartmentChange(value === "none" ? null : value)
            }
            disabled={isUpdatingDepartment}
          >
            <SelectTrigger className="h-8 text-xs flex-1">
              <SelectValue placeholder="Sem departamento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem departamento</SelectItem>
              {departments.length > 0 ? (
                departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.name}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="empty" disabled>
                  Nenhum departamento configurado
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Botão de teste para criar agendamento */}
        {allowedCalendars.length > 0 && (
          <div className="flex justify-end pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCreateTestAppointment}
              disabled={isCreatingTestAppointment}
              className="text-xs"
            >
              <Calendar className="h-3 w-3 mr-1" />
              {isCreatingTestAppointment ? "Criando..." : "Criar agendamento de teste"}
            </Button>
          </div>
        )}

        {/* Controles de IA */}
        <div className="flex flex-wrap gap-2 pt-2">
          {conversation.currentHandler === "AI" && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  if (!conversation) return
                  try {
                    await setConversationHandler(conversation.id, "HUMAN")
                    onRefresh()
                  } catch (error) {
                    console.error("Erro ao assumir atendimento:", error)
                    alert("Erro ao assumir atendimento. Tente novamente.")
                  }
                }}
                className="text-xs"
              >
                <Pause className="h-3 w-3 mr-1" />
                Assumir como humano
              </Button>
              <div className="flex items-center gap-2 px-2 py-1 border rounded-md">
                <Switch
                  checked={conversation.aiStatus === "ENABLED"}
                  onCheckedChange={async (checked) => {
                    if (!conversation) return
                    try {
                      await toggleConversationAiStatus(conversation.id, checked)
                      onRefresh()
                    } catch (error) {
                      console.error("Erro ao alterar status da IA:", error)
                      alert("Erro ao alterar status da IA. Tente novamente.")
                    }
                  }}
                />
                <Label htmlFor="ai-auto" className="text-xs cursor-pointer">
                  IA automática
                </Label>
              </div>
            </>
          )}

          {conversation.currentHandler === "HUMAN" && !isAIDisabled && (
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                if (!conversation) return
                try {
                  await setConversationHandler(conversation.id, "AI")
                  onRefresh()
                } catch (error) {
                  console.error("Erro ao devolver para IA:", error)
                  alert("Erro ao devolver para IA. Verifique se a IA está habilitada no workspace.")
                }
              }}
              className="text-xs"
            >
              <Play className="h-3 w-3 mr-1" />
              Devolver para IA
            </Button>
          )}

          {!isAIDisabled && (
            <Dialog open={isDisableDialogOpen} onOpenChange={setIsDisableDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="text-xs">
                  <X className="h-3 w-3 mr-1" />
                  Desativar IA nesta conversa
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Desativar IA</DialogTitle>
                  <DialogDescription>
                    A IA será desativada definitivamente nesta conversa. Você
                    pode informar um motivo (opcional).
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="reason">Motivo (opcional)</Label>
                    <Textarea
                      id="reason"
                      placeholder="Ex: Solicitado pelo cliente"
                      value={disableReason}
                      onChange={(e) => setDisableReason(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsDisableDialogOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button onClick={handleDisableAI}>Desativar IA</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {!conversation.humanRequested && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleMarkHumanRequested}
              className="text-xs"
            >
              <AlertCircle className="h-3 w-3 mr-1" />
              Marcar que cliente pediu humano
            </Button>
          )}
        </div>
      </CardHeader>

      {/* Corpo - Mensagens */}
      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4 space-y-4">
            {conversation.messages && conversation.messages.length > 0 ? (
              conversation.messages.map((msg) => {
                const isIncoming = msg.direction === "INCOMING"
                const isAI = msg.direction === "AI"
                const isOutgoing = msg.direction === "OUTGOING"

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      isIncoming ? "" : "flex-row-reverse"
                    }`}
                  >
                    <Avatar>
                      <AvatarImage src="" />
                      <AvatarFallback>
                        {isIncoming
                          ? conversation.contactName.charAt(0).toUpperCase()
                          : isAI
                          ? "IA"
                          : msg.authorName?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div
                      className={`flex-1 flex flex-col ${
                        isIncoming ? "items-start" : "items-end"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {isAI && (
                          <Badge className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100">
                            <Bot className="h-3 w-3 mr-1" />
                            IA ChatBrain
                          </Badge>
                        )}
                        {isOutgoing && !isAI && (
                          <Badge className="text-xs bg-sky-50 text-sky-700 border border-sky-100">
                            <User className="h-3 w-3 mr-1" />
                            {msg.authorName || "Você"}
                          </Badge>
                        )}
                        {isIncoming && (
                          <span className="text-sm font-medium">
                            {conversation.contactName}
                          </span>
                        )}
                      </div>
                      <div
                        className={`rounded-2xl px-3 py-2 max-w-[70%] ${
                          isIncoming
                            ? "bg-muted border border-border text-foreground"
                            : isAI
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-primary text-primary-foreground shadow-sm"
                        }`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                      </div>
                      <span className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(msg.sentAt), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </span>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="flex items-center justify-center h-full py-8">
                <p className="text-sm text-muted-foreground">
                  Nenhuma mensagem nesta conversa ainda
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>

      {/* Rodapé - Área de digitação */}
      <div className="p-4 border-t space-y-2">
        {/* Botão Responder com IA */}
        {(isAIActive || conversation.currentHandler === "HUMAN") && (
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={handleAIReply}
              disabled={isAIReplying}
              className="text-xs"
            >
              <Bot className="h-3 w-3 mr-1" />
              {isAIReplying ? "Gerando resposta..." : "Responder com IA"}
            </Button>
          </div>
        )}
        
        <div className="flex items-center gap-2">
          <Input
            type="text"
            placeholder="Digite sua mensagem..."
            value={messageContent}
            onChange={(e) => setMessageContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSendMessage()
              }
            }}
            disabled={isSending || isAIReplying}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!messageContent.trim() || isSending || isAIReplying}
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Modal de Criar Deal */}
      {isCreateDealModalOpen && pipelineData && conversation && (
        <CreateDealModal
          pipelineId={pipelineData.id}
          stages={pipelineData.stages}
          isOpen={isCreateDealModalOpen}
          onClose={() => {
            setIsCreateDealModalOpen(false)
            setPipelineData(null)
          }}
          onSuccess={() => {
            setIsCreateDealModalOpen(false)
            setPipelineData(null)
            // Recarregar deal associado
            if (conversation?.id) {
              getDealByConversationId(conversation.id)
                .then((deal) => setAssociatedDeal(deal))
                .catch(() => setAssociatedDeal(null))
            }
          }}
          initialData={{
            title: conversation.contactName
              ? `${conversation.contactName} – oportunidade`
              : "Novo negócio",
            contactId: conversation.contactId || undefined,
            conversationId: conversation.id,
          }}
        />
      )}
    </Card>
  )
}

