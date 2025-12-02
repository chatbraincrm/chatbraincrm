"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { revalidatePath } from "next/cache"

export interface WhatsappCrmSettings {
  id: string
  workspaceId: string
  autoCreateDeal: boolean
  pipelineId: string | null
  stageId: string | null
  assignUserId: string | null
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface UpdateWhatsappCrmSettingsInput {
  autoCreateDeal?: boolean
  pipelineId?: string | null
  stageId?: string | null
  assignUserId?: string | null
  tags?: string[]
}

/**
 * Busca as configurações de WhatsApp → CRM do workspace atual
 */
export async function getWhatsappCrmSettings(): Promise<WhatsappCrmSettings | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const settings = await prisma.whatsappCrmSettings.findUnique({
    where: { workspaceId },
  })

  return settings
}

/**
 * Atualiza as configurações de WhatsApp → CRM do workspace atual
 */
export async function updateWhatsappCrmSettings(
  input: UpdateWhatsappCrmSettingsInput
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar pipeline e stage se fornecidos
  if (input.pipelineId) {
    const pipeline = await prisma.pipeline.findFirst({
      where: {
        id: input.pipelineId,
        workspaceId,
      },
    })

    if (!pipeline) {
      throw new Error("Pipeline não encontrado")
    }
  }

  if (input.stageId) {
    const stage = await prisma.stage.findFirst({
      where: {
        id: input.stageId,
      },
    })

    if (!stage) {
      throw new Error("Stage não encontrado")
    }

    // Validar se o stage pertence ao pipeline informado
    if (input.pipelineId && stage.pipelineId !== input.pipelineId) {
      throw new Error("Stage não pertence ao pipeline informado")
    }
  }

  // Validar usuário se fornecido
  if (input.assignUserId) {
    const user = await prisma.workspaceUser.findFirst({
      where: {
        userId: input.assignUserId,
        workspaceId,
      },
    })

    if (!user) {
      throw new Error("Usuário não encontrado no workspace")
    }
  }

  // Upsert das configurações
  await prisma.whatsappCrmSettings.upsert({
    where: { workspaceId },
    create: {
      workspaceId,
      autoCreateDeal: input.autoCreateDeal ?? false,
      pipelineId: input.pipelineId ?? null,
      stageId: input.stageId ?? null,
      assignUserId: input.assignUserId ?? null,
      tags: input.tags ?? [],
    },
    update: {
      autoCreateDeal: input.autoCreateDeal ?? undefined,
      pipelineId: input.pipelineId !== undefined ? input.pipelineId : undefined,
      stageId: input.stageId !== undefined ? input.stageId : undefined,
      assignUserId: input.assignUserId !== undefined ? input.assignUserId : undefined,
      tags: input.tags !== undefined ? input.tags : undefined,
    },
  })

  revalidatePath("/app/settings/integrations")
}

