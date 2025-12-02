"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { revalidatePath } from "next/cache"

export interface AiConfigFormData {
  openaiApiKey?: string
  defaultModel?: string
  temperature?: number
  maxTokens?: number
  systemPrompt?: string
  isEnabled?: boolean
  autoStartOnNewConversations?: boolean
}

export async function getAiConfigForCurrentWorkspace() {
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

  // Mascarar a API key (mostrar apenas últimos 4 caracteres)
  const maskedApiKey = aiConfig.openaiApiKey
    ? `sk-...${aiConfig.openaiApiKey.slice(-4)}`
    : ""

  return {
    id: aiConfig.id,
    workspaceId: aiConfig.workspaceId,
    openaiApiKey: maskedApiKey,
    hasApiKey: !!aiConfig.openaiApiKey && !aiConfig.openaiApiKey.includes("DEMO-PLACEHOLDER"),
    defaultModel: aiConfig.defaultModel,
    temperature: aiConfig.temperature,
    maxTokens: aiConfig.maxTokens,
    systemPrompt: aiConfig.systemPrompt || "",
    canScheduleAppointments: aiConfig.canScheduleAppointments,
    canRescheduleAppointments: aiConfig.canRescheduleAppointments,
    canCancelAppointments: aiConfig.canCancelAppointments,
    isEnabled: aiConfig.isEnabled,
    autoStartOnNewConversations: aiConfig.autoStartOnNewConversations,
    allowedCalendarIds: aiConfig.calendars.map((ac) => ac.calendarId),
  }
}

export async function updateAiConfig(data: AiConfigFormData) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Buscar config atual para preservar a API key se não for fornecida
  const currentConfig = await prisma.aiConfig.findUnique({
    where: { workspaceId },
  })

  if (!currentConfig) {
    throw new Error("Configuração de IA não encontrada")
  }

  // Se não forneceu nova API key, manter a atual
  const updateData: any = {}
  if (data.openaiApiKey !== undefined) {
    updateData.openaiApiKey = data.openaiApiKey.trim()
  }
  if (data.defaultModel !== undefined) {
    updateData.defaultModel = data.defaultModel
  }
  if (data.temperature !== undefined) {
    updateData.temperature = data.temperature
  }
  if (data.maxTokens !== undefined) {
    updateData.maxTokens = data.maxTokens
  }
  if (data.systemPrompt !== undefined) {
    updateData.systemPrompt = data.systemPrompt
  }
  if (data.isEnabled !== undefined) {
    updateData.isEnabled = data.isEnabled
  }
  if (data.autoStartOnNewConversations !== undefined) {
    updateData.autoStartOnNewConversations = data.autoStartOnNewConversations
  }

  await prisma.aiConfig.update({
    where: { workspaceId },
    data: updateData,
  })

  revalidatePath("/app/ai")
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

