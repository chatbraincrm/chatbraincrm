"use client"

import { useState, useEffect } from "react"
import { Bot, User, AlertCircle, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { ConversationListItem, ConversationFilters } from "@/modules/inbox/actions"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"
import { InboxAdvancedFilters } from "@/components/inbox-advanced-filters"
import type { InboxFilters } from "@/types/inbox-filters"

interface InboxConversationsListProps {
  workspaceId: string
  conversations: ConversationListItem[]
  selectedConversationId: string | undefined
  isLoading: boolean
  onConversationSelect: (conversationId: string) => void
  filters: ConversationFilters
  onFiltersChange: (filters: ConversationFilters) => void
  channels: Array<{ id: string; name: string; type: string }>
  departments: Array<{ id: string; name: string; color: string | null }>
}

export function InboxConversationsList({
  workspaceId,
  conversations,
  selectedConversationId,
  isLoading,
  onConversationSelect,
  filters,
  onFiltersChange,
  channels,
  departments,
}: InboxConversationsListProps) {

  const updateFilter = (key: keyof ConversationFilters, value: any) => {
    onFiltersChange({ ...filters, [key]: value })
  }
  const getHandlerBadge = (handler: string) => {
    if (handler === "AI") {
      return (
        <Badge className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100">
          <Bot className="h-3 w-3 mr-1" />
          IA
        </Badge>
      )
    }
    return (
      <Badge className="text-xs bg-sky-50 text-sky-700 border border-sky-100 hover:bg-sky-100">
        <User className="h-3 w-3 mr-1" />
        Humano
      </Badge>
    )
  }

  const getAiStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      ENABLED: "bg-emerald-50 text-emerald-700 border border-emerald-100",
      PAUSED: "bg-amber-50 text-amber-700 border border-amber-100",
      DISABLED: "bg-red-50 text-red-700 border border-red-100",
    }

    const labels: Record<string, string> = {
      ENABLED: "Ativa",
      PAUSED: "Pausada",
      DISABLED: "Desativada",
    }

    return (
      <Badge className={cn("text-xs", styles[status] || "bg-gray-50 text-gray-700 border border-gray-100")}>
        {labels[status] || status}
      </Badge>
    )
  }

  const getChannelBadge = (channelType: string, channelName: string) => {
    const labels: Record<string, string> = {
      WHATSAPP_OFFICIAL: "WhatsApp Oficial",
      WHATSAPP_UNOFFICIAL: "WhatsApp",
      INSTAGRAM_DM: "Instagram",
      FACEBOOK_MESSENGER: "Messenger",
      INTERNAL_WEBCHAT: "Webchat",
    }

    const styles: Record<string, string> = {
      WHATSAPP_OFFICIAL: "bg-emerald-50 text-emerald-700 border border-emerald-100",
      WHATSAPP_UNOFFICIAL: "bg-emerald-50 text-emerald-700 border border-emerald-100",
      INSTAGRAM_DM: "bg-pink-50 text-pink-700 border border-pink-100",
      FACEBOOK_MESSENGER: "bg-blue-50 text-blue-700 border border-blue-100",
      INTERNAL_WEBCHAT: "bg-purple-50 text-purple-700 border border-purple-100",
    }

    return (
      <Badge className={cn("text-xs", styles[channelType] || "bg-accent/10 text-accent border border-accent/20")}>
        {labels[channelType] || channelName || channelType}
      </Badge>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Filtros compactos no topo */}
      <div className="p-4 border-b border-border space-y-3 bg-muted/60">
        {/* Busca */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar... nome ou telefone..."
            className="pl-10 h-9 text-sm"
            value={filters.search || ""}
            onChange={(e) => updateFilter("search", e.target.value || undefined)}
          />
        </div>

        {/* Dropdowns compactos */}
        <div className="grid grid-cols-2 gap-2">
          <Select
            value={filters.status || "ALL"}
            onValueChange={(value) =>
              updateFilter("status", value === "ALL" ? undefined : value)
            }
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas</SelectItem>
              <SelectItem value="OPEN">Abertas</SelectItem>
              <SelectItem value="PENDING">Pendentes</SelectItem>
              <SelectItem value="CLOSED">Fechadas</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.currentHandler || "ALL"}
            onValueChange={(value) =>
              updateFilter("currentHandler", value === "ALL" ? undefined : value)
            }
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Atendimento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos</SelectItem>
              <SelectItem value="AI">IA</SelectItem>
              <SelectItem value="HUMAN">Humano</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Filtro de Departamento */}
        <Select
          value={filters.departmentId || "all"}
          onValueChange={(value) =>
            updateFilter("departmentId", value === "all" ? null : value)
          }
        >
          <SelectTrigger className="h-9 text-xs">
            <SelectValue placeholder="Departamento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os departamentos</SelectItem>
            {departments.length > 0 ? (
              departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))
            ) : (
              <SelectItem value="none" disabled>
                Nenhum departamento encontrado
              </SelectItem>
            )}
          </SelectContent>
        </Select>

        {/* Toggle pedidos de humano */}
        <div className="flex items-center justify-between">
          <Label htmlFor="human-requested" className="text-xs cursor-pointer">
            Somente pedidos de atendimento humano
          </Label>
          <Switch
            id="human-requested"
            checked={filters.humanRequested || false}
            onCheckedChange={(checked) =>
              updateFilter("humanRequested", checked || undefined)
            }
          />
        </div>
      </div>

      {/* Lista de conversas */}
      {isLoading ? (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </ScrollArea>
      ) : conversations.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-sm text-muted-foreground text-center">
            Nenhuma conversa encontrada
          </p>
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <div className="divide-y divide-border">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onConversationSelect(conv.id)}
                className={cn(
                  "w-full p-4 text-left transition-colors",
                  selectedConversationId === conv.id
                    ? "bg-accent/10 border-l-4 border-accent"
                    : "bg-card hover:bg-muted"
                )}
              >
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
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
                      {getChannelBadge(conv.channelType, conv.channelName)}
                      {getHandlerBadge(conv.currentHandler)}
                      {getAiStatusBadge(conv.aiStatus)}
                      {/* Badge de Departamento - sempre exibir */}
                      {conv.departmentName ? (
                        <Badge
                          className="text-xs border"
                          style={{
                            backgroundColor: conv.departmentColor
                              ? `${conv.departmentColor}15`
                              : undefined,
                            color: conv.departmentColor || undefined,
                            borderColor: conv.departmentColor
                              ? `${conv.departmentColor}40`
                              : undefined,
                            opacity: conv.departmentIsActive === false ? 0.6 : 1,
                          }}
                          title={
                            conv.departmentIsActive === false
                              ? `${conv.departmentName} (inativo)`
                              : conv.departmentName
                          }
                        >
                          {conv.departmentName}
                          {conv.departmentIsActive === false && " (inativo)"}
                        </Badge>
                      ) : (
                        <Badge className="text-xs bg-gray-50 text-gray-600 border border-gray-200">
                          Sem departamento
                        </Badge>
                      )}
                      {conv.humanRequested && (
                        <Badge className="text-xs bg-red-50 text-red-700 border border-red-100">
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
        </ScrollArea>
      )}
    </div>
  )
}

