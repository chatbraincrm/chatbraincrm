"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { revalidatePath } from "next/cache"

export interface PipelineWithStages {
  id: string
  name: string
  isDefault: boolean
  isActive: boolean
  stages: StageWithDeals[]
}

export interface StageWithDeals {
  id: string
  name: string
  order: number
  deals: DealListItem[]
}

export interface DealListItem {
  id: string
  title: string
  valueCents: number | null
  currency: string | null
  status: string
  contactName: string | null
  contactId: string | null
  conversationId: string | null
  ownerUserName: string | null
}

export interface CreateDealInput {
  pipelineId?: string
  stageId?: string
  title: string
  valueCents?: number
  currency?: string
  contactId?: string
  conversationId?: string
  ownerUserId?: string
}

export interface UpdateDealInput {
  title?: string
  valueCents?: number
  currency?: string
  contactId?: string
  ownerUserId?: string
  description?: string
}

/**
 * Busca o pipeline padrão com stages e deals
 */
export async function getDefaultPipelineWithStages(): Promise<PipelineWithStages | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const pipeline = await prisma.pipeline.findFirst({
    where: {
      workspaceId,
      isDefault: true,
      isActive: true,
    },
    include: {
      stages: {
        orderBy: {
          order: "asc",
        },
        include: {
          deals: {
            where: {
              workspaceId,
            },
            include: {
              contact: true,
              ownerUser: true,
            },
            orderBy: {
              createdAt: "desc",
            },
          },
        },
      },
    },
  })

  if (!pipeline) {
    return null
  }

  return {
    id: pipeline.id,
    name: pipeline.name,
    isDefault: pipeline.isDefault,
    isActive: pipeline.isActive,
    stages: pipeline.stages.map((stage) => ({
      id: stage.id,
      name: stage.name,
      order: stage.order,
      deals: stage.deals.map((deal) => ({
        id: deal.id,
        title: deal.title,
        valueCents: deal.valueCents,
        currency: deal.currency,
        status: deal.status,
        contactName: deal.contact?.name || null,
        contactId: deal.contactId,
        conversationId: deal.conversationId,
        ownerUserName: deal.ownerUser?.name || null,
      })),
    })),
  }
}

/**
 * Cria um novo Deal
 */
export async function createDeal(input: CreateDealInput): Promise<string> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Buscar pipeline (default se não especificado)
  let pipelineId = input.pipelineId
  if (!pipelineId) {
    const defaultPipeline = await prisma.pipeline.findFirst({
      where: {
        workspaceId,
        isDefault: true,
        isActive: true,
      },
    })
    if (!defaultPipeline) {
      throw new Error("Pipeline padrão não encontrado")
    }
    pipelineId = defaultPipeline.id
  }

  // Buscar stage inicial (primeira coluna se não especificado)
  let stageId = input.stageId
  if (!stageId) {
    const firstStage = await prisma.stage.findFirst({
      where: {
        pipelineId,
      },
      orderBy: {
        order: "asc",
      },
    })
    if (!firstStage) {
      throw new Error("Nenhum stage encontrado no pipeline")
    }
    stageId = firstStage.id
  }

  // Validar se pipeline e stage pertencem ao workspace
  const pipeline = await prisma.pipeline.findFirst({
    where: {
      id: pipelineId,
      workspaceId,
    },
  })

  if (!pipeline) {
    throw new Error("Pipeline não encontrado")
  }

  const stage = await prisma.stage.findFirst({
    where: {
      id: stageId,
      pipelineId,
    },
  })

  if (!stage) {
    throw new Error("Stage não encontrado")
  }

  const deal = await prisma.deal.create({
    data: {
      workspaceId,
      pipelineId,
      stageId,
      title: input.title.trim(),
      valueCents: input.valueCents,
      currency: input.currency || "BRL",
      contactId: input.contactId,
      conversationId: input.conversationId,
      ownerUserId: input.ownerUserId || session.user.id,
      status: "OPEN",
    },
  })

  revalidatePath("/app/crm")
  return deal.id
}

/**
 * Atualiza um Deal
 */
export async function updateDeal(
  dealId: string,
  input: UpdateDealInput
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar se o deal pertence ao workspace
  const existing = await prisma.deal.findFirst({
    where: {
      id: dealId,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Deal não encontrado")
  }

  const updateData: any = {}
  if (input.title !== undefined) {
    updateData.title = input.title.trim()
  }
  if (input.valueCents !== undefined) {
    updateData.valueCents = input.valueCents
  }
  if (input.currency !== undefined) {
    updateData.currency = input.currency
  }
  if (input.contactId !== undefined) {
    updateData.contactId = input.contactId
  }
  if (input.ownerUserId !== undefined) {
    updateData.ownerUserId = input.ownerUserId
  }
  if (input.description !== undefined) {
    updateData.description = input.description
  }

  await prisma.deal.update({
    where: {
      id: dealId,
    },
    data: updateData,
  })

  revalidatePath("/app/crm")
}

/**
 * Move um Deal para outro stage
 */
export async function moveDeal(
  dealId: string,
  targetStageId: string
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar se o deal pertence ao workspace
  const deal = await prisma.deal.findFirst({
    where: {
      id: dealId,
      workspaceId,
    },
    include: {
      stage: true,
    },
  })

  if (!deal) {
    throw new Error("Deal não encontrado")
  }

  // Validar se o stage destino pertence ao mesmo pipeline
  const targetStage = await prisma.stage.findFirst({
    where: {
      id: targetStageId,
      pipelineId: deal.pipelineId,
    },
  })

  if (!targetStage) {
    throw new Error("Stage destino não encontrado")
  }

  // Se mover para "Fechado", manter status atual ou ajustar conforme necessário
  // Por enquanto, apenas atualizamos o stageId
  await prisma.deal.update({
    where: {
      id: dealId,
    },
    data: {
      stageId: targetStageId,
    },
  })

  revalidatePath("/app/crm")
}

/**
 * Marca um Deal como WON
 */
export async function markDealAsWon(dealId: string): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const deal = await prisma.deal.findFirst({
    where: {
      id: dealId,
      workspaceId,
    },
  })

  if (!deal) {
    throw new Error("Deal não encontrado")
  }

  await prisma.deal.update({
    where: {
      id: dealId,
    },
    data: {
      status: "WON",
    },
  })

  revalidatePath("/app/crm")
}

/**
 * Marca um Deal como LOST
 */
export async function markDealAsLost(dealId: string): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const deal = await prisma.deal.findFirst({
    where: {
      id: dealId,
      workspaceId,
    },
  })

  if (!deal) {
    throw new Error("Deal não encontrado")
  }

  await prisma.deal.update({
    where: {
      id: dealId,
    },
    data: {
      status: "LOST",
    },
  })

  revalidatePath("/app/crm")
}

/**
 * Busca um Deal por ID
 */
export async function getDeal(dealId: string) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const deal = await prisma.deal.findFirst({
    where: {
      id: dealId,
      workspaceId,
    },
    include: {
      contact: true,
      ownerUser: true,
      stage: true,
      pipeline: true,
    },
  })

  if (!deal) {
    return null
  }

  return {
    id: deal.id,
    title: deal.title,
    valueCents: deal.valueCents,
    currency: deal.currency,
    status: deal.status,
    contactId: deal.contactId,
    contactName: deal.contact?.name || null,
    conversationId: deal.conversationId,
    ownerUserId: deal.ownerUserId,
    ownerUserName: deal.ownerUser?.name || null,
    stageId: deal.stageId,
    stageName: deal.stage.name,
    pipelineId: deal.pipelineId,
    description: deal.description,
  }
}

