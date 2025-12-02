"use server"

import { prisma } from "@/lib/prisma"
import { format } from "date-fns"

export type OverviewDailyRow = {
  date: string // "23/11"
  dateISO: string // "2025-11-23"
  conversations: number
  messagesTotal: number
  messagesAI: number
  messagesHuman: number
  humanRequests: number
}

export type OverviewSummary = {
  totalConversations: number
  totalMessages: number
  aiMessagesPercentage: number // 0–100
  humanRequests: number
}

export type OverviewReport = {
  summary: OverviewSummary
  daily: OverviewDailyRow[]
}

export interface GetOverviewReportParams {
  workspaceId: string
  from: Date
  to: Date
  channelId?: string
  agentUserId?: string
  departmentId?: string | null
}

/**
 * Retorna relatório consolidado de atendimento
 */
export async function getOverviewReport({
  workspaceId,
  from,
  to,
  channelId,
  agentUserId,
  departmentId,
}: GetOverviewReportParams): Promise<OverviewReport> {
  // 1. Construir filtros para conversas
  const conversationsWhere: any = {
    workspaceId,
    createdAt: {
      gte: from,
      lte: to,
    },
  }

  if (channelId) {
    conversationsWhere.channelId = channelId
  }

  if (agentUserId) {
    conversationsWhere.assignedToUserId = agentUserId
  }

  if (departmentId) {
    conversationsWhere.departmentId = departmentId
  }

  // 2. Buscar todas as conversas no período
  const conversations = await prisma.conversation.findMany({
    where: conversationsWhere,
    include: {
      messages: true,
    },
  })

  // 3. Processar mensagens das conversas já carregadas
  // (não precisamos buscar mensagens separadamente, já vêm no include)

  // 4. Agrupar por dia
  const dailyMap = new Map<
    string,
    {
      dateISO: string
      conversations: number
      messagesTotal: number
      messagesAI: number
      messagesHuman: number
      humanRequests: number
    }
  >()

  // Processar conversas
  conversations.forEach((conv) => {
    const convDateKey = format(new Date(conv.createdAt), "yyyy-MM-dd")

    // Inicializar dia da conversa se não existir
    if (!dailyMap.has(convDateKey)) {
      dailyMap.set(convDateKey, {
        dateISO: convDateKey,
        conversations: 0,
        messagesTotal: 0,
        messagesAI: 0,
        messagesHuman: 0,
        humanRequests: 0,
      })
    }

    const convDayData = dailyMap.get(convDateKey)!

    // Contar conversa
    convDayData.conversations += 1

    // Contar pedido de humano
    if (conv.humanRequested) {
      convDayData.humanRequests += 1
    }

    // Processar mensagens da conversa (agrupar por dia da mensagem)
    conv.messages.forEach((msg) => {
      const msgDateKey = format(new Date(msg.createdAt), "yyyy-MM-dd")

      // Verificar se a mensagem está no período
      if (new Date(msg.createdAt) >= from && new Date(msg.createdAt) <= to) {
        // Inicializar dia da mensagem se não existir
        if (!dailyMap.has(msgDateKey)) {
          dailyMap.set(msgDateKey, {
            dateISO: msgDateKey,
            conversations: 0,
            messagesTotal: 0,
            messagesAI: 0,
            messagesHuman: 0,
            humanRequests: 0,
          })
        }

        const msgDayData = dailyMap.get(msgDateKey)!

        // Contar mensagem
        msgDayData.messagesTotal += 1

        // Mensagens da IA
        if (msg.direction === "AI") {
          msgDayData.messagesAI += 1
        }

        // Mensagens humanas (OUTGOING com authorUserId)
        if (msg.direction === "OUTGOING" && msg.authorUserId) {
          msgDayData.messagesHuman += 1
        }
      }
    })
  })

  // 5. Converter para array e ordenar por data (mais recente primeiro)
  const daily: OverviewDailyRow[] = Array.from(dailyMap.values())
    .map((day) => ({
      date: format(new Date(day.dateISO), "dd/MM"),
      dateISO: day.dateISO,
      conversations: day.conversations,
      messagesTotal: day.messagesTotal,
      messagesAI: day.messagesAI,
      messagesHuman: day.messagesHuman,
      humanRequests: day.humanRequests,
    }))
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO))

  // 6. Calcular resumo geral
  const totalConversations = daily.reduce(
    (sum, day) => sum + day.conversations,
    0
  )
  const totalMessages = daily.reduce((sum, day) => sum + day.messagesTotal, 0)
  const totalAiMessages = daily.reduce((sum, day) => sum + day.messagesAI, 0)
  const totalHumanRequests = daily.reduce(
    (sum, day) => sum + day.humanRequests,
    0
  )

  const aiMessagesPercentage =
    totalMessages > 0 ? (totalAiMessages / totalMessages) * 100 : 0

  const summary: OverviewSummary = {
    totalConversations,
    totalMessages,
    aiMessagesPercentage: Math.round(aiMessagesPercentage * 10) / 10,
    humanRequests: totalHumanRequests,
  }

  return {
    summary,
    daily,
  }
}

