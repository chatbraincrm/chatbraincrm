import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getDepartmentsReport } from "@/modules/reports/departments-metrics"

/**
 * Exporta relatório de departamentos em CSV
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const workspaceId = await getCurrentWorkspaceId()
    if (!workspaceId) {
      return NextResponse.json(
        { error: "Workspace não encontrado" },
        { status: 400 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const from = searchParams.get("from")
    const to = searchParams.get("to")
    const channelId = searchParams.get("channelId")
    const departmentId = searchParams.get("departmentId")

    if (!from || !to) {
      return NextResponse.json(
        { error: "Parâmetros from e to são obrigatórios" },
        { status: 400 }
      )
    }

    const startDate = new Date(from)
    const endDate = new Date(to)

    // Buscar dados do relatório
    const report = await getDepartmentsReport({
      workspaceId,
      startDate,
      endDate,
      channelId: channelId || null,
      departmentId: departmentId || null,
    })

    // Gerar CSV
    const csvRows: string[] = []

    // Cabeçalho
    csvRows.push(
      "Departamento,Conversas,Mensagens,% Mensagens da IA,Pedidos de Humano,Tempo Médio Resolução (s)"
    )

    // Dados
    report.departments.forEach((dept) => {
      const resolutionTime = dept.avgResolutionTimeMs
        ? Math.floor(dept.avgResolutionTimeMs / 1000)
        : "N/A"

      csvRows.push(
        [
          `"${dept.name}"`,
          dept.conversations,
          dept.messages,
          dept.aiMessagesPercentage.toFixed(1),
          dept.humanRequests,
          resolutionTime,
        ].join(",")
      )
    })

    const csvContent = csvRows.join("\n")

    // Retornar como download
    const filename = `relatorio-departamentos-${format(new Date(), "yyyy-MM-dd")}.csv`

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error("[DepartmentsExport] Erro:", error)
    return NextResponse.json(
      { error: "Erro ao gerar exportação" },
      { status: 500 }
    )
  }
}

function format(date: Date, formatStr: string): string {
  // Função simples de formatação de data para evitar importar date-fns aqui
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return formatStr
    .replace("yyyy", String(year))
    .replace("MM", month)
    .replace("dd", day)
}

