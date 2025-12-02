import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import {
  getLeadsByWorkspace,
  type GetLeadsOptions,
} from "@/modules/crm/crm-service"

/**
 * Endpoint para listar leads do CRM
 * GET /api/crm/leads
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
      console.error("[CRM Leads API] Erro ao obter workspace:", error)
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
    const options: GetLeadsOptions = {
      search,
      page,
      pageSize,
    }

    // Buscar leads
    const result = await getLeadsByWorkspace(workspaceId, options)

    return NextResponse.json(
      {
        success: true,
        items: result.items,
        page,
        pageSize,
        total: result.total,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error("[CRM Leads API] Erro inesperado:", error)
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Erro ao buscar leads",
      },
      { status: 500 }
    )
  }
}

