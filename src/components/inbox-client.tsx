"use client"

import { useState, useEffect } from "react"
import { InboxFilters } from "@/components/inbox-filters"
import { InboxConversationList } from "@/components/inbox-conversation-list"
import { InboxChatWindow } from "@/components/inbox-chat-window"
import type {
  ConversationListItem,
  ConversationDetails,
  ConversationFilters,
} from "@/modules/inbox/actions"
import {
  listConversations,
  getConversationWithMessages,
} from "@/modules/inbox/actions"

export function InboxClient() {
  const [conversations, setConversations] = useState<ConversationListItem[]>([])
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationDetails | null>(null)
  const [filters, setFilters] = useState<ConversationFilters>({
    status: "ALL",
    currentHandler: "ALL",
    humanRequested: false,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingConversation, setIsLoadingConversation] = useState(false)

  const loadConversations = async () => {
    setIsLoading(true)
    try {
      const data = await listConversations(filters)
      setConversations(data)
    } catch (error) {
      console.error("Erro ao carregar conversas:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadConversation = async (conversationId: string) => {
    setIsLoadingConversation(true)
    setSelectedConversation(null) // Limpar conversa anterior
    try {
      console.log("Carregando conversa:", conversationId)
      const data = await getConversationWithMessages(conversationId)
      console.log("Conversa carregada:", data)
      console.log("Número de mensagens:", data?.messages?.length || 0)
      if (data) {
        // Garantir que as datas sejam objetos Date
        const processedData = {
          ...data,
          messages: data.messages.map((msg) => ({
            ...msg,
            sentAt: new Date(msg.sentAt),
            readAt: msg.readAt ? new Date(msg.readAt) : null,
          })),
        }
        setSelectedConversation(processedData)
      } else {
        console.warn("Conversa não encontrada ou sem acesso")
        setSelectedConversation(null)
      }
    } catch (error) {
      console.error("Erro ao carregar conversa:", error)
      setSelectedConversation(null)
    } finally {
      setIsLoadingConversation(false)
    }
  }

  useEffect(() => {
    loadConversations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters])

  const handleConversationSelect = (conversationId: string) => {
    loadConversation(conversationId)
  }

  const handleRefresh = () => {
    loadConversations()
    if (selectedConversation) {
      loadConversation(selectedConversation.id)
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Coluna Esquerda: Filtros */}
      <div className="w-64">
        <InboxFilters filters={filters} onFiltersChange={setFilters} />
      </div>

      {/* Coluna Central: Lista de Conversas */}
      <div className="flex-1 border-r border-border">
        <InboxConversationList
          conversations={conversations}
          selectedConversationId={selectedConversation?.id}
          isLoading={isLoading}
          onConversationSelect={handleConversationSelect}
        />
      </div>

      {/* Coluna Direita: Janela de Chat */}
      <div className="flex-1">
        <InboxChatWindow
          conversation={selectedConversation}
          isLoading={isLoadingConversation}
          onRefresh={handleRefresh}
        />
      </div>
    </div>
  )
}

