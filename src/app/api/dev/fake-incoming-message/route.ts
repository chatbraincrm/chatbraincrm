import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { normalizeIncomingMessage } from "@/lib/webhooks/normalize-message"
import { processIncomingMessage } from "@/lib/webhooks/process-message"

/**
 * Endpoint de desenvolvimento para testar mensagens recebidas
 * POST /api/dev/fake-incoming-message
 * Body: { channelId, from, name, message }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { channelId, from, name, message } = body

    if (!channelId || !from || !message) {
      return NextResponse.json(
        { error: "channelId, from e message são obrigatórios" },
        { status: 400 }
      )
    }

    // Buscar o canal
    const channel = await prisma.channel.findUnique({
      where: {
        id: channelId,
      },
    })

    if (!channel) {
      return NextResponse.json(
        { error: "Canal não encontrado" },
        { status: 404 }
      )
    }

    // Criar payload normalizado
    const payload = {
      externalId: `dev_${Date.now()}`,
      from,
      name,
      message,
      direction: "incoming",
    }

    // Normalizar e processar
    const normalizedMessage = normalizeIncomingMessage(payload, channel)
    const result = await processIncomingMessage(normalizedMessage, channel)

    return NextResponse.json({
      success: true,
      contact: {
        id: result.contact.id,
        name: result.contact.name,
      },
      conversation: {
        id: result.conversation.id,
        status: result.conversation.status,
      },
    })
  } catch (error) {
    console.error("Erro ao processar mensagem fake:", error)
    return NextResponse.json(
      { error: "Erro ao processar mensagem", details: String(error) },
      { status: 500 }
    )
  }
}

