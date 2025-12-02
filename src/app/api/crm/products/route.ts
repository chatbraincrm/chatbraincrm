import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import {
  getProductsByWorkspace,
  type GetProductsOptions,
} from "@/modules/crm/crm-service"

/**
 * Endpoint para listar produtos do CRM
 * GET /api/crm/products
 */
export async function GET(request: NextRequest) {
  try {
    // Validar sessão
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Não autenticado" },
        { status: 401 }
      )
    }

    // Obter workspace atual
    let workspaceId: string
    try {
      workspaceId = await getCurrentWorkspaceId()
    } catch (error) {
      console.error("[CRM Products API] Erro ao obter workspace:", error)
      return NextResponse.json(
        { success: false, error: "Workspace not found" },
        { status: 400 }
      )
    }

    // Ler query params
    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get("search") || undefined
    const pageParam = searchParams.get("page")
    const pageSizeParam = searchParams.get("pageSize")

    const page = pageParam ? parseInt(pageParam, 10) : 1
    const pageSize = pageSizeParam ? parseInt(pageSizeParam, 10) : 20

    // Validar parâmetros de paginação
    if (isNaN(page) || page < 1) {
      return NextResponse.json(
        { success: false, error: "Parâmetro 'page' inválido" },
        { status: 400 }
      )
    }

    if (isNaN(pageSize) || pageSize < 1 || pageSize > 100) {
      return NextResponse.json(
        { success: false, error: "Parâmetro 'pageSize' deve estar entre 1 e 100" },
        { status: 400 }
      )
    }

    // Preparar opções
    const options: GetProductsOptions = {
      search,
      page,
      pageSize,
    }

    // Buscar produtos
    const result = await getProductsByWorkspace(workspaceId, options)

    return NextResponse.json(
      {
        success: true,
        items: result.items.map((item) => ({
          id: item.id,
          externalId: item.externalId,
          name: item.name,
          unitPrice: item.unitPrice ? Number(item.unitPrice) : null,
          isActive: item.isActive,
          createdAt: item.createdAt,
        })),
        page,
        pageSize,
        total: result.total,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error("[CRM Products API] Erro inesperado:", error)
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Erro ao buscar produtos",
      },
      { status: 500 }
    )
  }
}

/**
 * Endpoint para criar produto do CRM
 * POST /api/crm/products
 */
export async function POST(request: NextRequest) {
  try {
    // Validar sessão
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Não autenticado" },
        { status: 401 }
      )
    }

    // Obter workspace atual
    let workspaceId: string
    try {
      workspaceId = await getCurrentWorkspaceId()
    } catch (error) {
      console.error("[CRM Products API] Erro ao obter workspace:", error)
      return NextResponse.json(
        { success: false, error: "Workspace not found" },
        { status: 400 }
      )
    }

    // Ler body
    const body = await request.json()
    const { externalId, name, unitPrice, isActive } = body

    // Validações
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "Nome do produto é obrigatório" },
        { status: 400 }
      )
    }

    // Verificar se externalId já existe (idempotência)
    if (externalId) {
      const existingProduct = await prisma.crmProduct.findFirst({
        where: {
          workspaceId,
          externalId: externalId.trim(),
        },
      })

      if (existingProduct) {
        // Retornar produto existente (idempotência)
        return NextResponse.json(
          {
            success: true,
            product: {
              id: existingProduct.id,
              externalId: existingProduct.externalId,
              name: existingProduct.name,
              unitPrice: existingProduct.unitPrice
                ? Number(existingProduct.unitPrice)
                : null,
              isActive: existingProduct.isActive,
              createdAt: existingProduct.createdAt,
            },
          },
          { status: 200 }
        )
      }
    }

    // Criar produto
    const product = await prisma.crmProduct.create({
      data: {
        workspaceId,
        externalId: externalId?.trim() || null,
        name: name.trim(),
        unitPrice: unitPrice !== undefined && unitPrice !== null ? Number(unitPrice) : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    })

    return NextResponse.json(
      {
        success: true,
        product: {
          id: product.id,
          externalId: product.externalId,
          name: product.name,
          unitPrice: product.unitPrice ? Number(product.unitPrice) : null,
          isActive: product.isActive,
          createdAt: product.createdAt,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("[CRM Products API] Erro inesperado:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    )
  }
}

