import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"

/**
 * Endpoint para atualizar produto do CRM
 * PATCH /api/crm/products/[productId]
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { productId: string } }
) {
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

    const productId = params.productId

    // Verificar se produto existe e pertence ao workspace
    const existingProduct = await prisma.crmProduct.findFirst({
      where: {
        id: productId,
        workspaceId,
      },
    })

    if (!existingProduct) {
      return NextResponse.json(
        { success: false, error: "Produto não encontrado" },
        { status: 404 }
      )
    }

    // Ler body
    const body = await request.json()
    const { name, unitPrice, isActive } = body

    // Preparar dados de atualização
    const updateData: {
      name?: string
      unitPrice?: number | null
      isActive?: boolean
    } = {}

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length === 0) {
        return NextResponse.json(
          { success: false, error: "Nome do produto não pode ser vazio" },
          { status: 400 }
        )
      }
      updateData.name = name.trim()
    }

    if (unitPrice !== undefined) {
      updateData.unitPrice =
        unitPrice !== null && unitPrice !== undefined
          ? Number(unitPrice)
          : null
    }

    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive)
    }

    // Atualizar produto
    const product = await prisma.crmProduct.update({
      where: {
        id: productId,
      },
      data: updateData,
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
      { status: 200 }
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

