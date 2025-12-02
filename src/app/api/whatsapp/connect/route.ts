import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Conecta o WhatsApp do workspace ao whatsapp-gateway
 * POST /api/whatsapp/connect
 * 
 * Fluxo idempotente:
 * - Se já existe instância no banco, consulta status no gateway e retorna
 * - Se não existe, cria no gateway
 * - Trata 409 (Conflict) como "instância já existe no gateway" e reaproveita
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Autenticação
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    // 2. Obter workspaceId da sessão
    let workspaceId: string
    try {
      workspaceId = await getCurrentWorkspaceId()
    } catch (error) {
      console.error("[WhatsApp Connect] Erro ao obter workspaceId:", error)
      return NextResponse.json(
        { error: "Workspace não encontrado ou não acessível" },
        { status: 400 }
      )
    }

    // 3. Verificar se já existe instância no banco
    const existingInstance = await prisma.whatsappInstance.findUnique({
      where: { workspaceId },
    })

    // Se já existe no banco, consultar status no gateway e retornar
    if (existingInstance) {
      console.log("[WhatsApp Connect] Instância já existe no banco, consultando status no gateway:", {
        workspaceId,
        instanceId: existingInstance.instanceId,
      })

      const GATEWAY_URL = process.env.WHATSAPP_GATEWAY_URL
      if (GATEWAY_URL) {
        try {
          // Opcional: consultar status no gateway para atualizar
          const statusUrl = `${GATEWAY_URL}/instances/${encodeURIComponent(existingInstance.instanceId)}/status`
          const statusResponse = await fetch(statusUrl, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          })

          if (statusResponse.ok) {
            const statusData = await statusResponse.json()
            const gatewayStatus = statusData.status || existingInstance.status

            // Atualizar status no banco
            await prisma.whatsappInstance.update({
              where: { id: existingInstance.id },
              data: { status: gatewayStatus },
            })

            return NextResponse.json({
              success: true,
              instanceId: existingInstance.instanceId,
              status: gatewayStatus,
            })
          }
        } catch (error) {
          // Se falhar ao consultar gateway, retornar status do banco mesmo assim
          console.warn("[WhatsApp Connect] Erro ao consultar status no gateway, usando status do banco:", error)
        }
      }

      // Retornar com status do banco
      return NextResponse.json({
        success: true,
        instanceId: existingInstance.instanceId,
        status: existingInstance.status,
      })
    }

    // 4. Se não existe no banco, criar no gateway
    const GATEWAY_URL = process.env.WHATSAPP_GATEWAY_URL
    if (!GATEWAY_URL) {
      console.error("[WhatsApp Connect] WHATSAPP_GATEWAY_URL não configurado")
      return NextResponse.json(
        { error: "Configuração do gateway não encontrada" },
        { status: 500 }
      )
    }

    // Buscar nome do workspace para usar no gateway
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { name: true },
    })

    // Gerar instanceId estável baseado no workspace
    const instanceId = `workspace-${workspaceId}`

    // Montar webhook URL
    const appUrl = process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3001"
    const webhookUrl = `${appUrl}/api/webhooks/whatsapp`

    // 5. Preparar body para o gateway
    const gatewayBody: {
      instanceId: string
      name?: string
      webhookUrl?: string
    } = {
      instanceId,
      name: workspace?.name || `Instância ${workspaceId}`,
      webhookUrl,
    }

    console.log("[WhatsApp Connect] Chamando gateway para criar instância:", {
      url: `${GATEWAY_URL}/instances`,
      body: gatewayBody,
      workspaceId,
    })

    // 6. Chamar o whatsapp-gateway
    const gatewayResponse = await fetch(`${GATEWAY_URL}/instances`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(gatewayBody),
    })

    // 7. Tratar resposta do gateway
    let gatewayData: any
    let finalInstanceId: string
    let finalStatus: string

    if (gatewayResponse.status === 409) {
      // 409 (Conflict) = instância já existe no gateway
      console.log("[WhatsApp Connect] Gateway retornou 409 (Conflict), instância já existe. Reaproveitando...")

      // Tentar obter dados da resposta (pode conter a instância existente)
      try {
        const conflictData = await gatewayResponse.json().catch(() => ({}))
        finalInstanceId = conflictData.instanceId || instanceId
      } catch (error) {
        finalInstanceId = instanceId
      }

      // Consultar status da instância existente
      try {
        const statusUrl = `${GATEWAY_URL}/instances/${encodeURIComponent(finalInstanceId)}/status`
        const statusResponse = await fetch(statusUrl, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        })

        if (statusResponse.ok) {
          const statusData = await statusResponse.json()
          finalStatus = statusData.status || "waiting_qr"
        } else {
          finalStatus = "waiting_qr"
        }
      } catch (error) {
        console.warn("[WhatsApp Connect] Erro ao consultar status após 409:", error)
        finalStatus = "waiting_qr"
      }
    } else if (!gatewayResponse.ok) {
      // Outros erros do gateway
      let errorBody: string
      try {
        errorBody = await gatewayResponse.text()
      } catch (error) {
        errorBody = "Não foi possível ler o corpo da resposta"
      }

      console.error("[WhatsApp Connect] Erro do gateway:", {
        status: gatewayResponse.status,
        statusText: gatewayResponse.statusText,
        body: errorBody,
        instanceId,
        workspaceId,
      })

      return NextResponse.json(
        { error: "Erro ao criar instância no whatsapp-gateway" },
        { status: 502 }
      )
    } else {
      // 201/200 = sucesso
      try {
        gatewayData = await gatewayResponse.json()
      } catch (error) {
        console.error("[WhatsApp Connect] Erro ao parsear JSON da resposta do gateway:", error)
        return NextResponse.json(
          { error: "Resposta inválida do whatsapp-gateway" },
          { status: 502 }
        )
      }

      // Usar o instanceId retornado pelo gateway ou o enviado
      finalInstanceId =
        gatewayData.instanceId || gatewayData.gatewayId || gatewayData.id || instanceId
      finalStatus = gatewayData.status || "waiting_qr"
    }

    // 8. Salvar/atualizar no banco
    const whatsappInstance = await prisma.whatsappInstance.upsert({
      where: { workspaceId },
      create: {
        workspaceId,
        instanceId: finalInstanceId,
        status: finalStatus,
      },
      update: {
        instanceId: finalInstanceId,
        status: finalStatus,
      },
    })

    console.log("[WhatsApp Connect] Instância salva no banco:", {
      workspaceId,
      instanceId: whatsappInstance.instanceId,
      status: whatsappInstance.status,
    })

    // 9. Retornar sucesso
    return NextResponse.json({
      success: true,
      instanceId: whatsappInstance.instanceId,
      status: whatsappInstance.status,
    })
  } catch (error) {
    console.error("[WhatsApp Connect] Erro inesperado:", {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    })
    return NextResponse.json(
      {
        error: "Erro ao conectar WhatsApp",
      },
      { status: 500 }
    )
  }
}

