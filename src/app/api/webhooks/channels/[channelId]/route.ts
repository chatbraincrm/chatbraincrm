import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { normalizeIncomingMessage } from "@/lib/webhooks/normalize-message"
import { processIncomingMessage } from "@/lib/webhooks/process-message"

export async function POST(
  request: NextRequest,
  { params }: { params: { channelId: string } }
) {
  try {
    const channelId = params.channelId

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

    if (channel.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Canal inativo" },
        { status: 400 }
      )
    }

    // Validar webhook secret se configurado
    const webhookSecret = request.headers.get("x-webhook-secret")
    if (channel.webhookSecret && webhookSecret !== channel.webhookSecret) {
      return NextResponse.json(
        { error: "Webhook secret inválido" },
        { status: 401 }
      )
    }

    // Obter o corpo da requisição
    const body = await request.json()

    // Normalizar a mensagem
    const normalizedMessage = normalizeIncomingMessage(body, channel)

    // Processar a mensagem (criar/atualizar Contact, Conversation, Message)
    await processIncomingMessage(normalizedMessage, channel)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Erro ao processar webhook:", error)
    return NextResponse.json(
      { error: "Erro ao processar webhook" },
      { status: 500 }
    )
  }
}

