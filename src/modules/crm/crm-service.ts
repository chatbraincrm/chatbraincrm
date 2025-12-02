"use server"

/**
 * Serviço de CRM - Funções de consulta para Leads e Deals
 * 
 * Este módulo fornece funções para buscar e consultar dados do CRM (Leads e Deals).
 * Todas as funções garantem isolamento multi-tenant através do filtro por workspaceId.
 * 
 * Modelos do Prisma utilizados:
 * - CrmLead: Modelo principal de leads do CRM
 * - CrmDeal: Modelo principal de negócios/deals do CRM
 * - CrmLeadTag: Tabela de junção Lead x Tag
 * - CrmTag: Modelo de tags para leads
 * - CrmLeadList: Tabela de junção Lead x List
 * - CrmList: Modelo de listas para leads
 * - CrmProduct: Modelo de produtos associados a deals
 * - CrmLossReason: Modelo de motivos de perda de negócios
 * 
 * Enums utilizados:
 * - CrmLeadStatus: NEW, ACTIVE, WON, LOST, INACTIVE
 * - CrmDealStatus: OPEN, WON, LOST
 */

import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"

// ============================================
// TIPOS
// ============================================

/**
 * Tipo para Lead com relações incluídas
 */
type LeadWithRelations = Prisma.CrmLeadGetPayload<{
  include: {
    tags: {
      include: {
        tag: true
      }
    }
    lists: {
      include: {
        list: true
      }
    }
    deals: {
      include: {
        product: true
        lossReason: true
      }
    }
  }
}>

/**
 * Tipo para Deal com relações incluídas
 */
type DealWithRelations = Prisma.CrmDealGetPayload<{
  include: {
    lead: true
    product: true
    lossReason: true
  }
}>

/**
 * Opções de busca para Leads
 */
export interface GetLeadsOptions {
  search?: string
  page?: number
  pageSize?: number
}

/**
 * Opções de busca para Deals
 */
export interface GetDealsOptions {
  search?: string
  page?: number
  pageSize?: number
}

/**
 * Resultado paginado
 */
export interface PaginatedResult<T> {
  items: T[]
  total: number
}

// ============================================
// FUNÇÕES DE LEADS
// ============================================

/**
 * Busca leads por workspace com paginação e busca opcional
 * 
 * @param workspaceId - ID do workspace (multi-tenant)
 * @param options - Opções de busca e paginação
 * @returns Lista paginada de leads
 */
export async function getLeadsByWorkspace(
  workspaceId: string,
  options?: GetLeadsOptions
): Promise<PaginatedResult<LeadWithRelations>> {
  const page = options?.page ?? 1
  const pageSize = options?.pageSize ?? 20
  const search = options?.search?.trim()

  // Construir filtro WHERE
  const where: Prisma.CrmLeadWhereInput = {
    workspaceId,
  }

  // Adicionar filtro de busca se fornecido
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
      { companyName: { contains: search, mode: "insensitive" } },
      { cpfCnpj: { contains: search, mode: "insensitive" } },
    ]
  }

  // Buscar total de registros
  const total = await prisma.crmLead.count({ where })

  // Calcular skip para paginação
  const skip = (page - 1) * pageSize

  // Buscar leads com relações
  const items = await prisma.crmLead.findMany({
    where,
    include: {
      tags: {
        include: {
          tag: true,
        },
      },
      lists: {
        include: {
          list: true,
        },
      },
      deals: {
        include: {
          product: true,
          lossReason: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: pageSize,
  })

  return {
    items,
    total,
  }
}

/**
 * Busca um lead específico com todos os deals associados
 * 
 * @param workspaceId - ID do workspace (multi-tenant)
 * @param leadId - ID do lead
 * @returns Lead com deals ou null se não encontrado
 */
export async function getLeadWithDeals(
  workspaceId: string,
  leadId: string
): Promise<LeadWithRelations | null> {
  const lead = await prisma.crmLead.findFirst({
    where: {
      id: leadId,
      workspaceId,
    },
    include: {
      tags: {
        include: {
          tag: true,
        },
      },
      lists: {
        include: {
          list: true,
        },
      },
      deals: {
        include: {
          product: true,
          lossReason: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  })

  return lead
}

// ============================================
// FUNÇÕES DE DEALS
// ============================================

/**
 * Busca deals por workspace com paginação e busca opcional
 * 
 * @param workspaceId - ID do workspace (multi-tenant)
 * @param options - Opções de busca e paginação
 * @returns Lista paginada de deals
 */
export async function getDealsByWorkspace(
  workspaceId: string,
  options?: GetDealsOptions
): Promise<PaginatedResult<DealWithRelations>> {
  const page = options?.page ?? 1
  const pageSize = options?.pageSize ?? 20
  const search = options?.search?.trim()

  // Construir filtro WHERE
  const where: Prisma.CrmDealWhereInput = {
    workspaceId,
  }

  // Adicionar filtro de busca se fornecido
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { pipeline: { contains: search, mode: "insensitive" } },
      { stage: { contains: search, mode: "insensitive" } },
      {
        lead: {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
            { companyName: { contains: search, mode: "insensitive" } },
          ],
        },
      },
    ]
  }

  // Buscar total de registros
  const total = await prisma.crmDeal.count({ where })

  // Calcular skip para paginação
  const skip = (page - 1) * pageSize

  // Buscar deals com relações
  const items = await prisma.crmDeal.findMany({
    where,
    include: {
      lead: true,
      product: true,
      lossReason: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: pageSize,
  })

  return {
    items,
    total,
  }
}

/**
 * Busca um deal específico por ID
 * 
 * @param workspaceId - ID do workspace (multi-tenant)
 * @param dealId - ID do deal
 * @returns Deal com relações ou null se não encontrado
 */
export async function getDealById(
  workspaceId: string,
  dealId: string
): Promise<DealWithRelations | null> {
  const deal = await prisma.crmDeal.findFirst({
    where: {
      id: dealId,
      workspaceId,
    },
    include: {
      lead: {
        include: {
          tags: {
            include: {
              tag: true,
            },
          },
          lists: {
            include: {
              list: true,
            },
          },
        },
      },
      product: true,
      lossReason: true,
    },
  })

  return deal
}

// ============================================
// FUNÇÕES DE PRODUTOS
// ============================================

/**
 * Tipo para Produto
 */
type ProductWithRelations = Prisma.CrmProductGetPayload<{
  include: {}
}>

/**
 * Opções de busca para Produtos
 */
export interface GetProductsOptions {
  search?: string
  page?: number
  pageSize?: number
}

/**
 * Busca produtos por workspace com paginação e busca opcional
 * 
 * @param workspaceId - ID do workspace (multi-tenant)
 * @param options - Opções de busca e paginação
 * @returns Lista paginada de produtos
 */
export async function getProductsByWorkspace(
  workspaceId: string,
  options?: GetProductsOptions
): Promise<PaginatedResult<ProductWithRelations>> {
  const page = options?.page ?? 1
  const pageSize = options?.pageSize ?? 20
  const search = options?.search?.trim()

  // Construir filtro WHERE
  const where: Prisma.CrmProductWhereInput = {
    workspaceId,
  }

  // Adicionar filtro de busca se fornecido
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { externalId: { contains: search, mode: "insensitive" } },
    ]
  }

  // Buscar total de registros
  const total = await prisma.crmProduct.count({ where })

  // Calcular skip para paginação
  const skip = (page - 1) * pageSize

  // Buscar produtos
  const items = await prisma.crmProduct.findMany({
    where,
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: pageSize,
  })

  return {
    items,
    total,
  }
}

/**
 * Busca um produto específico por ID
 * 
 * @param workspaceId - ID do workspace (multi-tenant)
 * @param productId - ID do produto
 * @returns Produto ou null se não encontrado
 */
export async function getProductById(
  workspaceId: string,
  productId: string
): Promise<ProductWithRelations | null> {
  const product = await prisma.crmProduct.findFirst({
    where: {
      id: productId,
      workspaceId,
    },
  })

  return product
}

