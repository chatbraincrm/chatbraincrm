import { NextResponse } from "next/server"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"

/**
 * Endpoint para obter o workspaceId atual do usuário
 * GET /api/workspace/current
 */
export async function GET() {
  try {
    const workspaceId = await getCurrentWorkspaceId()
    return NextResponse.json({ success: true, workspaceId })
  } catch (error) {
    console.error("[Workspace Current API] Erro:", error)
    return NextResponse.json(
      { success: false, error: "Erro ao obter workspace atual" },
      { status: 500 }
    )
  }
}

