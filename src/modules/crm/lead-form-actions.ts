"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getSession } from "@/lib/get-session"
import { revalidatePath } from "next/cache"

export interface CreateLeadFormInput {
  name: string
  slug: string
  description?: string
  pipelineId?: string
  stageId?: string
  assignUserId?: string
  tags?: string[]
  redirectUrl?: string
  active?: boolean
}

export interface UpdateLeadFormInput {
  name?: string
  slug?: string
  description?: string
  pipelineId?: string
  stageId?: string
  assignUserId?: string
  tags?: string[]
  redirectUrl?: string
  active?: boolean
}

/**
 * Cria um lead e deal a partir de um formulário
 */
export async function createLeadFromForm(data: {
  formId: string
  fullName: string
  email?: string
  phone?: string
  message?: string
  utms?: {
    utm_source?: string
    utm_medium?: string
    utm_campaign?: string
    utm_term?: string
    utm_content?: string
  }
}): Promise<{ leadId: string; dealId: string }> {
  console.log("[createLeadFromForm] Iniciando criação de lead/deal do formulário", {
    formId: data.formId,
    fullName: data.fullName,
    hasEmail: !!data.email,
    hasPhone: !!data.phone,
  })

  // Buscar formulário
  const form = await prisma.crmLeadForm.findUnique({
    where: { id: data.formId },
    include: {
      workspace: true,
    },
  })

  if (!form || !form.active) {
    throw new Error("Formulário não encontrado ou desativado")
  }

  const workspaceId = form.workspaceId
  console.log("[createLeadFromForm] Formulário encontrado:", {
    formId: form.id,
    workspaceId,
    pipelineId: form.pipelineId,
    stageId: form.stageId,
  })

  // Preparar dados do lead
  const leadData: any = {
    workspaceId,
    name: data.fullName.trim(),
    email: data.email?.trim() || null,
    phone: data.phone?.trim() || null,
    origin: `form:${form.slug}`,
    notes: data.message?.trim() || null,
  }

  // Adicionar UTM no notes se houver
  if (data.utms) {
    const utmParts: string[] = []
    if (data.utms.utm_source) utmParts.push(`Fonte: ${data.utms.utm_source}`)
    if (data.utms.utm_medium) utmParts.push(`Mídia: ${data.utms.utm_medium}`)
    if (data.utms.utm_campaign)
      utmParts.push(`Campanha: ${data.utms.utm_campaign}`)
    if (data.utms.utm_term) utmParts.push(`Termo: ${data.utms.utm_term}`)
    if (data.utms.utm_content)
      utmParts.push(`Conteúdo: ${data.utms.utm_content}`)

    if (utmParts.length > 0) {
      const utmText = `\n\nUTM: ${utmParts.join(" | ")}`
      leadData.notes = (leadData.notes || "") + utmText
    }
  }

  // Criar ou encontrar Contact
  let contact = null
  if (data.email || data.phone) {
    // Tentar encontrar contato existente
    contact = await prisma.contact.findFirst({
      where: {
        workspaceId,
        OR: [
          ...(data.email ? [{ email: data.email }] : []),
          ...(data.phone ? [{ phone: data.phone }] : []),
        ],
      },
    })

    // Criar contato se não existir
    if (!contact) {
      contact = await prisma.contact.create({
        data: {
          workspaceId,
          name: data.fullName.trim(),
          email: data.email?.trim() || null,
          phone: data.phone?.trim() || null,
          source: `form:${form.slug}`,
        },
      })
      console.log("[createLeadFromForm] Contact criado:", contact.id)
    } else {
      console.log("[createLeadFromForm] Contact reutilizado:", contact.id)
    }
  }

  // Criar lead
  const lead = await prisma.crmLead.create({
    data: leadData,
  })
  console.log("[createLeadFromForm] CrmLead criado:", lead.id)

  // Criar tags se houver
  if (form.tags && form.tags.length > 0) {
    // Adicionar tag "form" ou "landing-page"
    const allTags = [...form.tags, "form"]

    for (const tagName of allTags) {
      if (!tagName || !tagName.trim()) continue

      // Buscar ou criar tag
      let tag = await prisma.crmTag.findFirst({
        where: {
          workspaceId,
          name: tagName.trim(),
        },
      })

      if (!tag) {
        tag = await prisma.crmTag.create({
          data: {
            workspaceId,
            name: tagName.trim(),
          },
        })
      }

      // Vincular tag ao lead
      await prisma.crmLeadTag.upsert({
        where: {
          leadId_tagId: {
            leadId: lead.id,
            tagId: tag.id,
          },
        },
        create: {
          leadId: lead.id,
          tagId: tag.id,
        },
        update: {},
      })
    }
  }

  // Preparar dados do deal
  const dealTitle = `${data.fullName} - origem: formulário ${form.name}`

  // Buscar pipeline e stage (nomes, não IDs)
  let pipelineName: string | null = null
  let stageName: string | null = null

  let pipelineId = form.pipelineId
  let stageId = form.stageId

  // Se não tiver pipeline configurado, buscar default
  if (!pipelineId) {
    const defaultPipeline = await prisma.pipeline.findFirst({
      where: {
        workspaceId,
        isDefault: true,
        isActive: true,
      },
    })
    if (defaultPipeline) {
      pipelineId = defaultPipeline.id
      pipelineName = defaultPipeline.name
    }
  } else {
    const pipeline = await prisma.pipeline.findUnique({
      where: { id: pipelineId },
      select: { name: true },
    })
    pipelineName = pipeline?.name || null
  }

  // Se não tiver stage configurado, buscar primeiro do pipeline
  if (pipelineId && !stageId) {
    const firstStage = await prisma.stage.findFirst({
      where: {
        pipelineId,
      },
      orderBy: {
        order: "asc",
      },
    })
    if (firstStage) {
      stageId = firstStage.id
      stageName = firstStage.name
    }
  } else if (stageId) {
    const stage = await prisma.stage.findUnique({
      where: { id: stageId },
      select: { name: true },
    })
    stageName = stage?.name || null
  }

  // Criar CrmDeal (usando CrmDeal - pipeline e stage são strings com nomes)
  const crmDeal = await prisma.crmDeal.create({
    data: {
      workspaceId,
      leadId: lead.id,
      title: dealTitle,
      pipeline: pipelineName,
      stage: stageName,
      source: `form:${form.slug}`,
    },
  })
  console.log("[createLeadFromForm] CrmDeal criado:", crmDeal.id)

  // Criar Lead (para o kanban/pipeline - modelo diferente de CrmLead)
  let kanbanLead = null
  if (pipelineId && stageId) {
    try {
      kanbanLead = await prisma.lead.create({
        data: {
          workspaceId,
          name: data.fullName.trim(),
          email: data.email?.trim() || null,
          phone: data.phone?.trim() || null,
          metadata: data.utms || {},
        },
      })
      console.log("[createLeadFromForm] Lead (kanban) criado:", kanbanLead.id)
    } catch (error) {
      console.error("[createLeadFromForm] Erro ao criar Lead para kanban:", error)
    }
  }

  // Criar Deal (para aparecer no kanban/pipeline)
  // O Deal precisa de pipelineId e stageId (não nomes) - obrigatórios
  let kanbanDeal = null
  if (pipelineId && stageId && kanbanLead) {
    try {
      kanbanDeal = await prisma.deal.create({
        data: {
          workspaceId,
          pipelineId,
          stageId,
          title: dealTitle,
          contactId: contact?.id || null,
          leadId: kanbanLead.id, // Vincular ao Lead criado
          source: `form:${form.slug}`,
          description: data.message?.trim() || null,
          ownerUserId: form.assignUserId || null,
        },
      })
      console.log("[createLeadFromForm] Deal (kanban) criado:", kanbanDeal.id)
    } catch (error) {
      console.error("[createLeadFromForm] Erro ao criar Deal para kanban:", error)
      // Não falhar se não conseguir criar o Deal, o CrmDeal já foi criado
    }
  } else {
    if (!pipelineId || !stageId) {
      console.log("[createLeadFromForm] Pipeline/Stage não configurado, pulando criação de Deal (kanban)")
      console.log("[createLeadFromForm] pipelineId:", pipelineId, "stageId:", stageId)
    } else if (!kanbanLead) {
      console.log("[createLeadFromForm] Lead (kanban) não foi criado, pulando criação de Deal")
    }
  }

  return {
    leadId: lead.id,
    dealId: crmDeal.id,
  }
}

/**
 * Lista todos os formulários do workspace atual
 */
export async function listLeadForms() {
  const workspaceId = await getCurrentWorkspaceId()

  const forms = await prisma.crmLeadForm.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })

  return forms
}

/**
 * Busca um formulário por slug (público)
 */
export async function getLeadFormBySlug(slug: string) {
  const form = await prisma.crmLeadForm.findFirst({
    where: {
      slug,
      active: true,
    },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })

  return form
}

/**
 * Cria um novo formulário
 */
export async function createLeadForm(input: CreateLeadFormInput): Promise<string> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()

  // Validar slug único no workspace
  const existing = await prisma.crmLeadForm.findFirst({
    where: {
      workspaceId,
      slug: input.slug,
    },
  })

  if (existing) {
    throw new Error("Já existe um formulário com este slug")
  }

  const form = await prisma.crmLeadForm.create({
    data: {
      workspaceId,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      description: input.description?.trim() || null,
      pipelineId: input.pipelineId || null,
      stageId: input.stageId || null,
      assignUserId: input.assignUserId || null,
      tags: input.tags || [],
      redirectUrl: input.redirectUrl?.trim() || null,
      active: input.active ?? true,
    },
  })

  revalidatePath("/app/settings/integrations/lead-forms")
  return form.id
}

/**
 * Atualiza um formulário
 */
export async function updateLeadForm(
  formId: string,
  input: UpdateLeadFormInput
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()

  // Validar se o formulário pertence ao workspace
  const existing = await prisma.crmLeadForm.findFirst({
    where: {
      id: formId,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Formulário não encontrado")
  }

  // Se mudou o slug, validar que não existe outro com o mesmo slug
  if (input.slug && input.slug !== existing.slug) {
    const slugExists = await prisma.crmLeadForm.findFirst({
      where: {
        workspaceId,
        slug: input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
        id: { not: formId },
      },
    })

    if (slugExists) {
      throw new Error("Já existe um formulário com este slug")
    }
  }

  const updateData: any = {}
  if (input.name !== undefined) updateData.name = input.name.trim()
  if (input.slug !== undefined)
    updateData.slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-")
  if (input.description !== undefined)
    updateData.description = input.description?.trim() || null
  if (input.pipelineId !== undefined) updateData.pipelineId = input.pipelineId || null
  if (input.stageId !== undefined) updateData.stageId = input.stageId || null
  if (input.assignUserId !== undefined)
    updateData.assignUserId = input.assignUserId || null
  if (input.tags !== undefined) updateData.tags = input.tags
  if (input.redirectUrl !== undefined)
    updateData.redirectUrl = input.redirectUrl?.trim() || null
  if (input.active !== undefined) updateData.active = input.active

  await prisma.crmLeadForm.update({
    where: { id: formId },
    data: updateData,
  })

  revalidatePath("/app/settings/integrations/lead-forms")
}

/**
 * Deleta um formulário
 */
export async function deleteLeadForm(formId: string): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()

  const existing = await prisma.crmLeadForm.findFirst({
    where: {
      id: formId,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Formulário não encontrado")
  }

  await prisma.crmLeadForm.delete({
    where: { id: formId },
  })

  revalidatePath("/app/settings/integrations/lead-forms")
}

/**
 * Busca pipelines do workspace
 */
export async function getWorkspacePipelines() {
  const workspaceId = await getCurrentWorkspaceId()

  const pipelines = await prisma.pipeline.findMany({
    where: {
      workspaceId,
      isActive: true,
    },
    include: {
      stages: {
        orderBy: {
          order: "asc",
        },
      },
    },
    orderBy: [
      { isDefault: "desc" },
      { name: "asc" },
    ],
  })

  return pipelines
}

/**
 * Busca usuários do workspace
 */
export async function getWorkspaceUsers() {
  const workspaceId = await getCurrentWorkspaceId()

  const workspaceUsers = await prisma.workspaceUser.findMany({
    where: {
      workspaceId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  })

  return workspaceUsers.map((wu) => ({
    id: wu.user.id,
    name: wu.user.name,
    email: wu.user.email,
    role: wu.role,
  }))
}

