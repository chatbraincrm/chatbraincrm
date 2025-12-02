"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { startOfDay, endOfDay, subDays, format, eachDayOfInterval } from "date-fns"
import { getRangeDates } from "@/lib/date-range"
import type { DashboardRange } from "@/lib/date-range"

export interface DashboardMetrics {
  conversationsToday: number
  activeConversations: number
  humanRequestsToday: number
  aiMessagesToday: number
}

export interface DailyMetrics {
  date: string
  dateFormatted: string
  conversationsCount: number
  humanRequestsCount: number
  aiMessagesCount: number
}

/**
 * Busca métricas principais do dashboard para hoje
 */
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  const todayStart = startOfDay(new Date())
  const todayEnd = endOfDay(new Date())

  // 1. Conversas criadas hoje
  const conversationsToday = await prisma.conversation.count({
    where: {
      workspaceId,
      createdAt: {
        gte: todayStart,
        lte: todayEnd,
      },
    },
  })

  // 2. Atendimentos ativos (status = OPEN)
  const activeConversations = await prisma.conversation.count({
    where: {
      workspaceId,
      status: "OPEN",
    },
  })

  // 3. Pedidos de atendimento humano hoje
  // Estratégia: usar humanRequestedAt quando disponível, ou verificar se humanRequested = true
  // e a conversa foi atualizada hoje (como fallback)
  const humanRequestsToday = await prisma.conversation.count({
    where: {
      workspaceId,
      OR: [
        {
          humanRequestedAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
        {
          // Fallback: se humanRequested = true e foi atualizado hoje
          humanRequested: true,
          updatedAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      ],
    },
  })

  // 4. Mensagens da IA hoje
  // Usando direction = "AI" conforme o enum MessageDirection
  const aiMessagesToday = await prisma.message.count({
    where: {
      workspaceId,
      direction: "AI",
      createdAt: {
        gte: todayStart,
        lte: todayEnd,
      },
    },
  })

  return {
    conversationsToday,
    activeConversations,
    humanRequestsToday,
    aiMessagesToday,
  }
}

/**
 * Busca métricas dos últimos 7 dias (incluindo hoje)
 */
export async function getLast7DaysMetrics(): Promise<DailyMetrics[]> {
  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  const days: DailyMetrics[] = []

  // Gerar array dos últimos 7 dias (do mais antigo para o mais recente)
  for (let i = 6; i >= 0; i--) {
    const date = subDays(new Date(), i)
    const dayStart = startOfDay(date)
    const dayEnd = endOfDay(date)
    const dateStr = format(date, "yyyy-MM-dd")
    const dateFormatted = format(date, "dd/MM")

    // Conversas criadas nesse dia
    const conversationsCount = await prisma.conversation.count({
      where: {
        workspaceId,
        createdAt: {
          gte: dayStart,
          lte: dayEnd,
        },
      },
    })

    // Pedidos de humano nesse dia
    const humanRequestsCount = await prisma.conversation.count({
      where: {
        workspaceId,
        OR: [
          {
            humanRequestedAt: {
              gte: dayStart,
              lte: dayEnd,
            },
          },
          {
            humanRequested: true,
            updatedAt: {
              gte: dayStart,
              lte: dayEnd,
            },
          },
        ],
      },
    })

    // Mensagens da IA nesse dia
    const aiMessagesCount = await prisma.message.count({
      where: {
        workspaceId,
        direction: "AI",
        createdAt: {
          gte: dayStart,
          lte: dayEnd,
        },
      },
    })

    days.push({
      date: dateStr,
      dateFormatted,
      conversationsCount,
      humanRequestsCount,
      aiMessagesCount,
    })
  }

  return days
}

// ============================================
// NOVAS MÉTRICAS PARA DASHBOARD PRO
// ============================================

export interface NewConversationsMetric {
  dateISO: string
  dateLabel: string
  total: number
}

export interface ChannelMetric {
  channelId: string
  channelName: string
  total: number
  percentage: number
}

export interface IntentMetric {
  label: string
  total: number
  percentage: number
}

export interface TypeMetric {
  label: string
  total: number
}

export interface AverageTimeMetric {
  dateISO: string
  dateLabel: string
  avgSeconds: number
}

export interface NewContactsMetric {
  dateISO: string
  dateLabel: string
  total: number
}

export interface DashboardSummaryCards {
  newConversationsToday: number
  totalConversationsInPeriod: number
  totalMessagesInPeriod: number
  aiMessagesPercentage: number
}

/**
 * 1. Atendimentos Novos (gráfico de linha)
 * Retorna array de conversas iniciadas por dia no período
 */
export async function getNewConversationsByDay(
  range: DashboardRange
): Promise<NewConversationsMetric[]> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)

  const conversations = await prisma.conversation.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    select: {
      createdAt: true,
    },
  })

  // Agrupar por dia
  const dayMap = new Map<string, number>()
  conversations.forEach((conv) => {
    const dateKey = format(conv.createdAt, "yyyy-MM-dd")
    dayMap.set(dateKey, (dayMap.get(dateKey) || 0) + 1)
  })

  // Preencher todos os dias do período (mesmo os sem dados)
  const allDays = eachDayOfInterval({ start: from, end: to })
  return allDays.map((day) => {
    const dateKey = format(day, "yyyy-MM-dd")
    return {
      dateISO: dateKey,
      dateLabel: format(day, "dd/MM"),
      total: dayMap.get(dateKey) || 0,
    }
  })
}

/**
 * 2. Atendimentos por Canal (donut/barras)
 */
export async function getConversationsByChannel(
  range: DashboardRange
): Promise<ChannelMetric[]> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)

  const conversations = await prisma.conversation.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    include: {
      channel: true,
    },
  })

  const channelLabels: Record<string, string> = {
    WHATSAPP_OFFICIAL: "WhatsApp Oficial",
    WHATSAPP_UNOFFICIAL: "WhatsApp",
    INSTAGRAM_DM: "Instagram",
    FACEBOOK_MESSENGER: "Facebook Messenger",
    INTERNAL_WEBCHAT: "Webchat",
  }

  // Agrupar por canal
  const channelMap = new Map<string, number>()
  conversations.forEach((conv) => {
    const channelId = conv.channelId
    const channelName =
      channelLabels[conv.channel.type] || conv.channel.name || conv.channel.type
    channelMap.set(channelId, (channelMap.get(channelId) || 0) + 1)
  })

  const total = conversations.length
  const result: ChannelMetric[] = []

  channelMap.forEach((count, channelId) => {
    const conv = conversations.find((c) => c.channelId === channelId)!
    const channelName =
      channelLabels[conv.channel.type] || conv.channel.name || conv.channel.type
    result.push({
      channelId,
      channelName,
      total: count,
      percentage: total > 0 ? Math.round((count / total) * 100 * 10) / 10 : 0,
    })
  })

  return result.sort((a, b) => b.total - a.total)
}

/**
 * 3. Atendimentos por Intenção (barra horizontal)
 * Usa tags da conversa ou "Sem intenção" se não houver
 */
export async function getConversationsByIntent(
  range: DashboardRange
): Promise<IntentMetric[]> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)

  const conversations = await prisma.conversation.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    include: {
      tags: {
        include: {
          tag: true,
        },
      },
    },
  })

  const intentMap = new Map<string, number>()
  conversations.forEach((conv) => {
    if (conv.tags.length > 0) {
      // Usar a primeira tag como intenção
      const intentLabel = conv.tags[0].tag.name
      intentMap.set(intentLabel, (intentMap.get(intentLabel) || 0) + 1)
    } else {
      intentMap.set("Sem intenção", (intentMap.get("Sem intenção") || 0) + 1)
    }
  })

  const total = conversations.length
  const result: IntentMetric[] = []

  intentMap.forEach((count, label) => {
    result.push({
      label,
      total: count,
      percentage: total > 0 ? Math.round((count / total) * 100 * 10) / 10 : 0,
    })
  })

  return result.sort((a, b) => b.total - a.total)
}

/**
 * 4. Atendimentos por Tipo / Campanha
 * Usa campo source do Contact ou "Inbound" como padrão
 */
export async function getConversationsByType(
  range: DashboardRange
): Promise<TypeMetric[]> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)

  const conversations = await prisma.conversation.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    include: {
      contact: true,
    },
  })

  const typeMap = new Map<string, number>()
  conversations.forEach((conv) => {
    const type = conv.contact?.source || "Inbound"
    typeMap.set(type, (typeMap.get(type) || 0) + 1)
  })

  const result: TypeMetric[] = []
  typeMap.forEach((count, label) => {
    result.push({ label, total: count })
  })

  return result.sort((a, b) => b.total - a.total)
}

/**
 * 5. Tempo médio de 1ª resposta (gráfico de linha)
 * Calcula tempo entre primeira mensagem do cliente e primeira resposta
 */
export async function getAverageFirstResponseTime(
  range: DashboardRange
): Promise<AverageTimeMetric[]> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)

  const conversations = await prisma.conversation.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    include: {
      messages: {
        orderBy: {
          createdAt: "asc",
        },
        take: 2, // Primeira mensagem (IN) e primeira resposta (OUT/AI)
      },
    },
  })

  // Agrupar por dia e calcular médias
  const dayMap = new Map<string, number[]>()
  conversations.forEach((conv) => {
    if (conv.messages.length >= 2) {
      const firstIncoming = conv.messages.find((m) => m.direction === "INCOMING")
      const firstOutgoing = conv.messages.find(
        (m) => m.direction === "OUTGOING" || m.direction === "AI"
      )

      if (firstIncoming && firstOutgoing) {
        const diffMs =
          firstOutgoing.createdAt.getTime() - firstIncoming.createdAt.getTime()
        const diffSeconds = Math.floor(diffMs / 1000)

        const dateKey = format(conv.createdAt, "yyyy-MM-dd")
        if (!dayMap.has(dateKey)) {
          dayMap.set(dateKey, [])
        }
        dayMap.get(dateKey)!.push(diffSeconds)
      }
    }
  })

  // Preencher todos os dias do período
  const allDays = eachDayOfInterval({ start: from, end: to })
  return allDays.map((day) => {
    const dateKey = format(day, "yyyy-MM-dd")
    const times = dayMap.get(dateKey) || []
    const avgSeconds =
      times.length > 0
        ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
        : 0

    return {
      dateISO: dateKey,
      dateLabel: format(day, "dd/MM"),
      avgSeconds,
    }
  })
}

/**
 * 6. Tempo médio de atendimento (gráfico de linha)
 * Calcula duração média das conversas (lastMessageAt - createdAt)
 */
export async function getAverageConversationDuration(
  range: DashboardRange
): Promise<AverageTimeMetric[]> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)

  const conversations = await prisma.conversation.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
      lastMessageAt: {
        not: null,
      },
    },
    select: {
      createdAt: true,
      lastMessageAt: true,
    },
  })

  // Agrupar por dia e calcular médias
  const dayMap = new Map<string, number[]>()
  conversations.forEach((conv) => {
    if (conv.lastMessageAt) {
      const diffMs = conv.lastMessageAt.getTime() - conv.createdAt.getTime()
      const diffSeconds = Math.floor(diffMs / 1000)

      const dateKey = format(conv.createdAt, "yyyy-MM-dd")
      if (!dayMap.has(dateKey)) {
        dayMap.set(dateKey, [])
      }
      dayMap.get(dateKey)!.push(diffSeconds)
    }
  })

  // Preencher todos os dias do período
  const allDays = eachDayOfInterval({ start: from, end: to })
  return allDays.map((day) => {
    const dateKey = format(day, "yyyy-MM-dd")
    const times = dayMap.get(dateKey) || []
    const avgSeconds =
      times.length > 0
        ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
        : 0

    return {
      dateISO: dateKey,
      dateLabel: format(day, "dd/MM"),
      avgSeconds,
    }
  })
}

/**
 * 7. Contatos Novos (gráfico de linha)
 */
export async function getNewContactsByDay(
  range: DashboardRange
): Promise<NewContactsMetric[]> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)

  const contacts = await prisma.contact.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    select: {
      createdAt: true,
    },
  })

  // Agrupar por dia
  const dayMap = new Map<string, number>()
  contacts.forEach((contact) => {
    const dateKey = format(contact.createdAt, "yyyy-MM-dd")
    dayMap.set(dateKey, (dayMap.get(dateKey) || 0) + 1)
  })

  // Preencher todos os dias do período
  const allDays = eachDayOfInterval({ start: from, end: to })
  return allDays.map((day) => {
    const dateKey = format(day, "yyyy-MM-dd")
    return {
      dateISO: dateKey,
      dateLabel: format(day, "dd/MM"),
      total: dayMap.get(dateKey) || 0,
    }
  })
}

/**
 * 8. Cards de Resumo (topo do dashboard)
 */
export async function getDashboardSummaryCards(
  range: DashboardRange
): Promise<DashboardSummaryCards> {
  const workspaceId = await getCurrentWorkspaceId()
  const { from, to } = getRangeDates(range)
  const todayStart = startOfDay(new Date())
  const todayEnd = endOfDay(new Date())

  // 1. Atendimentos Novos (Hoje)
  const newConversationsToday = await prisma.conversation.count({
    where: {
      workspaceId,
      createdAt: {
        gte: todayStart,
        lte: todayEnd,
      },
    },
  })

  // 2. Conversas no Período
  const totalConversationsInPeriod = await prisma.conversation.count({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
  })

  // 3. Mensagens Totais no Período
  const totalMessagesInPeriod = await prisma.message.count({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
  })

  // 4. % Mensagens da IA
  const aiMessagesCount = await prisma.message.count({
    where: {
      workspaceId,
      direction: "AI",
      createdAt: {
        gte: from,
        lte: to,
      },
    },
  })

  const aiMessagesPercentage =
    totalMessagesInPeriod > 0
      ? Math.round((aiMessagesCount / totalMessagesInPeriod) * 100 * 10) / 10
      : 0

  return {
    newConversationsToday,
    totalConversationsInPeriod,
    totalMessagesInPeriod,
    aiMessagesPercentage,
  }
}

