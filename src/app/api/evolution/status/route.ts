import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import { getInstanceStatus } from "@/lib/evolution"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * GET /api/evolution/status?instanceName=...
 * 
 * Obtém o status da instância Evolution do workspace atual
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

    const { searchParams } = new URL(request.url)
    let instanceName = searchParams.get("instanceName")

    // Se não fornecido, buscar do banco
    if (!instanceName) {
      const whatsappInstance = await prisma.whatsappInstance.findUnique({
        where: { workspaceId },
      })

      if (!whatsappInstance) {
        return NextResponse.json({
          instanceName: "",
          status: "disconnected",
          phoneNumber: null,
        })
      }

      instanceName = whatsappInstance.instanceName
    }

    // Obter status da Evolution
    const instance = await getInstanceStatus(instanceName)

    // Normalizar status para o formato esperado pelo frontend
    // Mapear "qrcode" e "connecting" para "waiting_qr" quando aguardando QR
    type EvolutionConnectionStatus = "disconnected" | "waiting_qr" | "connected" | "connecting" | "error"
    
    let normalizedStatus: EvolutionConnectionStatus
    if (instance.status === "connected") {
      normalizedStatus = "connected"
    } else if (instance.status === "qrcode" || instance.status === "connecting") {
      normalizedStatus = "waiting_qr"
    } else {
      normalizedStatus = "disconnected"
    }

    // Atualizar no banco
    if (instance.status !== "disconnected") {
      await prisma.whatsappInstance.updateMany({
        where: {
          workspaceId,
          instanceName,
        },
        data: {
          status: instance.status,
          phoneNumber: instance.phoneNumber || null,
        },
      })
    }

    return NextResponse.json({
      instanceName: instance.instanceName,
      status: normalizedStatus,
      phoneNumber: instance.phoneNumber,
      connected: normalizedStatus === "connected",
    })
  } catch (error) {
    console.error("[Evolution Status] Erro:", error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao obter status",
      },
      { status: 500 }
    )
  }
}

