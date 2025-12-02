"use client"

import { useState } from "react"
import { Bot, User, Send, AlertCircle, Pause, Play, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import type { ConversationDetails } from "@/modules/inbox/actions"
import {
  sendHumanMessage,
  takeOverConversation,
  handoffToAI,
  disableAIForConversation,
  markHumanRequested,
} from "@/modules/inbox/actions"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"

interface InboxChatWindowProps {
  conversation: ConversationDetails | null
  isLoading: boolean
  onRefresh: () => void
}

export function InboxChatWindow({
  conversation,
  isLoading,
  onRefresh,
}: InboxChatWindowProps) {
  const [messageContent, setMessageContent] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [disableReason, setDisableReason] = useState("")
  const [isDisableDialogOpen, setIsDisableDialogOpen] = useState(false)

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
      await disableAIForConversation(
        conversation.id,
        disableReason.trim()
      )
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

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center border border-border rounded-lg">
        <p className="text-sm text-muted-foreground">Carregando conversa...</p>
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="h-full flex items-center justify-center border border-border rounded-lg">
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Selecione uma conversa para visualizar as mensagens
          </p>
        </div>
      </div>
    )
  }

  const isAIActive = conversation.currentHandler === "AI" && conversation.aiStatus === "ENABLED"
  const isAIDisabled = conversation.aiStatus === "DISABLED"

  return (
    <div className="h-full flex flex-col border border-border rounded-lg">
      {/* Cabeçalho */}
      <div className="p-4 border-b border-border space-y-3">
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
              <p className="text-xs text-muted-foreground">
                {conversation.channelName} • {conversation.channelType}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {conversation.currentHandler === "AI" ? (
            <Badge variant="default" className="text-xs">
              <Bot className="h-3 w-3 mr-1" />
              IA Atendendo
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs">
              <User className="h-3 w-3 mr-1" />
              Humano Atendendo
            </Badge>
          )}

          {isAIActive && (
            <Badge variant="outline" className="text-xs">
              Atendimento automatizado ativo
            </Badge>
          )}

          {conversation.humanRequested && (
            <Badge variant="destructive" className="text-xs">
              <AlertCircle className="h-3 w-3 mr-1" />
              Cliente solicitou humano
            </Badge>
          )}
        </div>

        {/* Controles de IA */}
        <div className="flex flex-wrap gap-2">
          {conversation.currentHandler === "AI" && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleTakeOver}
              className="text-xs"
            >
              <Pause className="h-3 w-3 mr-1" />
              Assumir atendimento (pausar IA)
            </Button>
          )}

          {conversation.currentHandler === "HUMAN" && !isAIDisabled && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleHandoffToAI}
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
      </div>

      {/* Corpo - Mensagens */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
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
                    <Badge variant="default" className="text-xs">
                      <Bot className="h-3 w-3 mr-1" />
                      IA ChatBrain
                    </Badge>
                  )}
                  {isOutgoing && (
                    <Badge variant="secondary" className="text-xs">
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
                  className={`rounded-lg p-3 max-w-[80%] ${
                    isIncoming
                      ? "bg-muted"
                      : isAI
                      ? "bg-primary text-primary-foreground"
                      : "bg-primary text-primary-foreground"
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
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground">
              Nenhuma mensagem nesta conversa ainda
            </p>
          </div>
        )}
      </div>

      {/* Rodapé - Área de digitação */}
      <div className="p-4 border-t border-border">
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
            disabled={isSending}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!messageContent.trim() || isSending}
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

