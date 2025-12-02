import { NextRequest, NextResponse } from "next/server"
import { getNewConversationsByDay } from "@/modules/dashboard/metrics"
import type { DashboardRange } from "@/lib/date-range"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const range = (searchParams.get("range") || "30d") as DashboardRange

    const data = await getNewConversationsByDay(range)

    return NextResponse.json({ data })
  } catch (error) {
    console.error("[API] Erro ao buscar atendimentos novos:", error)
    return NextResponse.json(
      { error: "Erro ao buscar dados" },
      { status: 500 }
    )
  }
}

