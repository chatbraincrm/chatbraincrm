import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { PrismaClient } from "@prisma/client"
import { verifyDealsIntakeSecurity } from "@/lib/crm/dealsIntakeSecurity"

const CRM_DEALS_INTAKE_ENDPOINT = "crm_deals_intake"

type LogWebhookParams = {
  workspaceId: string
  statusCode: number
  success: boolean
  method: string
  durationMs?: number
  errorMessage?: string | null
}

async function logCrmDealsIntakeWebhook(params: LogWebhookParams) {
  try {
    await prisma.crmWebhookLog.create({
      data: {
        workspaceId: params.workspaceId,
        endpoint: CRM_DEALS_INTAKE_ENDPOINT,
        method: params.method,
        statusCode: params.statusCode,
        success: params.success,
        durationMs: params.durationMs ?? null,
        errorMessage: params.errorMessage ?? null,
      },
    })
  } catch (error) {
    // Não deixar o log quebrar a request
    console.error("Failed to log CRM deals intake webhook", error)
  }
}

// Tipo para o cliente Prisma (normal ou transação)
type PrismaTransaction = Pick<
  PrismaClient,
  | "crmLead"
  | "crmDeal"
  | "crmTag"
  | "crmLeadTag"
  | "crmList"
  | "crmLeadList"
  | "crmProduct"
  | "crmDealProduct"
  | "crmLossReason"
  | "workspace"
>

// ============================================
// TIPOS
// ============================================

export type CrmIntakeLeadPayload = {
  externalId?: string
  name?: string
  email?: string | null
  phone?: string | null
  ddi?: string | null
  companyName?: string | null
  cpfCnpj?: string | null
  origin?: string | null
  site?: string | null
  address?: {
    cep?: string | null
    address?: string | null
    neighborhood?: string | null
    city?: string | null
    state?: string | null
    country?: string | null
  }
  tags?: string[]
  lists?: string[]
  notes?: string | null
}

export type CrmIntakeProductPayload = {
  externalId?: string
  name?: string
  unitPrice?: number | null
  quantity?: number // default 1 se não vier
}

export type CrmIntakeDealPayload = {
  externalId?: string
  title: string
  value?: number | null
  currency?: string | null
  status?: "OPEN" | "WON" | "LOST"
  pipeline?: string | null
  stage?: string | null
  productName?: string | null
  lossReasonName?: string | null
  lossNote?: string | null
  closedAt?: string | null
}

export type CrmDealsIntakeRequest = {
  workspaceId: string
  lead: CrmIntakeLeadPayload
  deal: CrmIntakeDealPayload
  products?: CrmIntakeProductPayload[]
  meta?: {
    sourceSystem?: string | null
    utm?: Record<string, string | null>
    receivedAt?: string | null
  }
}

type CrmDealIntakeResponse = {
  success: true
  leadId: string
  dealId: string
  leadExternalId: string | null
  dealExternalId: string | null
  productsCount: number
}

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

/**
 * Faz upsert de Tags e cria relações com o Lead
 */
async function syncTags(
  client: PrismaTransaction,
  workspaceId: string,
  leadId: string,
  tagNames: string[]
): Promise<number> {
  if (!tagNames || tagNames.length === 0) {
    return 0
  }

  let linkedCount = 0

  for (const tagName of tagNames) {
    if (!tagName || !tagName.trim()) continue

    // Buscar tag existente por workspaceId + name
    let tag = await client.crmTag.findFirst({
      where: {
        workspaceId,
        name: tagName.trim(),
      },
    })

    // Criar se não existir
    if (!tag) {
      tag = await client.crmTag.create({
        data: {
          workspaceId,
          name: tagName.trim(),
        },
      })
    }

    // Criar relação se não existir
    const existingRelation = await client.crmLeadTag.findUnique({
      where: {
        leadId_tagId: {
          leadId,
          tagId: tag.id,
        },
      },
    })

    if (!existingRelation) {
      await client.crmLeadTag.create({
        data: {
          leadId,
          tagId: tag.id,
        },
      })
    }

    linkedCount++
  }

  return linkedCount
}

/**
 * Faz upsert de Listas e cria relações com o Lead
 */
async function syncLists(
  client: PrismaTransaction,
  workspaceId: string,
  leadId: string,
  listNames: string[]
): Promise<number> {
  if (!listNames || listNames.length === 0) {
    return 0
  }

  let linkedCount = 0

  for (const listName of listNames) {
    if (!listName || !listName.trim()) continue

    // Buscar lista existente por workspaceId + name
    let list = await client.crmList.findFirst({
      where: {
        workspaceId,
        name: listName.trim(),
      },
    })

    // Criar se não existir
    if (!list) {
      list = await client.crmList.create({
        data: {
          workspaceId,
          name: listName.trim(),
        },
      })
    }

    // Criar relação se não existir
    const existingRelation = await client.crmLeadList.findUnique({
      where: {
        leadId_listId: {
          leadId,
          listId: list.id,
        },
      },
    })

    if (!existingRelation) {
      await client.crmLeadList.create({
        data: {
          leadId,
          listId: list.id,
        },
      })
    }

    linkedCount++
  }

  return linkedCount
}

/**
 * Faz upsert de Produto por nome e retorna o ID
 */
async function findOrCreateProduct(
  client: PrismaTransaction,
  workspaceId: string,
  productName: string | null | undefined
): Promise<string | null> {
  if (!productName || !productName.trim()) {
    return null
  }

  // Buscar produto existente por workspaceId + name
  let product = await client.crmProduct.findFirst({
    where: {
      workspaceId,
      name: productName.trim(),
    },
  })

  // Criar se não existir
  if (!product) {
    product = await client.crmProduct.create({
      data: {
        workspaceId,
        name: productName.trim(),
        isActive: true,
      },
    })
  }

  return product.id
}

/**
 * Busca LossReason por nome (não cria automaticamente)
 */
async function findLossReason(
  client: PrismaTransaction,
  workspaceId: string,
  lossReasonName: string | null | undefined
): Promise<string | null> {
  if (!lossReasonName || !lossReasonName.trim()) {
    return null
  }

  const lossReason = await client.crmLossReason.findFirst({
    where: {
      workspaceId,
      name: lossReasonName.trim(),
    },
  })

  return lossReason?.id ?? null
}

/**
 * Faz upsert de Lead (com ou sem externalId)
 */
async function upsertLead(
  client: PrismaTransaction,
  workspaceId: string,
  leadPayload: CrmIntakeLeadPayload
) {
  let lead

  if (leadPayload.externalId) {
    // Buscar lead existente por externalId + workspaceId
    const existingLead = await client.crmLead.findFirst({
      where: {
        workspaceId,
        externalId: leadPayload.externalId,
      },
    })

    if (existingLead) {
      // Atualizar lead existente (idempotência)
      const updateData: any = {}
      if (leadPayload.name !== undefined) updateData.name = leadPayload.name
      if (leadPayload.companyName !== undefined)
        updateData.companyName = leadPayload.companyName
      if (leadPayload.email !== undefined) updateData.email = leadPayload.email
      if (leadPayload.phone !== undefined) updateData.phone = leadPayload.phone
      if (leadPayload.ddi !== undefined) updateData.ddi = leadPayload.ddi
      if (leadPayload.cpfCnpj !== undefined)
        updateData.cpfCnpj = leadPayload.cpfCnpj
      if (leadPayload.origin !== undefined)
        updateData.origin = leadPayload.origin
      if (leadPayload.site !== undefined) updateData.site = leadPayload.site
      if (leadPayload.address?.cep !== undefined)
        updateData.cep = leadPayload.address.cep
      if (leadPayload.address?.address !== undefined)
        updateData.address = leadPayload.address.address
      if (leadPayload.address?.neighborhood !== undefined)
        updateData.neighborhood = leadPayload.address.neighborhood
      if (leadPayload.address?.city !== undefined)
        updateData.city = leadPayload.address.city
      if (leadPayload.address?.state !== undefined)
        updateData.state = leadPayload.address.state
      if (leadPayload.address?.country !== undefined)
        updateData.country = leadPayload.address.country
      if (leadPayload.notes !== undefined) updateData.notes = leadPayload.notes

      lead = await client.crmLead.update({
        where: { id: existingLead.id },
        data: updateData,
      })
    } else {
      // Criar novo lead com externalId
      const leadName =
        leadPayload.name ||
        leadPayload.email ||
        leadPayload.phone ||
        "Lead sem nome"

      lead = await client.crmLead.create({
        data: {
          workspaceId,
          externalId: leadPayload.externalId,
          name: leadName,
          companyName: leadPayload.companyName ?? null,
          email: leadPayload.email ?? null,
          phone: leadPayload.phone ?? null,
          ddi: leadPayload.ddi ?? null,
          cpfCnpj: leadPayload.cpfCnpj ?? null,
          origin: leadPayload.origin ?? null,
          site: leadPayload.site ?? null,
          cep: leadPayload.address?.cep ?? null,
          address: leadPayload.address?.address ?? null,
          neighborhood: leadPayload.address?.neighborhood ?? null,
          city: leadPayload.address?.city ?? null,
          state: leadPayload.address?.state ?? null,
          country: leadPayload.address?.country ?? null,
          notes: leadPayload.notes ?? null,
        },
      })
    }
  } else {
    // Criar novo lead sem externalId
    const leadName =
      leadPayload.name ||
      leadPayload.email ||
      leadPayload.phone ||
      "Lead sem nome"

    lead = await client.crmLead.create({
      data: {
        workspaceId,
        name: leadName,
        companyName: leadPayload.companyName ?? null,
        email: leadPayload.email ?? null,
        phone: leadPayload.phone ?? null,
        ddi: leadPayload.ddi ?? null,
        cpfCnpj: leadPayload.cpfCnpj ?? null,
        origin: leadPayload.origin ?? null,
        site: leadPayload.site ?? null,
        cep: leadPayload.address?.cep ?? null,
        address: leadPayload.address?.address ?? null,
        neighborhood: leadPayload.address?.neighborhood ?? null,
        city: leadPayload.address?.city ?? null,
        state: leadPayload.address?.state ?? null,
        country: leadPayload.address?.country ?? null,
        notes: leadPayload.notes ?? null,
      },
    })
  }

  // Sincronizar Tags
  await syncTags(client, workspaceId, lead.id, leadPayload.tags || [])

  // Sincronizar Listas
  await syncLists(client, workspaceId, lead.id, leadPayload.lists || [])

  return lead
}

/**
 * Faz upsert de Deal (com ou sem externalId)
 */
async function upsertDeal(
  client: PrismaTransaction,
  workspaceId: string,
  lead: { id: string },
  dealPayload: CrmIntakeDealPayload
) {
  // Buscar ou criar Produto
  const productId = await findOrCreateProduct(
    client,
    workspaceId,
    dealPayload.productName
  )

  // Buscar LossReason (se status for LOST)
  let lossReasonId: string | null = null
  if (dealPayload.status === "LOST" && dealPayload.lossReasonName) {
    lossReasonId = await findLossReason(
      client,
      workspaceId,
      dealPayload.lossReasonName
    )
  }

  let deal

  if (dealPayload.externalId) {
    // Buscar deal existente por externalId + workspaceId
    const existingDeal = await client.crmDeal.findFirst({
      where: {
        workspaceId,
        externalId: dealPayload.externalId,
      },
    })

    if (existingDeal) {
      // Atualizar deal existente (idempotência)
      deal = await client.crmDeal.update({
        where: { id: existingDeal.id },
        data: {
          title: dealPayload.title,
          value: dealPayload.value ? Number(dealPayload.value) : undefined,
          currency: dealPayload.currency ?? undefined,
          status: dealPayload.status ?? undefined,
          pipeline: dealPayload.pipeline ?? undefined,
          stage: dealPayload.stage ?? undefined,
          productId: productId ?? undefined,
          lossReasonId: lossReasonId ?? undefined,
          lossNote: dealPayload.lossNote ?? undefined,
          closedAt: dealPayload.closedAt
            ? new Date(dealPayload.closedAt)
            : undefined,
          leadId: lead.id, // Sempre atualizar para garantir que o deal está ligado ao lead correto
        },
      })
    } else {
      // Criar novo deal com externalId
      deal = await client.crmDeal.create({
        data: {
          workspaceId,
          externalId: dealPayload.externalId,
          leadId: lead.id,
          title: dealPayload.title,
          value: dealPayload.value ? Number(dealPayload.value) : null,
          currency: dealPayload.currency ?? null,
          status: dealPayload.status || "OPEN",
          pipeline: dealPayload.pipeline ?? null,
          stage: dealPayload.stage ?? null,
          productId,
          lossReasonId,
          lossNote: dealPayload.lossNote ?? null,
          closedAt: dealPayload.closedAt
            ? new Date(dealPayload.closedAt)
            : null,
        },
      })
    }
  } else {
    // Criar novo deal sem externalId
    deal = await client.crmDeal.create({
      data: {
        workspaceId,
        leadId: lead.id,
        title: dealPayload.title,
        value: dealPayload.value ? Number(dealPayload.value) : null,
        currency: dealPayload.currency ?? null,
        status: dealPayload.status || "OPEN",
        pipeline: dealPayload.pipeline ?? null,
        stage: dealPayload.stage ?? null,
        productId,
        lossReasonId,
        lossNote: dealPayload.lossNote ?? null,
        closedAt: dealPayload.closedAt ? new Date(dealPayload.closedAt) : null,
      },
    })
  }

  return deal
}

/**
 * Faz upsert de Products e vincula ao Deal
 */
async function upsertProducts(
  client: PrismaTransaction,
  workspaceId: string,
  deal: { id: string },
  productsPayload: CrmIntakeProductPayload[]
): Promise<number> {
  let productsCount = 0

  for (const productPayload of productsPayload) {
    // Ignorar produtos totalmente inválidos
    if (!productPayload) continue
    if (!productPayload.externalId && !productPayload.name) {
      continue
    }

    // Upsert do catálogo de produtos (CrmProduct)
    let product

    if (productPayload.externalId) {
      product = await client.crmProduct.upsert({
        where: {
          crm_product_workspace_external_unique: {
            workspaceId,
            externalId: productPayload.externalId,
          },
        },
        create: {
          workspaceId,
          externalId: productPayload.externalId,
          name: productPayload.name ?? "Produto sem nome",
          unitPrice: productPayload.unitPrice
            ? Number(productPayload.unitPrice)
            : null,
          isActive: true,
        },
        update: {
          name: productPayload.name ?? undefined,
          unitPrice: productPayload.unitPrice
            ? Number(productPayload.unitPrice)
            : undefined,
          isActive: true,
        },
      })
    } else {
      // Sem externalId: cria sempre um novo produto de catálogo
      product = await client.crmProduct.create({
        data: {
          workspaceId,
          name: productPayload.name ?? "Produto sem nome",
          unitPrice: productPayload.unitPrice
            ? Number(productPayload.unitPrice)
            : null,
          isActive: true,
        },
      })
    }

    // Vincular produto ao negócio (CrmDealProduct)
    await client.crmDealProduct.upsert({
      where: {
        crm_deal_product_unique: {
          dealId: deal.id,
          productId: product.id,
        },
      },
      create: {
        workspaceId,
        dealId: deal.id,
        productId: product.id,
        quantity: productPayload.quantity ?? 1,
        unitPrice:
          productPayload.unitPrice !== undefined &&
          productPayload.unitPrice !== null
            ? Number(productPayload.unitPrice)
            : product.unitPrice !== null
              ? Number(product.unitPrice)
              : null,
      },
      update: {
        quantity: productPayload.quantity ?? undefined,
        unitPrice: productPayload.unitPrice
          ? Number(productPayload.unitPrice)
          : undefined,
      },
    })

    productsCount += 1
  }

  return productsCount
}

// ============================================
// ENDPOINT
// ============================================

/**
 * Endpoint público de entrada de negócios para o CRM
 * POST /api/crm/deals/intake
 * 
 * Este endpoint é idempotente baseado em externalId:
 * - Se lead.externalId + workspaceId já existir, faz upsert (atualiza)
 * - Se deal.externalId + workspaceId já existir, faz upsert (atualiza)
 * - Se product.externalId + workspaceId já existir, faz upsert (atualiza)
 * - Itens do negócio (CrmDealProduct) são únicos por [dealId, productId] usando upsert
 * - Se externalId não existir, cria novo registro
 * 
 * Veja o final do arquivo para exemplo completo de payload com produtos.
 */
export async function POST(req: Request) {
  const startedAt = new Date()
  let statusCode = 200
  let success = false
  let errorMessage: string | null = null
  let rawBody: string
  let payload: CrmDealsIntakeRequest

  try {
    // 1) Ler corpo bruto
    try {
      rawBody = await req.text()
    } catch (error) {
      console.error("CRM Deals Intake Error (raw body):", error)
      return NextResponse.json(
        { success: false, error: "Não foi possível ler o corpo da requisição" },
        { status: 400 }
      )
    }

    // 2) Parse JSON
    try {
      payload = JSON.parse(rawBody) as CrmDealsIntakeRequest
    } catch (error) {
      console.error("CRM Deals Intake Error (JSON parse):", error)
      return NextResponse.json(
        { success: false, error: "Corpo da requisição não é um JSON válido" },
        { status: 400 }
      )
    }

    // 3) Validação de segurança
    const securityResult = await verifyDealsIntakeSecurity(
      req,
      rawBody,
      payload.workspaceId,
    )

    if (!securityResult.ok) {
      // Registrar erro de autenticação no log
      try {
        await prisma.crmDealsIntakeLog.create({
          data: {
            workspaceId: payload.workspaceId ?? null,
            success: false,
            statusCode: securityResult.status,
            errorMessage: securityResult.error,
            source: "webhook",
          },
        })
      } catch (logError) {
        console.error(
          "Erro ao registrar log de segurança do deals intake:",
          logError
        )
      }

      return NextResponse.json(
        {
          success: false,
          error: securityResult.error,
          errorCode: securityResult.errorCode,
        },
        { status: securityResult.status }
      )
    }

    const workspace = securityResult.workspace

    // 4) Basic validation
    if (!payload.workspaceId) {
      statusCode = 400
      errorMessage = "workspaceId é obrigatório"

      // no workspaceId to log, so just return
      return NextResponse.json(
        { success: false, error: errorMessage },
        { status: statusCode }
      )
    }

    // Validate lead fields
    if (!payload.lead?.name && !payload.lead?.email && !payload.lead?.phone) {
      statusCode = 400
      errorMessage =
        "É necessário fornecer pelo menos um dos seguintes campos: lead.name, lead.email ou lead.phone"

      // Log validation error
      try {
        await prisma.crmDealsIntakeLog.create({
          data: {
            workspaceId: payload.workspaceId,
            success: false,
            statusCode,
            errorMessage,
            source: "webhook",
          },
    })
      } catch (logError) {
        console.error("Failed to persist crm deals intake log", logError)
      }

      return NextResponse.json(
        {
          success: false,
          error: errorMessage,
        },
        { status: statusCode }
      )
    }

    // Validate deal title
    if (!payload.deal?.title || !payload.deal.title.trim()) {
      statusCode = 400
      errorMessage = "deal.title é obrigatório e não pode ser vazio"

      // Log validation error
      try {
        await prisma.crmDealsIntakeLog.create({
          data: {
            workspaceId: payload.workspaceId,
            success: false,
            statusCode,
            errorMessage,
            source: "webhook",
          },
        })
      } catch (logError) {
        console.error("Failed to persist crm deals intake log", logError)
      }

      return NextResponse.json(
        { success: false, error: errorMessage },
        { status: statusCode }
      )
    }

    // Workspace já foi carregado e validado pelo verifyDealsIntakeSecurity
    // Usar workspace.id do securityResult

    // 5) Run the existing transaction with upsert lead, deal, products
    const txResult = await prisma.$transaction(async (tx) => {
    // Upsert do Lead
      const lead = await upsertLead(tx, workspace.id, payload.lead)

    // Upsert do Deal
      const deal = await upsertDeal(tx, workspace.id, lead, payload.deal)

    // Upsert dos Products
    let productsCount = 0
      if (Array.isArray(payload.products) && payload.products.length > 0) {
      productsCount = await upsertProducts(
          tx,
          workspace.id,
        deal,
          payload.products
      )
    }

      return {
        lead,
        deal,
      productsCount,
    }
    })

    success = true
    statusCode = 200

    // 6) Log SUCCESS
    try {
      await prisma.crmDealsIntakeLog.create({
        data: {
          workspaceId: workspace.id,
          success,
          statusCode,
          errorMessage: null,
          source: "webhook",
        },
      })
    } catch (logError) {
      console.error("Failed to persist crm deals intake log", logError)
    }

    // 6) Return response
    return NextResponse.json(
      {
        success: true,
        leadId: txResult.lead.id,
        dealId: txResult.deal.id,
        leadExternalId: payload.lead.externalId ?? null,
        dealExternalId: payload.deal.externalId ?? null,
        productsCount: txResult.productsCount ?? 0,
      },
      { status: statusCode }
    )
  } catch (err: any) {
    console.error("CRM Deals Intake Error", err)

    statusCode = 500
    errorMessage =
      err instanceof Error ? err.message : "Internal server error"

    // Try to log the error if we have a workspaceId from payload
    try {
      const workspaceIdForLog = payload?.workspaceId ?? null

      if (workspaceIdForLog) {
        await prisma.crmDealsIntakeLog.create({
          data: {
            workspaceId: workspaceIdForLog,
            success: false,
            statusCode,
            errorMessage,
            source: "webhook",
      },
        })
      }
    } catch (logError) {
      console.error("Failed to persist crm deals intake log", logError)
    }

    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: statusCode }
    )
  }
}

/**
 * Exemplo de payload:
 * {
 *   "workspaceId": "cmimapl...f22",
 *   "lead": {
 *     "externalId": "test_dc_lead_1",
 *     "name": "Lead Teste 1",
 *     "email": "leadteste01@example.com",
 *     "phone": "21970271717",
 *     "ddi": "55",
 *     "origin": "Teste manual"
 *   },
 *   "deal": {
 *     "externalId": "test_dc_deal_1",
 *     "title": "Negócio Teste 1"
 *   },
 *   "products": [
 *     {
 *       "externalId": "test_dc_product_1",
 *       "name": "Produto Teste 1",
 *       "unitPrice": 199.90,
 *       "quantity": 2
 *     },
 *     {
 *       "name": "Produto sem externalId",
 *       "unitPrice": 49.90,
 *       "quantity": 1
 *     }
 *   ]
 * }
 *
 * Idempotência:
 * - Mesmo workspaceId + lead.externalId + deal.externalId + product.externalId -> reaproveita Lead, Deal e Produto.
 * - A relação CrmDealProduct é única por [dealId, productId], então reenviar o mesmo produto não duplica a linha do relacionamento.
 * - Se um produto vier sem externalId, ele sempre gera um novo registro em CrmProduct (e um novo vínculo para o negócio).
 */
