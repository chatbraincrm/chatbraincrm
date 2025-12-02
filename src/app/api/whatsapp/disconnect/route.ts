import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import { whatsappGatewayClient } from "@/lib/whatsapp-gateway-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Desconecta o WhatsApp do workspace
 * DELETE /api/whatsapp/disconnect
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const workspaceId = await getCurrentWorkspaceId()

    // Carregar instância do workspace
    const instance = await prisma.whatsappInstance.findUnique({
      where: { workspaceId },
    })

    if (!instance) {
      return NextResponse.json(
        { error: "Instância não encontrada" },
        { status: 404 }
      )
    }

    // Deletar instância no gateway (ignorar 404)
    try {
      await whatsappGatewayClient.deleteInstance({
        instanceId: instance.instanceId,
      })
    } catch (error) {
      console.warn("[WhatsApp Disconnect] Erro ao deletar no gateway (continuando):", error)
      // Continuar mesmo se falhar no gateway
    }

    // Deletar registro no banco
    await prisma.whatsappInstance.delete({
      where: { id: instance.id },
    })

    console.log("[WhatsApp Disconnect] Instância desconectada:", {
      workspaceId,
      instanceId: instance.instanceId,
    })

    return new NextResponse(null, { status: 204 })
  } catch (error) {
    console.error("[WhatsApp Disconnect] Erro:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Erro ao desconectar WhatsApp",
      },
      { status: 500 }
    )
  }
}

