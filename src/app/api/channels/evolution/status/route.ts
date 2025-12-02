import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import { evolutionGetStatus } from "@/modules/channels/providers/evolution"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Verifica o status de conexão de um canal Evolution
 * GET /api/channels/evolution/status?channelId=...
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const workspaceId = await getCurrentWorkspaceId()
    const { searchParams } = new URL(request.url)
    const channelId = searchParams.get("channelId")

    if (!channelId) {
      return NextResponse.json(
        { error: "channelId é obrigatório" },
        { status: 400 }
      )
    }

    // Buscar canal e validar
    const channel = await prisma.channel.findFirst({
      where: {
        id: channelId,
        workspaceId,
        provider: "EVOLUTION",
      },
    })

    if (!channel) {
      return NextResponse.json(
        { error: "Canal Evolution não encontrado" },
        { status: 404 }
      )
    }

    if (!channel.providerInstanceId) {
      return NextResponse.json(
        { error: "Canal não possui instância configurada" },
        { status: 400 }
      )
    }

    // Verificar status na Evolution
    const statusResponse = await evolutionGetStatus(channel.providerInstanceId)

    // Se conectado, atualizar canal para ACTIVE
    if (statusResponse.isConnected && channel.status !== "ACTIVE") {
      await prisma.channel.update({
        where: { id: channel.id },
        data: {
          status: "ACTIVE",
        },
      })
    }

    return NextResponse.json({
      success: true,
      connected: statusResponse.isConnected,
      status: statusResponse.status,
      raw: statusResponse.raw, // Opcional para debug
    })
  } catch (error) {
    console.error("[Evolution Status] Erro:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Erro ao verificar status",
      },
      { status: 500 }
    )
  }
}

