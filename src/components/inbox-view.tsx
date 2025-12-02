"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { InboxConversationsList } from "@/components/inbox-conversations-list"
import { InboxChatPanel } from "@/components/inbox-chat-panel"
import { InboxLeadPanel } from "@/components/inbox-lead-panel"
import type {
  ConversationListItem,
  ConversationDetails,
  ConversationFilters,
} from "@/modules/inbox/actions"
import {
  listConversations,
  getConversationWithMessages,
} from "@/modules/inbox/actions"

interface InboxViewProps {
  workspaceId: string
  channels: Array<{ id: string; name: string; type: string }>
  departments: Array<{ id: string; name: string; color: string | null }>
}

export function InboxView({
  workspaceId,
  channels,
  departments,
}: InboxViewProps) {
  const [conversations, setConversations] = useState<ConversationListItem[]>([])
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationDetails | null>(null)
  const [filters, setFilters] = useState<ConversationFilters>(() => {
    // Calcular período padrão (últimos 7 dias)
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(endDate.getDate() - 7)
    
    return {
      status: "all",
      attendanceType: "all",
      channelId: "all",
      departmentId: "all",
      periodPreset: "7d",
      startDate,
      endDate,
    }
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingConversation, setIsLoadingConversation] = useState(false)
  const [isLeadPanelOpen, setIsLeadPanelOpen] = useState(false)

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
    setSelectedConversation(null)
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
      }
    } catch (error) {
      console.error("Erro ao carregar conversa:", error)
    } finally {
      setIsLoadingConversation(false)
    }
  }

  useEffect(() => {
    loadConversations().catch((error) => {
      console.error("Erro ao carregar conversas:", error)
    })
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
    <div className="flex h-full w-full bg-background">
      <div className="flex gap-4 h-full w-full p-4">
        {/* Coluna 1: Lista de Conversas (largura fixa ~320px) */}
        <div className="w-80 flex-shrink-0">
          <Card className="h-full flex flex-col bg-card border border-border rounded-xl shadow-sm">
            <InboxConversationsList
              workspaceId={workspaceId}
              conversations={conversations}
              selectedConversationId={selectedConversation?.id}
              isLoading={isLoading}
              onConversationSelect={handleConversationSelect}
              filters={filters}
              onFiltersChange={setFilters}
              channels={channels}
              departments={departments}
            />
          </Card>
        </div>

        {/* Coluna 2: Chat (flexível, ocupando o meio) */}
        <div className="flex-1 min-w-0">
          <InboxChatPanel
            workspaceId={workspaceId}
            conversation={selectedConversation}
            isLoading={isLoadingConversation}
            onRefresh={handleRefresh}
            onShowLeadDetails={() => setIsLeadPanelOpen(true)}
          />
        </div>

        {/* Coluna 3: Painel do Lead (largura fixa ~360-400px) */}
        <div className="w-96 flex-shrink-0 hidden lg:block">
          <InboxLeadPanel
            conversationId={selectedConversation?.id || null}
            contactId={selectedConversation?.contactId}
            contactName={selectedConversation?.contactName}
            channelType={selectedConversation?.channelType}
            channelName={selectedConversation?.channelName}
          />
        </div>
      </div>

      {/* Dialog para painel do lead em telas pequenas */}
      <Dialog open={isLeadPanelOpen} onOpenChange={setIsLeadPanelOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-hidden p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle>Detalhes do Lead</DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto px-6 pb-6">
            {selectedConversation && (
              <InboxLeadPanel
                conversationId={selectedConversation.id}
                contactId={selectedConversation.contactId}
                contactName={selectedConversation.contactName}
                channelType={selectedConversation.channelType}
                channelName={selectedConversation.channelName}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

