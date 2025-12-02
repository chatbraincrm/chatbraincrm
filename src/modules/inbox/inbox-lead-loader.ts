"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getDealByConversationId } from "@/modules/crm/inbox-integration"
import { getDeal } from "@/modules/crm/actions"

export interface LeadProfile {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  source: string | null
  tags: Array<{ id: string; name: string; color: string }>
}

export interface LeadDeal {
  id: string
  title: string
  pipelineName: string
  stageName: string
  valueCents: number | null
  currency: string | null
  status: string
}

export interface LeadActivity {
  id: string
  type: "DEAL_MOVED" | "AUTOMATION" | "TASK" | "MESSAGE" | "DEAL_CREATED"
  title: string
  description: string | null
  createdAt: Date
}

export interface InboxLeadDetails {
  profile: LeadProfile
  deal: LeadDeal | null
  activities: LeadActivity[]
}

/**
 * Carrega os detalhes completos do lead associado a uma conversa
 */
export async function getInboxLeadDetails(
  conversationId: string
): Promise<InboxLeadDetails | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // 1. Buscar Conversation e Contact
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      workspaceId,
    },
    include: {
      contact: true,
      tags: {
        include: {
          tag: true,
        },
      },
    },
  })

  if (!conversation) {
    return null
  }

  // 2. Buscar tags da conversa atual
  const tags = conversation.tags.map((ct) => ({
    id: ct.tag.id,
    name: ct.tag.name,
    color: ct.tag.color,
  }))

  const profile: LeadProfile = {
    id: conversation.contact.id,
    name: conversation.contact.name,
    phone: conversation.contact.phone,
    email: conversation.contact.email,
    source: conversation.contact.source || conversation.channelId,
    tags,
  }

  // 3. Buscar Deal principal
  // Primeiro, tentar buscar deal associado diretamente à conversa
  let dealData = await getDealByConversationId(conversationId)

  // Se não houver deal associado à conversa, buscar o último deal aberto do contato
  if (!dealData && conversation.contactId) {
    const contactDeal = await prisma.deal.findFirst({
      where: {
        workspaceId,
        contactId: conversation.contactId,
        status: "OPEN",
      },
      orderBy: {
        updatedAt: "desc",
      },
    })

    if (contactDeal) {
      dealData = {
        id: contactDeal.id,
        title: contactDeal.title,
      }
    }
  }

  let deal: LeadDeal | null = null
  if (dealData) {
    // Buscar deal completo com pipeline e stage
    const dealWithRelations = await prisma.deal.findFirst({
      where: {
        id: dealData.id,
        workspaceId,
      },
      include: {
        pipeline: true,
        stage: true,
      },
    })

    if (dealWithRelations) {
      deal = {
        id: dealWithRelations.id,
        title: dealWithRelations.title,
        pipelineName: dealWithRelations.pipeline.name,
        stageName: dealWithRelations.stage.name,
        valueCents: dealWithRelations.valueCents,
        currency: dealWithRelations.currency,
        status: dealWithRelations.status,
      }
    }
  }

  // 4. Buscar atividades/histórico
  // Por enquanto, vamos criar uma estrutura básica
  // Em uma implementação completa, teríamos uma tabela de Activity
  const activities: LeadActivity[] = []

  // Adicionar atividade de criação de deal (se houver)
  if (deal) {
    const dealRecord = await prisma.deal.findFirst({
      where: {
        id: deal.id,
        workspaceId,
      },
    })
    if (dealRecord) {
      activities.push({
        id: `deal-${deal.id}`,
        type: "DEAL_CREATED",
        title: "Negócio criado",
        description: deal.title,
        createdAt: dealRecord.createdAt,
      })
    }
  }

  // Adicionar última mensagem como atividade
  const lastMessage = await prisma.message.findFirst({
    where: {
      conversationId,
      workspaceId,
    },
    orderBy: {
      sentAt: "desc",
    },
  })

  if (lastMessage) {
    activities.push({
      id: `msg-${lastMessage.id}`,
      type: "MESSAGE",
      title:
        lastMessage.direction === "INCOMING"
          ? "Mensagem recebida"
          : lastMessage.direction === "AI"
          ? "Mensagem enviada pela IA"
          : "Mensagem enviada",
      description: lastMessage.content.substring(0, 100),
      createdAt: lastMessage.sentAt,
    })
  }

  // Ordenar atividades por data (mais recente primeiro)
  activities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

  return {
    profile,
    deal,
    activities,
  }
}

