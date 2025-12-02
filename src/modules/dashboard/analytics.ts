"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { format } from "date-fns"
import { getRangeDates } from "@/lib/date-range"

export interface DashboardAnalyticsFilters {
  workspaceId: string
  from: Date
  to: Date
}

export type DonutMetric = {
  id: string
  label: string
  total: number
}

export type DailyMetric = {
  date: string // "23/11"
  dateISO: string // "2025-11-23"
  total: number
}

export type PlatformDailyMetric = {
  date: string
  dateISO: string
  total: number
  [platform: string]: number | string // whatsapp: 10, instagram: 5, etc.
}

export interface DashboardAnalytics {
  departments: DonutMetric[]
  agents: DonutMetric[]
  daily: DailyMetric[]
  platforms: PlatformDailyMetric[]
}

/**
 * Busca analytics do dashboard com agregações
 */
export async function getDashboardAnalytics(
  filters: DashboardAnalyticsFilters
): Promise<DashboardAnalytics> {
  const { workspaceId, from, to } = filters

  console.log("[dashboard] getDashboardAnalytics", {
    workspaceId,
    from: from.toISOString(),
    to: to.toISOString(),
  })

  // 1. Buscar todas as conversas no período
  const conversationsWithDeals = await prisma.conversation.findMany({
    where: {
      workspaceId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    include: {
      channel: true,
      assignedToUser: true,
      department: true,
    },
  })

  console.log("[dashboard] conversationsCount", conversationsWithDeals.length)

  // Buscar deals associados às conversas (para agrupar por departamento/pipeline)
  const conversationIds = conversationsWithDeals.map((c) => c.id).filter(Boolean)
  const deals =
    conversationIds.length > 0
      ? await prisma.deal.findMany({
          where: {
            workspaceId,
            conversationId: {
              in: conversationIds,
            },
          },
          include: {
            pipeline: true,
          },
        })
      : []

  const dealByConversationId = new Map(
    deals.filter((d) => d.conversationId).map((d) => [d.conversationId!, d])
  )

  // Agrupar por departamento (usando departmentId real)
  const departmentMap = new Map<string, { name: string; color: string | null; count: number }>()
  conversationsWithDeals.forEach((conv) => {
    if (conv.departmentId && conv.department) {
      const deptId = conv.departmentId
      if (!departmentMap.has(deptId)) {
        departmentMap.set(deptId, {
          name: conv.department.name,
          color: conv.department.color,
          count: 0,
        })
      }
      const dept = departmentMap.get(deptId)!
      dept.count += 1
    } else {
      // Sem departamento
      if (!departmentMap.has("__no_department__")) {
        departmentMap.set("__no_department__", {
          name: "Sem departamento",
          color: null,
          count: 0,
        })
      }
      const dept = departmentMap.get("__no_department__")!
      dept.count += 1
    }
  })

  const departments: DonutMetric[] = Array.from(departmentMap.values())
    .sort((a, b) => b.count - a.count)
    .map((dept, index) => ({
      id: `dept-${index}`,
      label: dept.name,
      total: dept.count,
    }))

  console.log("[dashboard] departmentMetrics", {
    range: `${from.toISOString()} to ${to.toISOString()}`,
    workspaceId,
    data: departments,
  })

  // 2. Agregação por Atendente
  const agentMap = new Map<string, number>()
  conversationsWithDeals.forEach((conv) => {
    if (conv.assignedToUser) {
      const agentName = conv.assignedToUser.name
      agentMap.set(agentName, (agentMap.get(agentName) || 0) + 1)
    } else if (conv.currentHandler === "HUMAN") {
      agentMap.set("Sem atendente", (agentMap.get("Sem atendente") || 0) + 1)
    } else {
      agentMap.set("IA apenas", (agentMap.get("IA apenas") || 0) + 1)
    }
  })

  const agents: DonutMetric[] = Array.from(agentMap.entries()).map(
    ([label, total], index) => ({
      id: `agent-${index}`,
      label,
      total,
    })
  )

  console.log("[dashboard] agentMetrics", {
    range: `${from.toISOString()} to ${to.toISOString()}`,
    workspaceId,
    data: agents,
  })

  // 3. Timeline por dia e por plataforma
  const channelLabels: Record<string, string> = {
    WHATSAPP_OFFICIAL: "WhatsApp Oficial",
    WHATSAPP_UNOFFICIAL: "WhatsApp",
    INSTAGRAM_DM: "Instagram",
    FACEBOOK_MESSENGER: "Facebook Messenger",
    INTERNAL_WEBCHAT: "Webchat",
  }

  const timelineMap = new Map<
    string,
    { total: number; byChannel: Record<string, number> }
  >()

  conversationsWithDeals.forEach((conv) => {
    const dateKey = format(new Date(conv.createdAt), "yyyy-MM-dd")
    const dateFormatted = format(new Date(conv.createdAt), "dd/MM")

    if (!timelineMap.has(dateKey)) {
      timelineMap.set(dateKey, {
        total: 0,
        byChannel: {},
      })
    }

    const dayData = timelineMap.get(dateKey)!
    dayData.total += 1

    const channelLabel =
      channelLabels[conv.channel.type] || conv.channel.name || conv.channel.type
    dayData.byChannel[channelLabel] =
      (dayData.byChannel[channelLabel] || 0) + 1
  })

  // Converter para arrays
  const daily: DailyMetric[] = Array.from(timelineMap.entries())
    .map(([dateISO, data]) => ({
      date: format(new Date(dateISO), "dd/MM"),
      dateISO,
      total: data.total,
    }))
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO))

  const platforms: PlatformDailyMetric[] = Array.from(timelineMap.entries())
    .map(([dateISO, data]) => {
      const result: PlatformDailyMetric = {
        date: format(new Date(dateISO), "dd/MM"),
        dateISO,
        total: data.total,
      }
      Object.entries(data.byChannel).forEach(([platform, count]) => {
        result[platform] = count
      })
      return result
    })
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO))

  console.log("[dashboard] dailyMetrics", {
    range: `${from.toISOString()} to ${to.toISOString()}`,
    workspaceId,
    data: daily,
  })

  console.log("[dashboard] platformMetrics", {
    range: `${from.toISOString()} to ${to.toISOString()}`,
    workspaceId,
    data: platforms,
  })

  const result: DashboardAnalytics = {
    departments,
    agents,
    daily,
    platforms,
  }

  console.log("[dashboard] analytics result", {
    departments: result.departments.length,
    agents: result.agents.length,
    daily: result.daily.length,
    platforms: result.platforms.length,
  })

  return result
}

/**
 * Helper para buscar analytics do workspace atual
 */
export async function getDashboardAnalyticsForCurrentWorkspace(
  range: "7d" | "30d" | "90d"
): Promise<DashboardAnalytics> {
  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  const { from, to } = getRangeDates(range)

  return getDashboardAnalytics({
    workspaceId,
    from,
    to,
  })
}
