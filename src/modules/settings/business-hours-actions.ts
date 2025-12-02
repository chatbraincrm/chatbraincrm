"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { requireWorkspaceRole } from "@/lib/workspace-permissions"
import { revalidatePath } from "next/cache"

export interface BusinessHoursInput {
  timezone: string
  mondayOpen?: string | null
  mondayClose?: string | null
  tuesdayOpen?: string | null
  tuesdayClose?: string | null
  wednesdayOpen?: string | null
  wednesdayClose?: string | null
  thursdayOpen?: string | null
  thursdayClose?: string | null
  fridayOpen?: string | null
  fridayClose?: string | null
  saturdayOpen?: string | null
  saturdayClose?: string | null
  sundayOpen?: string | null
  sundayClose?: string | null
  enabled: boolean
  allowAiOutsideHours: boolean
}

export async function getBusinessHours() {
  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  return await prisma.businessHours.findUnique({
    where: { workspaceId },
  })
}

export async function updateBusinessHours(input: BusinessHoursInput) {
  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const existing = await prisma.businessHours.findUnique({
    where: { workspaceId },
  })

  if (existing) {
    await prisma.businessHours.update({
      where: { workspaceId },
      data: input,
    })
  } else {
    await prisma.businessHours.create({
      data: {
        workspaceId,
        ...input,
      },
    })
  }

  revalidatePath("/app/settings/business-hours")
}

export async function listHolidays() {
  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  return await prisma.holiday.findMany({
    where: { workspaceId },
    orderBy: { date: "asc" },
  })
}

export async function createHoliday(data: { name: string; date: Date; isFullDay: boolean }) {
  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  await prisma.holiday.create({
    data: {
      workspaceId,
      ...data,
    },
  })

  revalidatePath("/app/settings/business-hours")
}

export async function updateHoliday(id: string, data: { name: string; date: Date; isFullDay: boolean }) {
  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Verificar se o feriado pertence ao workspace
  const holiday = await prisma.holiday.findFirst({
    where: { id, workspaceId },
  })

  if (!holiday) {
    throw new Error("Feriado não encontrado")
  }

  await prisma.holiday.update({
    where: { id },
    data,
  })

  revalidatePath("/app/settings/business-hours")
}

export async function deleteHoliday(id: string) {
  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Verificar se o feriado pertence ao workspace
  const holiday = await prisma.holiday.findFirst({
    where: { id, workspaceId },
  })

  if (!holiday) {
    throw new Error("Feriado não encontrado")
  }

  await prisma.holiday.delete({
    where: { id },
  })

  revalidatePath("/app/settings/business-hours")
}

