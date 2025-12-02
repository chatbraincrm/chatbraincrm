import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import {
  createOrGetInstance,
  setInstanceWebhook,
  getInstanceStatus,
  EvolutionApiError,
} from "@/lib/evolution"
import { getEvolutionWebhookUrl } from "@/config/evolution"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * POST /api/evolution/session
 * 
 * Cria ou recupera uma instância Evolution para o workspace atual
 */
export async function POST(request: NextRequest) {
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

    // Criar ou obter instância na Evolution
    // Nota: Na Evolution API v2.1.1, ao criar a instância com qrcode: true,
    // a conexão é iniciada automaticamente, então não precisamos chamar um endpoint separado
    const instance = await createOrGetInstance(workspaceId)

    // Verificar status da instância para garantir que temos o status mais atualizado
    const instanceStatus = await getInstanceStatus(instance.instanceName)

    // Atualizar status com base na verificação
    if (instanceStatus.status === "connected") {
      instance.status = "connected"
      instance.phoneNumber = instanceStatus.phoneNumber || null
    } else {
      // Usar o status retornado (pode ser qrcode, connecting, ou disconnected)
      instance.status = instanceStatus.status
      instance.phoneNumber = instanceStatus.phoneNumber || null
    }

    // Configurar webhook se ainda não estiver configurado
    try {
      const webhookUrl = getEvolutionWebhookUrl()
      await setInstanceWebhook(instance.instanceName, webhookUrl)
    } catch (error) {
      console.warn("[Evolution Session] Erro ao configurar webhook (pode já estar configurado):", error)
    }

    // Salvar/atualizar no banco
    const whatsappInstance = await prisma.whatsappInstance.upsert({
      where: { workspaceId },
      create: {
        workspaceId,
        provider: "evolution",
        instanceName: instance.instanceName,
        status: instance.status,
        phoneNumber: instance.phoneNumber || null,
        lastQrCode: instance.qrcode || null,
      },
      update: {
        instanceName: instance.instanceName,
        status: instance.status,
        phoneNumber: instance.phoneNumber || null,
        lastQrCode: instance.qrcode || null,
      },
    })

    return NextResponse.json({
      instanceName: instance.instanceName,
      status: instance.status,
      phoneNumber: instance.phoneNumber,
      qrcode: instance.qrcode,
    })
  } catch (error) {
    console.error("[Evolution Session] Erro:", error)
    
    // Se for EvolutionApiError, retornar status HTTP correspondente
    if (error instanceof EvolutionApiError) {
      return NextResponse.json(
        {
          error: error.message,
          details: error.response,
        },
        { status: error.status >= 400 && error.status < 600 ? error.status : 500 }
      )
    }
    
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao criar/obter sessão Evolution",
      },
      { status: 500 }
    )
  }
}

