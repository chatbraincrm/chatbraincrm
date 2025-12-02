"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"

export type AgentPerformanceRow = {
  agentId: string
  agentName: string
  totalConversations: number
  totalMessages: number
  totalHumanRequests: number
  avgFirstResponseTimeMs: number | null
  avgResolutionTimeMs: number | null
  lastConversationAt: Date | null
}

export type AgentsPerformanceSummary = {
  totalAgents: number
  totalConversations: number
  avgFirstResponseTimeMs: number | null
  avgResolutionTimeMs: number | null
}

export interface GetAgentsPerformanceReportParams {
  workspaceId: string
  from: Date
  to: Date
  channelIds?: string[]
  agentIds?: string[]
  departmentId?: string | null
}

export interface AgentsPerformanceReport {
  summary: AgentsPerformanceSummary
  rows: AgentPerformanceRow[]
}

/**
 * Calcula o desempenho dos atendentes no período
 */
export async function getAgentsPerformanceReport({
  workspaceId,
  from,
  to,
  channelIds,
  agentIds,
  departmentId,
}: GetAgentsPerformanceReportParams): Promise<AgentsPerformanceReport> {
  // 1. Buscar todas as conversas no período com filtros
  // IMPORTANTE: Incluir conversas mesmo sem assignedToUserId para ter dados
  // Vamos buscar todas e depois filtrar por quem realmente tem mensagens de humanos
  const conversationsWhere: any = {
    workspaceId,
    createdAt: {
      gte: from,
      lte: to,
    },
  }

  if (channelIds && channelIds.length > 0) {
    conversationsWhere.channelId = {
      in: channelIds,
    }
  }

  if (departmentId) {
    conversationsWhere.departmentId = departmentId
  }

  // Nota: filtro de agentIds será aplicado depois no processamento,
  // pois precisamos considerar tanto assignedToUserId quanto authorUserId das mensagens

  const conversations = await prisma.conversation.findMany({
    where: conversationsWhere,
    include: {
      assignedToUser: true,
      messages: {
        orderBy: {
          createdAt: "asc",
        },
        include: {
          authorUser: true,
        },
      },
    },
  })

  // 2. Agrupar por atendente
  // Estratégia: usar assignedToUser quando disponível, senão usar authorUserId das mensagens OUTGOING
  const agentMap = new Map<
    string,
    {
      agentId: string
      agentName: string
      conversations: typeof conversations
      firstResponseTimes: number[]
      resolutionTimes: number[]
    }
  >()

  // Primeiro, buscar todos os usuários que podem ser atendentes para ter os nomes
  const uniqueAgentIds = new Set<string>()
  conversations.forEach((conv) => {
    if (conv.assignedToUserId) {
      uniqueAgentIds.add(conv.assignedToUserId)
    }
    conv.messages.forEach((msg) => {
      if (msg.direction === "OUTGOING" && msg.authorUserId) {
        uniqueAgentIds.add(msg.authorUserId)
      }
    })
  })

  const users = uniqueAgentIds.size > 0
    ? await prisma.user.findMany({
        where: {
          id: { in: Array.from(uniqueAgentIds) },
        },
      })
    : []

  const userMap = new Map(users.map((u) => [u.id, u]))

  conversations.forEach((conv) => {
    // Determinar o atendente: priorizar assignedToUser, senão usar o primeiro autor de mensagem OUTGOING
    let agentId: string | null = null
    let agentName = "Sem atendente"

    if (conv.assignedToUserId) {
      agentId = conv.assignedToUserId
      const user = userMap.get(agentId)
      agentName = user?.name || "Sem nome"
    } else {
      // Buscar primeiro autor de mensagem OUTGOING
      const firstOutgoingMessage = conv.messages.find(
        (m) => m.direction === "OUTGOING" && m.authorUserId
      )
      if (firstOutgoingMessage?.authorUserId) {
        agentId = firstOutgoingMessage.authorUserId
        const user = userMap.get(agentId)
        agentName = user?.name || "Sem nome"
      }
    }

    // Se não encontrou atendente, pular esta conversa
    if (!agentId) return

    // Aplicar filtro de agentIds (parâmetro) se especificado
    if (agentIds && agentIds.length > 0 && !agentIds.includes(agentId)) {
      return
    }

    if (!agentMap.has(agentId)) {
      agentMap.set(agentId, {
        agentId,
        agentName,
        conversations: [],
        firstResponseTimes: [],
        resolutionTimes: [],
      })
    }

    const agentData = agentMap.get(agentId)!

    // Adicionar conversa
    agentData.conversations.push(conv)

    // Calcular tempo de primeira resposta
    const firstIncomingMessage = conv.messages.find(
      (m) => m.direction === "INCOMING"
    )
    const firstOutgoingMessage = conv.messages.find(
      (m) => m.direction === "OUTGOING" && m.authorUserId === agentId
    )

    if (firstIncomingMessage && firstOutgoingMessage) {
      const firstResponseTime =
        firstOutgoingMessage.createdAt.getTime() -
        firstIncomingMessage.createdAt.getTime()
      if (firstResponseTime > 0) {
        agentData.firstResponseTimes.push(firstResponseTime)
      }
    }

    // Calcular tempo de resolução (primeira mensagem até última)
    if (conv.messages.length > 0) {
      const firstMessage = conv.messages[0]
      const lastMessage = conv.messages[conv.messages.length - 1]
      const resolutionTime =
        lastMessage.createdAt.getTime() - firstMessage.createdAt.getTime()
      if (resolutionTime > 0) {
        agentData.resolutionTimes.push(resolutionTime)
      }
    }
  })

  // 3. Construir rows
  const rows: AgentPerformanceRow[] = Array.from(agentMap.values()).map(
    (agentData) => {
      const totalConversations = agentData.conversations.length
      const totalMessages = agentData.conversations.reduce(
        (sum, conv) => sum + conv.messages.length,
        0
      )
      const totalHumanRequests = agentData.conversations.filter(
        (conv) => conv.humanRequested
      ).length

      const avgFirstResponseTimeMs =
        agentData.firstResponseTimes.length > 0
          ? Math.round(
              agentData.firstResponseTimes.reduce((a, b) => a + b, 0) /
                agentData.firstResponseTimes.length
            )
          : null

      const avgResolutionTimeMs =
        agentData.resolutionTimes.length > 0
          ? Math.round(
              agentData.resolutionTimes.reduce((a, b) => a + b, 0) /
                agentData.resolutionTimes.length
            )
          : null

      const lastConversationAt =
        agentData.conversations.length > 0
          ? agentData.conversations.reduce((latest, conv) => {
              return conv.updatedAt > latest ? conv.updatedAt : latest
            }, agentData.conversations[0].updatedAt)
          : null

      return {
        agentId: agentData.agentId,
        agentName: agentData.agentName,
        totalConversations,
        totalMessages,
        totalHumanRequests,
        avgFirstResponseTimeMs,
        avgResolutionTimeMs,
        lastConversationAt,
      }
    }
  )

  // Ordenar por totalConversations desc
  rows.sort((a, b) => b.totalConversations - a.totalConversations)

  // 4. Calcular resumo geral
  const totalAgents = rows.length
  const totalConversations = rows.reduce(
    (sum, row) => sum + row.totalConversations,
    0
  )

  const allFirstResponseTimes = rows
    .map((row) => row.avgFirstResponseTimeMs)
    .filter((t): t is number => t !== null)

  const avgFirstResponseTimeMs =
    allFirstResponseTimes.length > 0
      ? Math.round(
          allFirstResponseTimes.reduce((a, b) => a + b, 0) /
            allFirstResponseTimes.length
        )
      : null

  const allResolutionTimes = rows
    .map((row) => row.avgResolutionTimeMs)
    .filter((t): t is number => t !== null)

  const avgResolutionTimeMs =
    allResolutionTimes.length > 0
      ? Math.round(
          allResolutionTimes.reduce((a, b) => a + b, 0) /
            allResolutionTimes.length
        )
      : null

  const summary: AgentsPerformanceSummary = {
    totalAgents,
    totalConversations,
    avgFirstResponseTimeMs,
    avgResolutionTimeMs,
  }

  return {
    summary,
    rows,
  }
}

/**
 * Busca lista de atendentes do workspace
 */
export async function getWorkspaceAgents(workspaceId: string) {
  try {
    const workspaceUsers = await prisma.workspaceUser.findMany({
      where: {
        workspaceId,
        role: {
          in: ["OWNER", "ADMIN", "AGENT"],
        },
      },
      include: {
        user: true,
      },
    })

    return workspaceUsers.map((wu) => ({
      id: wu.user.id,
      name: wu.user.name,
      email: wu.user.email ?? null,
    }))
  } catch (error) {
    console.error("[getWorkspaceAgents] Erro ao buscar atendentes:", error)
    return []
  }
}

/**
 * Busca lista de canais do workspace
 */
export async function getWorkspaceChannels(workspaceId: string) {
  try {
    const channels = await prisma.channel.findMany({
      where: {
        workspaceId,
        status: "ACTIVE",
      },
    })

    return channels.map((ch) => ({
      id: ch.id,
      name: ch.name,
      type: ch.type,
    }))
  } catch (error) {
    console.error("[getWorkspaceChannels] Erro ao buscar canais:", error)
    return []
  }
}

