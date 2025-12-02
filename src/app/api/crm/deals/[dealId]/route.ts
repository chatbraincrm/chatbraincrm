import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: { dealId: string } },
) {
  try {
    const dealId = params.dealId
    const { searchParams } = new URL(req.url)
    const workspaceId = searchParams.get("workspaceId")

    if (!workspaceId) {
      return NextResponse.json(
        { success: false, error: "workspaceId é obrigatório" },
        { status: 400 },
      )
    }

    if (!dealId) {
      return NextResponse.json(
        { success: false, error: "dealId é obrigatório" },
        { status: 400 },
      )
    }

    // Buscar deal + lead + produtos
    const deal = await prisma.crmDeal.findFirst({
      where: {
        id: dealId,
        workspaceId,
      },
      include: {
        lead: true,
        dealProducts: {
          include: {
            product: true,
          },
        },
      },
    })

    if (!deal) {
      return NextResponse.json(
        { success: false, error: "Negócio não encontrado" },
        { status: 404 },
      )
    }

    // Mapear produtos e calcular totais
    const products = deal.dealProducts.map((item) => {
      const quantity = item.quantity ?? 1
      const unitPrice = item.unitPrice ?? item.product?.unitPrice ?? 0
      const total = Number(unitPrice) * quantity

      return {
        id: item.id,
        productId: item.productId,
        name: item.product?.name ?? "Produto",
        quantity,
        unitPrice: Number(unitPrice),
        total,
      }
    })

    const totalAmount = products.reduce((sum, p) => sum + p.total, 0)
    const totalItems = products.reduce((sum, p) => sum + p.quantity, 0)

    // Retornar resposta normalizada
    return NextResponse.json({
      success: true,
      deal: {
        id: deal.id,
        title: deal.title,
        value: deal.value ? Number(deal.value) : null,
        status: deal.status ?? null,
        pipeline: deal.pipeline ?? null,
        stage: deal.stage ?? null,
        createdAt: deal.createdAt,
      },
      lead: deal.lead
        ? {
            id: deal.lead.id,
            name: deal.lead.name,
            email: deal.lead.email,
            phone: deal.lead.phone,
            ddi: deal.lead.ddi,
            origin: deal.lead.origin,
          }
        : null,
      products,
      totals: {
        items: totalItems,
        amount: totalAmount,
      },
    })
  } catch (error) {
    console.error("[CRM DEAL DETAIL] Error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    )
  }
}

