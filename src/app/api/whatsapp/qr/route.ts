import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Obtém o QR Code para conexão do WhatsApp
 * GET /api/whatsapp/qr
 * 
 * Busca o QR Code da instância do workspace logado no whatsapp-gateway
 */
export async function GET(request: NextRequest) {
  try {
    // 1. Obter workspace atual (mesmo padrão usado em connect/status)
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    let workspaceId: string
    try {
      workspaceId = await getCurrentWorkspaceId()
    } catch (error) {
      console.error("[WhatsApp QR] Erro ao obter workspaceId:", error)
      return NextResponse.json(
        { error: "Workspace não encontrado" },
        { status: 401 }
      )
    }

    // 2. Buscar instância no banco (mesmo padrão usado em connect/status)
    const instance = await prisma.whatsappInstance.findUnique({
      where: { workspaceId },
    })

    if (!instance) {
      return NextResponse.json(
        { error: "Instância não encontrada. Conecte o WhatsApp primeiro." },
        { status: 400 }
      )
    }

    // 3. Ler URL do gateway
    const WHATSAPP_GATEWAY_URL =
      process.env.WHATSAPP_GATEWAY_URL ?? "http://localhost:3000"

    // IMPORTANTE: Usar o instanceId salvo na tabela (não usar workspaceId direto)
    const instanceId = instance.instanceId

    // 4. Chamar o whatsapp-gateway: GET /instances/:instanceId/qr
    // Usar encodeURIComponent para garantir que caracteres especiais sejam tratados corretamente
    const qrUrl = `${WHATSAPP_GATEWAY_URL}/instances/${encodeURIComponent(instanceId)}/qr`

    console.log("[WhatsApp QR] Chamando gateway:", {
      url: qrUrl,
      instanceId,
      workspaceId,
    })

    let gatewayResponse: Response
    try {
      gatewayResponse = await fetch(qrUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })
    } catch (error) {
      // Erro de rede (gateway inacessível, timeout, etc.)
      console.error("[WhatsApp QR] Erro de rede ao chamar gateway:", {
        url: qrUrl,
        instanceId,
        workspaceId,
        error: error instanceof Error ? error.message : String(error),
      })
      return NextResponse.json(
        { error: "Erro ao buscar QR Code no whatsapp-gateway" },
        { status: 502 }
      )
    }

    // 5. Tratar erros do gateway
    if (!gatewayResponse.ok) {
      // Tentar ler o body de erro
      let errorBody: string
      try {
        errorBody = await gatewayResponse.text()
      } catch (error) {
        errorBody = "Não foi possível ler o corpo da resposta"
      }

      // Log detalhado do erro (status HTTP, body de erro, instanceId usado)
      console.error("[WhatsApp QR] Erro ao buscar QR no whatsapp-gateway:", {
        status: gatewayResponse.status,
        statusText: gatewayResponse.statusText,
        body: errorBody,
        instanceId,
        workspaceId,
        url: qrUrl,
      })

      // Se 404 (Instance not found), retornar erro específico
      if (gatewayResponse.status === 404) {
        return NextResponse.json(
          { error: "Instância não encontrada no whatsapp-gateway. Tente reconectar." },
          { status: 404 }
        )
      }

      // Outros erros
      return NextResponse.json(
        { error: "Erro ao buscar QR Code no whatsapp-gateway" },
        { status: 502 }
      )
    }

    // 6. Processar resposta de sucesso
    let data: any
    try {
      data = await gatewayResponse.json()
    } catch (error) {
      console.error("[WhatsApp QR] Erro ao parsear JSON da resposta:", {
        url: qrUrl,
        instanceId,
        error: error instanceof Error ? error.message : String(error),
      })
      return NextResponse.json(
        { error: "Resposta inválida do whatsapp-gateway" },
        { status: 502 }
      )
    }

    // Esperado: { qrCode: string } ou algo parecido
    // Ajustar o nome do campo conforme a resposta real do gateway
    const qrCode = data.qrCode || data.qr || data.code

    if (!qrCode) {
      console.error("[WhatsApp QR] Resposta do whatsapp-gateway não contém qrCode:", {
        url: qrUrl,
        instanceId,
        responseData: data,
      })
      return NextResponse.json(
        { error: "Resposta do whatsapp-gateway não contém qrCode" },
        { status: 500 }
      )
    }

    // 7. Atualizar QR Code no banco (opcional, para cache)
    try {
      await prisma.whatsappInstance.update({
        where: { id: instance.id },
        data: {
          lastQrCode: qrCode,
          lastQrExpiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        },
      })
    } catch (error) {
      // Logar mas não falhar a requisição se não conseguir atualizar o banco
      console.error("[WhatsApp QR] Erro ao atualizar QR Code no banco:", error)
    }

    // 8. Resposta de sucesso
    console.log("[WhatsApp QR] QR Code obtido com sucesso:", {
      instanceId,
      workspaceId,
      hasQrCode: !!qrCode,
    })

    return NextResponse.json({
      qrCode,
      instanceId,
      status: instance.status || "waiting_qr",
    })
  } catch (err) {
    // Erro inesperado (não capturado acima)
    console.error("[WhatsApp QR] Erro inesperado em /api/whatsapp/qr:", {
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    })
    return NextResponse.json(
      { error: "Erro interno ao buscar QR Code" },
      { status: 500 }
    )
  }
}

