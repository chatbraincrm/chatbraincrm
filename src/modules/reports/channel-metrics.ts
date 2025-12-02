"use server"

import { prisma } from "@/lib/prisma"
import { format } from "date-fns"

export type ChannelSummaryMetric = {
  channelId: string
  channelName: string
  channelType: string
  conversations: number
  messages: number
  humanRequests: number
  iaMessages: number
  humanMessages: number
}

export type ChannelDailyMetric = {
  date: string // "23/11"
  dateISO: string // "2025-11-23"
  channelId: string
  channelName: string
  totalConversations: number
}

export interface GetChannelMetricsParams {
  workspaceId: string
  startDate: Date
  endDate: Date
  channelId?: string
  departmentId?: string | null
}

/**
 * Retorna um resumo agregado por canal no período
 */
export async function getChannelSummaryMetrics({
  workspaceId,
  startDate,
  endDate,
  channelId,
  departmentId,
}: GetChannelMetricsParams): Promise<ChannelSummaryMetric[]> {
  const conversationsWhere: any = {
    workspaceId,
    createdAt: {
      gte: startDate,
      lte: endDate,
    },
  }

  if (channelId) {
    conversationsWhere.channelId = channelId
  }

  if (departmentId) {
    conversationsWhere.departmentId = departmentId
  }

  // Buscar todas as conversas no período
  const conversations = await prisma.conversation.findMany({
    where: conversationsWhere,
    include: {
      channel: true,
      messages: true,
    },
  })

  // Agrupar por canal
  const channelMap = new Map<
    string,
    {
      channelId: string
      channelName: string
      channelType: string
      conversations: number
      messages: number
      humanRequests: number
      iaMessages: number
      humanMessages: number
    }
  >()

  conversations.forEach((conv) => {
    const chId = conv.channelId
    const chName = conv.channel.name
    const chType = conv.channel.type

    if (!channelMap.has(chId)) {
      channelMap.set(chId, {
        channelId: chId,
        channelName: chName,
        channelType: chType,
        conversations: 0,
        messages: 0,
        humanRequests: 0,
        iaMessages: 0,
        humanMessages: 0,
      })
    }

    const channelData = channelMap.get(chId)!

    // Contar conversa
    channelData.conversations += 1

    // Contar pedidos de humano
    if (conv.humanRequested) {
      channelData.humanRequests += 1
    }

    // Contar mensagens
    conv.messages.forEach((msg) => {
      channelData.messages += 1

      // Mensagens da IA
      if (msg.direction === "AI") {
        channelData.iaMessages += 1
      }

      // Mensagens humanas (OUTGOING com authorUserId)
      if (msg.direction === "OUTGOING" && msg.authorUserId) {
        channelData.humanMessages += 1
      }
    })
  })

  // Converter para array e ordenar por conversas (desc)
  const metrics = Array.from(channelMap.values()).sort(
    (a, b) => b.conversations - a.conversations
  )

  return metrics
}

/**
 * Retorna dados diários por canal (para gráfico de linha)
 */
export async function getChannelDailyMetrics({
  workspaceId,
  startDate,
  endDate,
  channelId,
  departmentId,
}: GetChannelMetricsParams): Promise<ChannelDailyMetric[]> {

  const conversationsWhere: any = {
    workspaceId,
    createdAt: {
      gte: startDate,
      lte: endDate,
    },
  }

  if (channelId) {
    conversationsWhere.channelId = channelId
  }

  if (departmentId) {
    conversationsWhere.departmentId = departmentId
  }

  // Buscar conversas com canal
  const conversations = await prisma.conversation.findMany({
    where: conversationsWhere,
    include: {
      channel: true,
    },
  })

  // Agrupar por dia e canal
  const dailyMap = new Map<
    string,
    Map<string, { channelName: string; count: number }>
  >()

  conversations.forEach((conv) => {
    const dateKey = format(new Date(conv.createdAt), "yyyy-MM-dd")
    const chId = conv.channelId
    const chName = conv.channel.name

    if (!dailyMap.has(dateKey)) {
      dailyMap.set(dateKey, new Map())
    }

    const dayChannels = dailyMap.get(dateKey)!

    if (!dayChannels.has(chId)) {
      dayChannels.set(chId, {
        channelName: chName,
        count: 0,
      })
    }

    const channelData = dayChannels.get(chId)!
    channelData.count += 1
  })

  // Converter para array
  const dailyMetrics: ChannelDailyMetric[] = []

  dailyMap.forEach((channels, dateISO) => {
    channels.forEach((data, chId) => {
      dailyMetrics.push({
        date: format(new Date(dateISO), "dd/MM"),
        dateISO,
        channelId: chId,
        channelName: data.channelName,
        totalConversations: data.count,
      })
    })
  })

  // Ordenar por data e canal
  dailyMetrics.sort((a, b) => {
    if (a.dateISO !== b.dateISO) {
      return a.dateISO.localeCompare(b.dateISO)
    }
    return a.channelName.localeCompare(b.channelName)
  })

  return dailyMetrics
}

/**
 * Busca métricas gerais para os cards de resumo
 */
export async function getChannelSummaryCards({
  workspaceId,
  startDate,
  endDate,
  channelId,
  departmentId,
}: GetChannelMetricsParams): Promise<{
  activeChannels: number
  totalConversations: number
  totalMessages: number
  iaMessagesPercentage: number
}> {
  const summaryMetrics = await getChannelSummaryMetrics({
    workspaceId,
    startDate,
    endDate,
    channelId,
    departmentId,
  })

  const activeChannels = summaryMetrics.length
  const totalConversations = summaryMetrics.reduce(
    (sum, m) => sum + m.conversations,
    0
  )
  const totalMessages = summaryMetrics.reduce((sum, m) => sum + m.messages, 0)
  const totalIaMessages = summaryMetrics.reduce(
    (sum, m) => sum + m.iaMessages,
    0
  )

  const iaMessagesPercentage =
    totalMessages > 0 ? (totalIaMessages / totalMessages) * 100 : 0

  return {
    activeChannels,
    totalConversations,
    totalMessages,
    iaMessagesPercentage: Math.round(iaMessagesPercentage * 10) / 10,
  }
}

