import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { requireWorkspaceRole } from "@/lib/workspace-permissions"
import { prisma } from "@/lib/prisma"
import {
  evolutionCreateInstance,
  evolutionSetWebhook,
} from "@/modules/channels/providers/evolution"
import { getEvolutionWebhookUrl } from "@/config/evolution"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Cria um novo canal Evolution e instância na Evolution
 * POST /api/channels/evolution/create
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    // Verificar permissão (apenas ADMIN ou OWNER)
    await requireWorkspaceRole("ADMIN")

    const workspaceId = await getCurrentWorkspaceId()

    // Criar canal no banco
    const channel = await prisma.channel.create({
      data: {
        workspaceId,
        type: "WHATSAPP_UNOFFICIAL",
        name: "WhatsApp (Evolution)",
        status: "PENDING_QR", // Aguardando conexão via QR
        provider: "EVOLUTION",
        // providerInstanceId será preenchido após criar a instância
      },
    })

    // Criar instância na Evolution
    const webhookUrl = getEvolutionWebhookUrl()
    const { instanceId } = await evolutionCreateInstance({
      workspaceId,
      channelId: channel.id,
      webhookUrl,
    })

    // Atualizar canal com providerInstanceId
    await prisma.channel.update({
      where: { id: channel.id },
      data: {
        providerInstanceId: instanceId,
      },
    })

    // Configurar webhook na Evolution (se necessário fazer separadamente)
    try {
      await evolutionSetWebhook(instanceId, webhookUrl)
    } catch (error) {
      console.warn("[Evolution Create] Erro ao configurar webhook separadamente (pode já estar configurado):", error)
      // Não falhar se o webhook já foi configurado na criação da instância
    }

    console.log("[Evolution Create] Canal e instância criados:", {
      channelId: channel.id,
      instanceId,
    })

    return NextResponse.json({
      success: true,
      channelId: channel.id,
      instanceId,
    })
  } catch (error) {
    console.error("[Evolution Create] Erro:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Erro ao criar canal Evolution",
      },
      { status: 500 }
    )
  }
}

