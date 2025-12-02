import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Verifica o status da conexão do WhatsApp
 * GET /api/whatsapp/status
 * 
 * Retorna:
 * - "disconnected" (sem instância)
 * - "pending" (instância criada, aguardando leitura do QR)
 * - "connected" (sessão já autenticada)
 * - ou outro status que o gateway retornar
 */
export async function GET(request: NextRequest) {
  try {
    // 1. Autenticação
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    // 2. Descobrir o workspaceId
    let workspaceId: string
    try {
      workspaceId = await getCurrentWorkspaceId()
    } catch (error) {
      console.error("[WhatsApp Status] Erro ao obter workspaceId:", error)
      return NextResponse.json(
        { error: "Workspace não encontrado ou não acessível" },
        { status: 400 }
      )
    }

    // 3. Buscar a instância no banco
    const instance = await prisma.whatsappInstance.findUnique({
      where: { workspaceId },
    })

    if (!instance) {
      return NextResponse.json({
        connected: false,
        status: "not_created",
      })
    }

    // 4. Consultar o gateway
    const GATEWAY_URL = process.env.WHATSAPP_GATEWAY_URL
    if (!GATEWAY_URL) {
      console.error("[WhatsApp Status] WHATSAPP_GATEWAY_URL não configurado")
      return NextResponse.json(
        { error: "Configuração do gateway não encontrada" },
        { status: 500 }
      )
    }

    // Montar o instanceId a partir do registro do banco
    const instanceId = instance.instanceId
    const statusUrl = `${GATEWAY_URL}/instances/${instanceId}/status`

    console.log("[WhatsApp Status] Chamando gateway:", {
      url: statusUrl,
      instanceId,
      workspaceId,
    })

    // Chamar GET ${GATEWAY_URL}/instances/:id/status
    let gatewayStatus: string
    let phoneNumber: string | null = null
    let connected = false

    try {
      const gatewayResponse = await fetch(statusUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Se o gateway retornar 404, tratar como "not_found_in_gateway"
      if (gatewayResponse.status === 404) {
        console.log("[WhatsApp Status] Gateway retornou 404, instância não encontrada no gateway")
        gatewayStatus = "not_found_in_gateway"
        connected = false
      } else if (!gatewayResponse.ok) {
        // Outros erros do gateway
        let errorBody: string
        try {
          errorBody = await gatewayResponse.text()
        } catch (error) {
          errorBody = "Não foi possível ler o corpo da resposta"
        }

        console.error("[WhatsApp Status] Erro do gateway:", {
          url: statusUrl,
          status: gatewayResponse.status,
          statusText: gatewayResponse.statusText,
          body: errorBody,
          instanceId,
          workspaceId,
        })

        throw new Error(
          `Erro ao consultar status no whatsapp-gateway: ${gatewayResponse.status} ${gatewayResponse.statusText}`
        )
      } else {
        // Se retornar OK, pegar o status da resposta
        let data: any
        try {
          data = await gatewayResponse.json()
        } catch (error) {
          console.error("[WhatsApp Status] Erro ao parsear JSON da resposta:", error)
          throw new Error("Resposta inválida do whatsapp-gateway")
        }

        gatewayStatus = data.status || "unknown"
        phoneNumber = data.phoneNumber || data.phone || null
        connected = gatewayStatus === "connected" || data.connected === true

        console.log("[WhatsApp Status] Status obtido do gateway:", {
          status: gatewayStatus,
          connected,
          hasPhoneNumber: !!phoneNumber,
          instanceId,
        })
      }
    } catch (error) {
      // Erro de rede ou parse
      console.error("[WhatsApp Status] Erro ao chamar gateway:", {
        url: statusUrl,
        error: error instanceof Error ? error.message : String(error),
        instanceId,
        workspaceId,
      })
      // Se der problema ao chamar o gateway, retornar erro
      return NextResponse.json(
        { error: "Erro ao consultar status no whatsapp-gateway" },
        { status: 500 }
      )
    }

    // 5. Sincronizar status no banco (opcional, mas bom)
    try {
      await prisma.whatsappInstance.update({
        where: { id: instance.id },
        data: {
          status: gatewayStatus,
          phoneNumber: phoneNumber || null,
        },
      })
    } catch (error) {
      // Logar mas não falhar a requisição se não conseguir atualizar o banco
      console.error("[WhatsApp Status] Erro ao atualizar status no banco:", error)
    }

    // 6. Resposta da API
    return NextResponse.json({
      connected,
      status: gatewayStatus,
      instanceId: instance.instanceId,
      phoneNumber: phoneNumber || undefined,
    })
  } catch (error) {
    console.error("[WhatsApp Status] Erro:", error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao verificar status",
      },
      { status: 500 }
    )
  }
}

