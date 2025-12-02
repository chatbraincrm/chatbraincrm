"use server"

import { prisma } from "@/lib/prisma"
import { format } from "date-fns"

export type DepartmentSummaryMetric = {
  departmentId: string | null
  name: string // "Sem departamento" se null
  color?: string | null // para badges/gráficos
  conversations: number
  messages: number
  aiMessages: number
  humanRequests: number
  aiMessagesPercentage: number // 0–100
  avgResolutionTimeMs?: number | null
}

export type DepartmentsReportCards = {
  totalConversations: number
  totalMessages: number
  aiPercentage: number
  humanRequests: number
}

export type DepartmentsDonutData = {
  departmentId: string | null
  name: string
  value: number // número de conversas
  color?: string | null
}

export type DepartmentsDailySeries = {
  date: string // "2025-11-23"
  dateFormatted: string // "23/11"
  totalConversations: number
}

export type DepartmentsReportMetrics = {
  cards: DepartmentsReportCards
  departments: DepartmentSummaryMetric[]
  donutData: DepartmentsDonutData[]
  dailySeries: DepartmentsDailySeries[]
}

export interface GetDepartmentsReportParams {
  workspaceId: string
  startDate: Date
  endDate: Date
  channelId?: string | null
  departmentId?: string | null
}

/**
 * Retorna relatório consolidado de departamentos
 */
export async function getDepartmentsReport({
  workspaceId,
  startDate,
  endDate,
  channelId,
  departmentId,
}: GetDepartmentsReportParams): Promise<DepartmentsReportMetrics> {
  // 1. Construir filtros para conversas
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

  // Se departmentId for fornecido, filtrar apenas esse departamento
  // Caso contrário, buscar todos os departamentos para agrupar
  if (departmentId) {
    conversationsWhere.departmentId = departmentId
  }

  // 2. Buscar todas as conversas no período com departamentos
  const conversations = await prisma.conversation.findMany({
    where: conversationsWhere,
    include: {
      department: true,
      messages: {
        where: {
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      },
    },
  })

  // 3. Agrupar por departamento
  const departmentMap = new Map<
    string | null,
    {
      departmentId: string | null
      name: string
      color: string | null
      conversations: number
      messages: number
      aiMessages: number
      humanRequests: number
      conversationIds: string[]
    }
  >()

  conversations.forEach((conv) => {
    const deptId = conv.departmentId
    const deptName = conv.department?.name || "Sem departamento"
    const deptColor = conv.department?.color || null

    if (!departmentMap.has(deptId)) {
      departmentMap.set(deptId, {
        departmentId: deptId,
        name: deptName,
        color: deptColor,
        conversations: 0,
        messages: 0,
        aiMessages: 0,
        humanRequests: 0,
        conversationIds: [],
      })
    }

    const deptData = departmentMap.get(deptId)!
    deptData.conversations += 1
    deptData.conversationIds.push(conv.id)

    // Contar pedidos de humano
    if (conv.humanRequested) {
      deptData.humanRequests += 1
    }

    // Processar mensagens
    conv.messages.forEach((msg) => {
      deptData.messages += 1

      // Mensagens da IA
      if (msg.direction === "AI") {
        deptData.aiMessages += 1
      }
    })
  })

  // 4. Converter para array e calcular percentuais
  const departments: DepartmentSummaryMetric[] = Array.from(
    departmentMap.values()
  )
    .map((dept) => {
      const aiPercentage =
        dept.messages > 0 ? (dept.aiMessages / dept.messages) * 100 : 0

      return {
        departmentId: dept.departmentId,
        name: dept.name,
        color: dept.color,
        conversations: dept.conversations,
        messages: dept.messages,
        aiMessages: dept.aiMessages,
        humanRequests: dept.humanRequests,
        aiMessagesPercentage: Math.round(aiPercentage * 10) / 10,
        avgResolutionTimeMs: null, // TODO: calcular quando houver campo de resolução
      }
    })
    .sort((a, b) => b.conversations - a.conversations) // Ordenar por conversas (desc)

  // 5. Calcular cards de resumo
  const totalConversations = departments.reduce(
    (sum, dept) => sum + dept.conversations,
    0
  )
  const totalMessages = departments.reduce((sum, dept) => sum + dept.messages, 0)
  const totalAiMessages = departments.reduce(
    (sum, dept) => sum + dept.aiMessages,
    0
  )
  const totalHumanRequests = departments.reduce(
    (sum, dept) => sum + dept.humanRequests,
    0
  )

  const aiPercentage =
    totalMessages > 0 ? (totalAiMessages / totalMessages) * 100 : 0

  const cards: DepartmentsReportCards = {
    totalConversations,
    totalMessages,
    aiPercentage: Math.round(aiPercentage * 10) / 10,
    humanRequests: totalHumanRequests,
  }

  // 6. Preparar dados para donut (apenas departamentos com conversas)
  const donutData: DepartmentsDonutData[] = departments
    .filter((dept) => dept.conversations > 0)
    .map((dept) => ({
      departmentId: dept.departmentId,
      name: dept.name,
      value: dept.conversations,
      color: dept.color,
    }))

  // 7. Preparar série diária (evolução de conversas por dia)
  const dailyMap = new Map<string, number>()

  conversations.forEach((conv) => {
    const dateKey = format(new Date(conv.createdAt), "yyyy-MM-dd")
    dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + 1)
  })

  const dailySeries: DepartmentsDailySeries[] = Array.from(dailyMap.entries())
    .map(([dateISO, total]) => ({
      date: dateISO,
      dateFormatted: format(new Date(dateISO), "dd/MM"),
      totalConversations: total,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    cards,
    departments,
    donutData,
    dailySeries,
  }
}

