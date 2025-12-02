"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { revalidatePath } from "next/cache"

export interface CalendarListItem {
  id: string
  name: string
  type: string
  color: string | null
  isActive: boolean
}

export interface AppointmentListItem {
  id: string
  title: string
  description: string | null
  startDate: Date
  endDate: Date
  status: string
  source: string
  contactName: string | null
  contactId: string | null
  calendarId: string
  calendarName: string
  calendarColor: string | null
}

export interface CreateAppointmentInput {
  calendarId: string
  contactId?: string
  title: string
  description?: string
  startDate: Date
  endDate: Date
  source?: "AGENT_AI" | "AGENT_HUMAN" | "MANUAL"
}

export interface UpdateAppointmentInput {
  calendarId?: string
  contactId?: string
  title?: string
  description?: string
  startDate?: Date
  endDate?: Date
}

export async function listCalendars(): Promise<CalendarListItem[]> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const calendars = await prisma.calendar.findMany({
    where: {
      workspaceId,
      isActive: true,
    },
    orderBy: {
      name: "asc",
    },
  })

  return calendars.map((cal) => ({
    id: cal.id,
    name: cal.name,
    type: cal.type,
    color: cal.color,
    isActive: cal.isActive,
  }))
}

export async function listAppointments(
  calendarIds: string[],
  startDate: Date,
  endDate: Date
): Promise<AppointmentListItem[]> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const appointments = await prisma.appointment.findMany({
    where: {
      workspaceId,
      calendarId: {
        in: calendarIds,
      },
      startDate: {
        gte: startDate,
      },
      endDate: {
        lte: endDate,
      },
      status: {
        not: "CANCELLED",
      },
    },
    include: {
      contact: true,
      calendar: true,
    },
    orderBy: {
      startDate: "asc",
    },
  })

  return appointments.map((apt) => ({
    id: apt.id,
    title: apt.title,
    description: apt.description,
    startDate: apt.startDate,
    endDate: apt.endDate,
    status: apt.status,
    source: apt.source,
    contactName: apt.contact?.name || null,
    contactId: apt.contactId,
    calendarId: apt.calendarId,
    calendarName: apt.calendar.name,
    calendarColor: apt.calendar.color,
  }))
}

export async function createAppointment(
  input: CreateAppointmentInput
): Promise<string> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar se o calendário pertence ao workspace
  const calendar = await prisma.calendar.findFirst({
    where: {
      id: input.calendarId,
      workspaceId,
    },
  })

  if (!calendar) {
    throw new Error("Calendário não encontrado")
  }

  const appointment = await prisma.appointment.create({
    data: {
      workspaceId,
      calendarId: input.calendarId,
      contactId: input.contactId,
      title: input.title,
      description: input.description,
      startDate: input.startDate,
      endDate: input.endDate,
      status: "SCHEDULED",
      source: input.source || "AGENT_HUMAN",
      createdByUserId: session.user.id,
    },
  })

  revalidatePath("/app/calendar")
  return appointment.id
}

export async function updateAppointment(
  appointmentId: string,
  input: UpdateAppointmentInput
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar se o appointment pertence ao workspace
  const existing = await prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Compromisso não encontrado")
  }

  // Se mudou data/hora e estava SCHEDULED, marcar como RESCHEDULED
  const statusUpdate =
    (input.startDate || input.endDate) && existing.status === "SCHEDULED"
      ? { status: "RESCHEDULED" as const }
      : {}

  await prisma.appointment.update({
    where: {
      id: appointmentId,
    },
    data: {
      ...input,
      ...statusUpdate,
    },
  })

  revalidatePath("/app/calendar")
}

export async function cancelAppointment(
  appointmentId: string,
  reason?: string
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar se o appointment pertence ao workspace
  const existing = await prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Compromisso não encontrado")
  }

  await prisma.appointment.update({
    where: {
      id: appointmentId,
    },
    data: {
      status: "CANCELLED",
      description: reason
        ? `${existing.description || ""}\n\nCancelado: ${reason}`.trim()
        : existing.description,
    },
  })

  revalidatePath("/app/calendar")
}

export async function getAppointment(
  appointmentId: string
): Promise<AppointmentListItem | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const appointment = await prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      workspaceId,
    },
    include: {
      contact: true,
      calendar: true,
    },
  })

  if (!appointment) {
    return null
  }

  return {
    id: appointment.id,
    title: appointment.title,
    description: appointment.description,
    startDate: appointment.startDate,
    endDate: appointment.endDate,
    status: appointment.status,
    source: appointment.source,
    contactName: appointment.contact?.name || null,
    contactId: appointment.contactId,
    calendarId: appointment.calendarId,
    calendarName: appointment.calendar.name,
    calendarColor: appointment.calendar.color,
  }
}

