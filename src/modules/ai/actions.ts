"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { revalidatePath } from "next/cache"

export interface AiConfigData {
  id: string
  openaiApiKey: string
  defaultModel: string
  temperature: number
  maxTokens: number
  systemPrompt: string | null
  canScheduleAppointments: boolean
  canRescheduleAppointments: boolean
  canCancelAppointments: boolean
  isEnabled: boolean
  autoStartOnNewConversations: boolean
  allowedCalendarIds: string[]
}

export async function getAiConfig(): Promise<AiConfigData | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const aiConfig = await prisma.aiConfig.findUnique({
    where: { workspaceId },
    include: {
      calendars: {
        include: {
          calendar: true,
        },
      },
    },
  })

  if (!aiConfig) {
    return null
  }

  return {
    id: aiConfig.id,
    openaiApiKey: aiConfig.openaiApiKey,
    defaultModel: aiConfig.defaultModel,
    temperature: aiConfig.temperature,
    maxTokens: aiConfig.maxTokens,
    systemPrompt: aiConfig.systemPrompt,
    canScheduleAppointments: aiConfig.canScheduleAppointments,
    canRescheduleAppointments: aiConfig.canRescheduleAppointments,
    canCancelAppointments: aiConfig.canCancelAppointments,
    isEnabled: aiConfig.isEnabled,
    autoStartOnNewConversations: aiConfig.autoStartOnNewConversations,
    allowedCalendarIds: aiConfig.calendars.map((ac) => ac.calendarId),
  }
}

export async function updateAiConfigPermissions(
  canSchedule: boolean,
  canReschedule: boolean,
  canCancel: boolean
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  await prisma.aiConfig.update({
    where: { workspaceId },
    data: {
      canScheduleAppointments: canSchedule,
      canRescheduleAppointments: canReschedule,
      canCancelAppointments: canCancel,
    },
  })

  revalidatePath("/app/ai")
}

export async function updateAiConfigCalendars(
  calendarIds: string[]
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const aiConfig = await prisma.aiConfig.findUnique({
    where: { workspaceId },
  })

  if (!aiConfig) {
    throw new Error("Configuração de IA não encontrada")
  }

  // Remover todos os vínculos existentes
  await prisma.aiConfigCalendar.deleteMany({
    where: { aiConfigId: aiConfig.id },
  })

  // Criar novos vínculos
  if (calendarIds.length > 0) {
    await prisma.aiConfigCalendar.createMany({
      data: calendarIds.map((calendarId) => ({
        aiConfigId: aiConfig.id,
        calendarId,
      })),
    })
  }

  revalidatePath("/app/ai")
}

