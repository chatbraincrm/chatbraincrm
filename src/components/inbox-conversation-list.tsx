"use client"

import { Bot, User, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import type { ConversationListItem } from "@/modules/inbox/actions"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"

interface InboxConversationListProps {
  conversations: ConversationListItem[]
  selectedConversationId: string | undefined
  isLoading: boolean
  onConversationSelect: (conversationId: string) => void
}

export function InboxConversationList({
  conversations,
  selectedConversationId,
  isLoading,
  onConversationSelect,
}: InboxConversationListProps) {
  const getHandlerBadge = (handler: string) => {
    if (handler === "AI") {
      return (
        <Badge variant="default" className="text-xs">
          <Bot className="h-3 w-3 mr-1" />
          IA
        </Badge>
      )
    }
    return (
      <Badge variant="secondary" className="text-xs">
        <User className="h-3 w-3 mr-1" />
        Humano
      </Badge>
    )
  }

  const getAiStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      ENABLED: "default",
      PAUSED: "secondary",
      DISABLED: "destructive",
    }

    const labels: Record<string, string> = {
      ENABLED: "Ativa",
      PAUSED: "Pausada",
      DISABLED: "Desativada",
    }

    return (
      <Badge variant={variants[status] || "secondary"} className="text-xs">
        {labels[status] || status}
      </Badge>
    )
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Carregando conversas...</p>
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-muted-foreground text-center">
          Nenhuma conversa encontrada
        </p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-semibold">Conversas</h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        {conversations.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onConversationSelect(conv.id)}
            className={cn(
              "w-full p-4 border-b border-border hover:bg-accent transition-colors text-left",
              selectedConversationId === conv.id && "bg-accent"
            )}
          >
            <div className="flex items-start gap-3">
              <Avatar>
                <AvatarImage src="" />
                <AvatarFallback>
                  {conv.contactName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-medium text-sm truncate">
                    {conv.contactName}
                  </h3>
                  {conv.lastMessageAt && (
                    <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                      {formatDistanceToNow(new Date(conv.lastMessageAt), {
                        addSuffix: true,
                        locale: ptBR,
                      })}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate mb-2">
                  {conv.lastMessageSnippet || "Sem mensagens"}
                </p>
                <div className="flex flex-wrap items-center gap-1">
                  {getHandlerBadge(conv.currentHandler)}
                  {getAiStatusBadge(conv.aiStatus)}
                  {conv.humanRequested && (
                    <Badge variant="destructive" className="text-xs">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Solicitou Humano
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

