import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import { evolutionGetQRCode } from "@/modules/channels/providers/evolution"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Obtém o QR Code de um canal Evolution
 * GET /api/channels/evolution/qr?channelId=...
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

    // Obter QR Code da Evolution
    const { qrData } = await evolutionGetQRCode(channel.providerInstanceId)

    return NextResponse.json({
      success: true,
      qrData,
    })
  } catch (error) {
    console.error("[Evolution QR] Erro:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Erro ao obter QR Code",
      },
      { status: 500 }
    )
  }
}

