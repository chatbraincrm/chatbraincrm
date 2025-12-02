"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getSession } from "@/lib/get-session"
import { revalidatePath } from "next/cache"

export interface AICreateAppointmentParams {
  workspaceId: string
  conversationId: string
  contactId?: string
  calendarId: string
  title: string
  notes?: string
  start: Date
  end: Date
  createdBy: string // "ai" ou userId
}

export interface AIRescheduleAppointmentParams {
  workspaceId: string
  appointmentId: string
  newStart: Date
  newEnd: Date
  reason?: string
  updatedBy: string // "ai" ou userId
}

export interface AICancelAppointmentParams {
  workspaceId: string
  appointmentId: string
  reason?: string
  updatedBy: string // "ai" ou userId
}

/**
 * Valida se a IA tem permissão para agendar
 */
async function validateAISchedulingPermission(
  workspaceId: string,
  action: "schedule" | "reschedule" | "cancel"
): Promise<{ allowed: boolean; allowedCalendarIds: string[] }> {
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

  if (!aiConfig || !aiConfig.isEnabled) {
    return { allowed: false, allowedCalendarIds: [] }
  }

  let hasPermission = false
  switch (action) {
    case "schedule":
      hasPermission = aiConfig.canScheduleAppointments
      break
    case "reschedule":
      hasPermission = aiConfig.canRescheduleAppointments
      break
    case "cancel":
      hasPermission = aiConfig.canCancelAppointments
      break
  }

  const allowedCalendarIds = aiConfig.calendars
    .filter((ac) => ac.calendar.isActive)
    .map((ac) => ac.calendarId)

  return {
    allowed: hasPermission,
    allowedCalendarIds,
  }
}

/**
 * Cria um agendamento pela IA
 */
export async function aiCreateAppointment(
  params: AICreateAppointmentParams
): Promise<{ id: string; title: string; startDate: Date; endDate: Date }> {
  // Validar workspace
  if (!params.workspaceId) {
    throw new Error("Workspace ID é obrigatório")
  }

  // Validar permissões
  const { allowed, allowedCalendarIds } = await validateAISchedulingPermission(
    params.workspaceId,
    "schedule"
  )

  if (!allowed) {
    throw new Error("IA não tem permissão para agendar compromissos")
  }

  if (!allowedCalendarIds.includes(params.calendarId)) {
    throw new Error("Calendário não está autorizado para uso pela IA")
  }

  // Validar intervalo de tempo
  if (params.start >= params.end) {
    throw new Error("Data de início deve ser anterior à data de fim")
  }

  // Validar se o calendário existe e pertence ao workspace
  const calendar = await prisma.calendar.findFirst({
    where: {
      id: params.calendarId,
      workspaceId: params.workspaceId,
      isActive: true,
    },
  })

  if (!calendar) {
    throw new Error("Calendário não encontrado ou inativo")
  }

  // Criar o agendamento
  const appointment = await prisma.appointment.create({
    data: {
      workspaceId: params.workspaceId,
      calendarId: params.calendarId,
      contactId: params.contactId,
      conversationId: params.conversationId,
      title: params.title,
      description: params.notes,
      startDate: params.start,
      endDate: params.end,
      status: "SCHEDULED",
      source: "AGENT_AI",
      createdByUserId: params.createdBy === "ai" ? null : params.createdBy,
    },
  })

  revalidatePath("/app/calendar")
  revalidatePath("/app/inbox")

  return {
    id: appointment.id,
    title: appointment.title,
    startDate: appointment.startDate,
    endDate: appointment.endDate,
  }
}

/**
 * Busca os calendários permitidos para a IA usar
 */
export async function getAIAllowedCalendars(): Promise<
  Array<{ id: string; name: string; color: string | null }>
> {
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

  if (!aiConfig || !aiConfig.isEnabled || !aiConfig.canScheduleAppointments) {
    return []
  }

  return aiConfig.calendars
    .filter((ac) => ac.calendar.isActive)
    .map((ac) => ({
      id: ac.calendar.id,
      name: ac.calendar.name,
      color: ac.calendar.color,
    }))
}

/**
 * Cria um agendamento de teste (helper para UI)
 */
export async function createTestAppointment(params: {
  conversationId: string
  contactId?: string
  calendarId: string
  title: string
  start: Date
  end: Date
}): Promise<{ id: string; title: string; startDate: Date; endDate: Date }> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  return aiCreateAppointment({
    workspaceId,
    conversationId: params.conversationId,
    contactId: params.contactId,
    calendarId: params.calendarId,
    title: params.title,
    notes: "Agendamento criado via botão de teste na Inbox",
    start: params.start,
    end: params.end,
    createdBy: session.user.id,
  })
}

/**
 * Remarca um agendamento pela IA
 */
export async function aiRescheduleAppointment(
  params: AIRescheduleAppointmentParams
): Promise<{ id: string; title: string; startDate: Date; endDate: Date }> {
  // Validar workspace
  if (!params.workspaceId) {
    throw new Error("Workspace ID é obrigatório")
  }

  // Validar permissões
  const { allowed } = await validateAISchedulingPermission(
    params.workspaceId,
    "reschedule"
  )

  if (!allowed) {
    throw new Error("IA não tem permissão para remarcar compromissos")
  }

  // Validar intervalo de tempo
  if (params.newStart >= params.newEnd) {
    throw new Error("Data de início deve ser anterior à data de fim")
  }

  // Buscar o agendamento
  const appointment = await prisma.appointment.findFirst({
    where: {
      id: params.appointmentId,
      workspaceId: params.workspaceId,
      status: {
        not: "CANCELLED",
      },
    },
  })

  if (!appointment) {
    throw new Error("Agendamento não encontrado ou já cancelado")
  }

  // Atualizar o agendamento
  const updated = await prisma.appointment.update({
    where: {
      id: params.appointmentId,
    },
    data: {
      startDate: params.newStart,
      endDate: params.newEnd,
      status: appointment.status === "SCHEDULED" ? "RESCHEDULED" : appointment.status,
      description: params.reason
        ? `${appointment.description || ""}\n\nRemarcado: ${params.reason}`.trim()
        : appointment.description,
    },
  })

  revalidatePath("/app/calendar")
  revalidatePath("/app/inbox")

  return {
    id: updated.id,
    title: updated.title,
    startDate: updated.startDate,
    endDate: updated.endDate,
  }
}

/**
 * Cancela um agendamento pela IA
 */
export async function aiCancelAppointment(
  params: AICancelAppointmentParams
): Promise<{ id: string; title: string; status: string }> {
  // Validar workspace
  if (!params.workspaceId) {
    throw new Error("Workspace ID é obrigatório")
  }

  // Validar permissões
  const { allowed } = await validateAISchedulingPermission(
    params.workspaceId,
    "cancel"
  )

  if (!allowed) {
    throw new Error("IA não tem permissão para cancelar compromissos")
  }

  // Buscar o agendamento
  const appointment = await prisma.appointment.findFirst({
    where: {
      id: params.appointmentId,
      workspaceId: params.workspaceId,
      status: {
        not: "CANCELLED",
      },
    },
  })

  if (!appointment) {
    throw new Error("Agendamento não encontrado ou já cancelado")
  }

  // Cancelar o agendamento
  const updated = await prisma.appointment.update({
    where: {
      id: params.appointmentId,
    },
    data: {
      status: "CANCELLED",
      description: params.reason
        ? `${appointment.description || ""}\n\nCancelado: ${params.reason}`.trim()
        : appointment.description,
    },
  })

  revalidatePath("/app/calendar")
  revalidatePath("/app/inbox")

  return {
    id: updated.id,
    title: updated.title,
    status: updated.status,
  }
}

