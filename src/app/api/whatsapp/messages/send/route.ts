import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import { whatsappGatewayClient } from "@/lib/whatsapp-gateway-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Envia uma mensagem de texto via WhatsApp
 * POST /api/whatsapp/messages/send
 */
export async function POST(request: NextRequest) {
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
        { error: "Instância não encontrada. Conecte o WhatsApp primeiro." },
        { status: 400 }
      )
    }

    // Verificar se está conectado
    if (instance.status !== "connected") {
      return NextResponse.json(
        { error: "WhatsApp não está conectado. Verifique o status da conexão." },
        { status: 400 }
      )
    }

    // Obter dados do body
    const body = await request.json()
    const { to, text } = body

    if (!to || !text) {
      return NextResponse.json(
        { error: "Campos 'to' e 'text' são obrigatórios" },
        { status: 400 }
      )
    }

    // Normalizar telefone (remover caracteres não numéricos)
    const normalizedPhone = to.replace(/\D/g, "")

    if (normalizedPhone.length < 10) {
      return NextResponse.json(
        { error: "Número de telefone inválido" },
        { status: 400 }
      )
    }

    // Enviar mensagem via gateway
    const result = await whatsappGatewayClient.sendMessage({
      instanceId: instance.instanceId,
      to: normalizedPhone,
      type: "text",
      text,
    })

    console.log("[WhatsApp Send Message] Mensagem enviada:", {
      workspaceId,
      instanceId: instance.instanceId,
      to: normalizedPhone,
      messageId: result.messageId,
    })

    // TODO: Opcionalmente registrar mensagem na tabela Message se o projeto já tiver essa estrutura
    // Por enquanto, apenas retornar o resultado

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
      status: "sent",
    })
  } catch (error) {
    console.error("[WhatsApp Send Message] Erro:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Erro ao enviar mensagem",
      },
      { status: 500 }
    )
  }
}

