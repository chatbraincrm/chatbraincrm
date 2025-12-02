"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { revalidatePath } from "next/cache"

export interface ConversationListItem {
  id: string
  contactName: string
  contactPhone: string | null
  channelName: string
  channelType: string
  lastMessageSnippet: string | null
  lastMessageAt: Date | null
  status: string
  currentHandler: string
  aiStatus: string
  humanRequested: boolean
  humanRequestedAt: Date | null
  departmentId: string | null
  departmentName: string | null
  departmentColor: string | null
  departmentIsActive: boolean | null
}

export interface ConversationFilters {
  search?: string
  status?: "OPEN" | "PENDING" | "CLOSED" | "ALL" | "HUMAN_REQUESTED"
  currentHandler?: "AI" | "HUMAN" | "ALL"
  humanRequested?: boolean
  departmentId?: string | null
  channelId?: string | null
  attendanceType?: "AI_ONLY" | "HUMAN_ONLY" | "MIXED" | "all"
  startDate?: Date | string
  endDate?: Date | string
}

export async function listConversations(
  filters: ConversationFilters = {}
): Promise<ConversationListItem[]> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  console.log("[listConversations] WorkspaceId:", workspaceId)
  console.log("[listConversations] Filtros:", filters)

  const where: any = {
    workspaceId,
  }

  // Filtro por período (data de criação)
  if (filters.startDate || filters.endDate) {
    where.createdAt = {}
    if (filters.startDate) {
      const start = typeof filters.startDate === "string" 
        ? new Date(filters.startDate) 
        : filters.startDate
      where.createdAt.gte = start
    }
    if (filters.endDate) {
      const end = typeof filters.endDate === "string" 
        ? new Date(filters.endDate) 
        : filters.endDate
      where.createdAt.lte = end
    }
  }

  // Filtro por canal
  if (filters.channelId && filters.channelId !== "all") {
    where.channelId = filters.channelId
  }

  // Filtro por departamento
  if (filters.departmentId !== undefined && filters.departmentId !== null) {
    if (filters.departmentId === "none") {
      where.departmentId = null
    } else if (filters.departmentId !== "all") {
      where.departmentId = filters.departmentId
    }
  }

  // Filtro por status
  if (filters.status && filters.status !== "ALL" && filters.status !== "all") {
    if (filters.status === "HUMAN_REQUESTED") {
      where.humanRequested = true
    } else {
      where.status = filters.status
    }
  }

  // Filtro por currentHandler (legado)
  if (filters.currentHandler && filters.currentHandler !== "ALL") {
    where.currentHandler = filters.currentHandler
  }

  // Filtro por humanRequested (legado)
  if (filters.humanRequested === true) {
    where.humanRequested = true
  }

  // Filtro por tipo de atendimento (requer análise de mensagens)
  // Este filtro será aplicado após buscar as conversas
  // pois requer análise das mensagens

  // Filtro por busca (nome ou telefone do contato)
  if (filters.search) {
    where.contact = {
      OR: [
        { name: { contains: filters.search, mode: "insensitive" } },
        { phone: { contains: filters.search, mode: "insensitive" } },
      ],
    }
  }

  // Buscar conversas com todas as mensagens (para filtro de tipo de atendimento)
  const includeMessages = filters.attendanceType && filters.attendanceType !== "all"
    ? {
        messages: {
          orderBy: { sentAt: "asc" },
        },
      }
    : {
        messages: {
          orderBy: { sentAt: "desc" },
          take: 1,
        },
      }

  let conversations = await prisma.conversation.findMany({
    where,
    include: {
      contact: true,
      channel: true,
      department: true,
      ...includeMessages,
    },
    orderBy: {
      lastMessageAt: "desc",
    },
  })

  // Aplicar filtro de tipo de atendimento se necessário
  if (filters.attendanceType && filters.attendanceType !== "all") {
    conversations = conversations.filter((conv) => {
      const messages = conv.messages || []
      const hasAiMessages = messages.some((msg) => msg.direction === "AI")
      const hasHumanMessages = messages.some(
        (msg) => msg.direction === "OUTGOING" && msg.authorUserId
      )

      switch (filters.attendanceType) {
        case "AI_ONLY":
          return hasAiMessages && !hasHumanMessages
        case "HUMAN_ONLY":
          return hasHumanMessages && !hasAiMessages
        case "MIXED":
          return hasAiMessages && hasHumanMessages
        default:
          return true
      }
    })
  }

  console.log("[listConversations] Encontradas", conversations.length, "conversas")

  return conversations.map((conv) => ({
    id: conv.id,
    contactName: conv.contact.name || "Sem nome",
    contactPhone: conv.contact.phone,
    channelName: conv.channel.name || conv.channel.type,
    channelType: conv.channel.type,
    lastMessageSnippet:
      conv.messages[0]?.content?.substring(0, 100) || null,
    lastMessageAt: conv.lastMessageAt,
    status: conv.status,
    currentHandler: conv.currentHandler,
    aiStatus: conv.aiStatus,
    humanRequested: conv.humanRequested,
    humanRequestedAt: conv.humanRequestedAt,
    departmentId: conv.departmentId,
    departmentName: conv.department?.name || null,
    departmentColor: conv.department?.color || null,
    departmentIsActive: conv.department?.isActive ?? null,
  }))
}

export interface MessageWithAuthor {
  id: string
  direction: string
  content: string
  sentAt: Date
  readAt: Date | null
  authorName: string | null
  authorEmail: string | null
}

export interface ConversationDetails {
  id: string
  contactId: string
  contactName: string
  contactPhone: string | null
  channelId: string
  channelName: string
  channelType: string
  conversationId?: string // Para compatibilidade
  status: string
  assignedToUserId: string | null
  assignedToUserName: string | null
  departmentId: string | null
  departmentName: string | null
  departmentColor: string | null
  departmentIsActive: boolean | null
  currentHandler: string
  aiStatus: string
  aiPausedByUserId: string | null
  aiPausedReason: string | null
  humanRequested: boolean
  humanRequestedAt: Date | null
  messages: MessageWithAuthor[]
}

export async function getConversationWithMessages(
  conversationId: string
): Promise<ConversationDetails | null> {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      throw new Error("Não autenticado")
    }

    // getCurrentWorkspaceId() agora lança erro se não houver workspace
    const workspaceId = await getCurrentWorkspaceId()

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        workspaceId,
      },
      include: {
        contact: true,
        channel: true,
        assignedToUser: true,
        department: true,
        messages: {
          include: {
            authorUser: true,
          },
          orderBy: {
            sentAt: "asc",
          },
        },
      },
    })

    if (!conversation) {
      console.log("Conversa não encontrada:", conversationId, "workspace:", workspaceId)
      return null
    }

    // Serializar datas para JSON (Next.js serializa automaticamente, mas vamos garantir)
    const result: ConversationDetails = {
      id: conversation.id,
      contactId: conversation.contactId,
      contactName: conversation.contact.name || "Sem nome",
      contactPhone: conversation.contact.phone,
      channelId: conversation.channelId,
      channelName: conversation.channel.name || conversation.channel.type,
      channelType: conversation.channel.type,
      status: conversation.status,
      assignedToUserId: conversation.assignedToUserId,
      assignedToUserName: conversation.assignedToUser?.name || null,
      departmentId: conversation.departmentId,
      departmentName: conversation.department?.name || null,
      departmentColor: conversation.department?.color || null,
      departmentIsActive: conversation.department?.isActive ?? null,
      currentHandler: conversation.currentHandler,
      aiStatus: conversation.aiStatus,
      aiPausedByUserId: conversation.aiPausedByUserId,
      aiPausedReason: conversation.aiPausedReason,
      humanRequested: conversation.humanRequested,
      humanRequestedAt: conversation.humanRequestedAt,
      messages: conversation.messages.map((msg) => ({
        id: msg.id,
        direction: msg.direction,
        content: msg.content,
        sentAt: new Date(msg.sentAt),
        readAt: msg.readAt ? new Date(msg.readAt) : null,
        authorName: msg.authorUser?.name || null,
        authorEmail: msg.authorUser?.email || null,
      })),
    }

    console.log("Conversa retornada:", result.id, "com", result.messages.length, "mensagens")
    return result
  } catch (error) {
    console.error("Erro em getConversationWithMessages:", error)
    throw error
  }
}

export async function sendHumanMessage(
  conversationId: string,
  content: string
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  // Verificar se a conversa pertence ao workspace
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      workspaceId,
    },
    include: {
      contact: true,
      channel: true,
    },
  })

  if (!conversation) {
    throw new Error("Conversa não encontrada")
  }

  // Verificar se o canal é WhatsApp
  const isWhatsApp =
    conversation.channel.type === "WHATSAPP_UNOFFICIAL" ||
    conversation.channel.type === "WHATSAPP_OFFICIAL"

  // Obter telefone do contato
  const contactPhone = conversation.contact.phone
  if (!contactPhone && isWhatsApp) {
    throw new Error("Contato não possui telefone cadastrado")
  }

  // Importar helpers dinamicamente para evitar problemas de importação circular
  const { ZApiClient } = await import("@/lib/zapi-client")
  const { sendChannelMessage } = await import("@/modules/channels/send-message")

  // Normalizar telefone se for WhatsApp
  const normalizedPhone = isWhatsApp ? ZApiClient.normalizePhone(contactPhone!) : null

  // Criar mensagem no banco com status PENDING (se WhatsApp) ou SENT (se interno)
  const message = await prisma.message.create({
    data: {
      workspaceId,
      conversationId,
      direction: "OUTGOING",
      content: content.trim(),
      authorUserId: session.user.id,
      provider: isWhatsApp ? "whatsapp" : "internal",
      status: isWhatsApp ? "PENDING" : "SENT",
      sentAt: new Date(),
    },
  })

  // Se for WhatsApp, enviar via provedor correto (Z-API ou Evolution)
  if (isWhatsApp && normalizedPhone) {
    try {
      await sendChannelMessage({
        channel: conversation.channel,
        to: normalizedPhone,
        text: content.trim(),
        workspaceId,
      })

      // Atualizar status para SENT
      await prisma.message.update({
        where: { id: message.id },
        data: { status: "SENT" },
      })

      console.log(`[sendHumanMessage] Mensagem enviada via ${conversation.channel.provider || "Z-API"} com sucesso`)
    } catch (error) {
      console.error("[sendHumanMessage] Erro ao enviar mensagem:", error)

      // Atualizar status para ERROR
      await prisma.message.update({
        where: { id: message.id },
        data: {
          status: "ERROR",
          metadata: {
            error: error instanceof Error ? error.message : "Erro desconhecido",
          },
        },
      })

      throw new Error(
        `Erro ao enviar mensagem via WhatsApp: ${error instanceof Error ? error.message : "Erro desconhecido"}`
      )
    }
  }

  // Atualizar lastMessageAt e lastHumanReplyAt da conversa
  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      lastMessageAt: new Date(),
      lastHumanReplyAt: new Date(),
    },
  })

  revalidatePath("/app/inbox")
}

export async function takeOverConversation(
  conversationId: string
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  await prisma.conversation.update({
    where: {
      id: conversationId,
      workspaceId,
    },
    data: {
      currentHandler: "HUMAN",
      aiStatus: "PAUSED",
      aiPausedByUserId: session.user.id,
      aiPausedReason: "Assumido manualmente pelo atendente",
      aiPausedAt: new Date(),
      assignedToUserId: session.user.id,
    },
  })

  revalidatePath("/app/inbox")
}

export async function handoffToAI(conversationId: string): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Verificar se a IA está habilitada no workspace
  const aiConfig = await prisma.aiConfig.findUnique({
    where: {
      workspaceId,
    },
  })

  if (!aiConfig || !aiConfig.isEnabled) {
    throw new Error("IA não está habilitada neste workspace")
  }

  await prisma.conversation.update({
    where: {
      id: conversationId,
      workspaceId,
    },
    data: {
      currentHandler: "AI",
      aiStatus: "ENABLED",
      aiPausedByUserId: null,
      aiPausedReason: null,
      aiPausedAt: null,
      humanRequested: false, // Limpar flag de pedido humano
    },
  })

  revalidatePath("/app/inbox")
}

/**
 * Define o handler da conversa (IA ou Humano)
 */
export async function setConversationHandler(
  conversationId: string,
  handler: "AI" | "HUMAN"
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  if (handler === "AI") {
    // Verificar se a IA está habilitada no workspace
    const aiConfig = await prisma.aiConfig.findUnique({
      where: {
        workspaceId,
      },
    })

    if (!aiConfig || !aiConfig.isEnabled) {
      throw new Error("IA não está habilitada neste workspace")
    }

    await prisma.conversation.update({
      where: {
        id: conversationId,
        workspaceId,
      },
      data: {
        currentHandler: "AI",
        aiStatus: "ENABLED",
        aiPausedByUserId: null,
        aiPausedReason: null,
        aiPausedAt: null,
      },
    })
  } else {
    await prisma.conversation.update({
      where: {
        id: conversationId,
        workspaceId,
      },
      data: {
        currentHandler: "HUMAN",
        aiStatus: "PAUSED",
        aiPausedByUserId: session.user.id,
        aiPausedReason: "Assumido manualmente pelo atendente",
        aiPausedAt: new Date(),
        assignedToUserId: session.user.id,
      },
    })
  }

  revalidatePath("/app/inbox")
}

/**
 * Alterna o status automático da IA na conversa
 */
export async function toggleConversationAiStatus(
  conversationId: string,
  enabled: boolean
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  await prisma.conversation.update({
    where: {
      id: conversationId,
      workspaceId,
    },
    data: {
      aiStatus: enabled ? "ENABLED" : "PAUSED",
    },
  })

  revalidatePath("/app/inbox")
}

export async function disableAIForConversation(
  conversationId: string,
  reason: string
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  await prisma.conversation.update({
    where: {
      id: conversationId,
      workspaceId,
    },
    data: {
      currentHandler: "HUMAN",
      aiStatus: "DISABLED",
      aiPausedByUserId: session.user.id,
      aiPausedReason: reason,
      aiPausedAt: new Date(),
    },
  })

  revalidatePath("/app/inbox")
}

export async function markHumanRequested(
  conversationId: string
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  await prisma.conversation.update({
    where: {
      id: conversationId,
      workspaceId,
    },
    data: {
      humanRequested: true,
      humanRequestedAt: new Date(),
    },
  })

  revalidatePath("/app/inbox")
}

/**
 * Atualiza o departamento de uma conversa
 */
export async function updateConversationDepartment(
  conversationId: string,
  departmentId: string | null
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Verificar se a conversa pertence ao workspace
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      workspaceId,
    },
  })

  if (!conversation) {
    throw new Error("Conversa não encontrada")
  }

  // Se departmentId foi fornecido, verificar se o departamento pertence ao workspace
  if (departmentId) {
    const department = await prisma.department.findFirst({
      where: {
        id: departmentId,
        workspaceId,
      },
    })

    if (!department) {
      throw new Error("Departamento não encontrado ou não pertence a este workspace")
    }
  }

  // Atualizar o departamento da conversa
  await prisma.conversation.update({
    where: {
      id: conversationId,
    },
    data: {
      departmentId,
    },
  })

  revalidatePath("/app/inbox")
}

