import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import { ZApiClient } from "@/lib/zapi-client"
import { sendChannelMessage } from "@/modules/channels/send-message"

export async function POST(request: NextRequest) {
  try {
    // Validar sessão
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Não autenticado" },
        { status: 401 }
      )
    }

    // Obter workspace atual
    const workspaceId = await getCurrentWorkspaceId()

    // Ler payload
    const body = await request.json()
    const { conversationId, text } = body

    if (!conversationId || !text || !text.trim()) {
      return NextResponse.json(
        { error: "conversationId e text são obrigatórios" },
        { status: 400 }
      )
    }

    // Buscar conversa e validar workspace
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        workspaceId,
      },
      include: {
        contact: true,
        channel: true,
      },
    })

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversa não encontrada" },
        { status: 404 }
      )
    }

    // Verificar se o canal é WhatsApp
    const isWhatsApp =
      conversation.channel.type === "WHATSAPP_UNOFFICIAL" ||
      conversation.channel.type === "WHATSAPP_OFFICIAL"

    // Obter telefone do contato
    const contactPhone = conversation.contact.phone
    if (!contactPhone) {
      return NextResponse.json(
        { error: "Contato não possui telefone cadastrado" },
        { status: 400 }
      )
    }

    // Normalizar telefone
    const normalizedPhone = ZApiClient.normalizePhone(contactPhone)

    // Criar mensagem no banco com status PENDING
    const message = await prisma.message.create({
      data: {
        workspaceId,
        conversationId,
        direction: "OUTGOING",
        content: text.trim(),
        authorUserId: session.user.id,
        provider: isWhatsApp ? "whatsapp" : "internal",
        status: isWhatsApp ? "PENDING" : "SENT",
        sentAt: new Date(),
      },
    })

    // Se for WhatsApp, enviar via provedor correto (Z-API ou Evolution)
    if (isWhatsApp) {
      try {
        await sendChannelMessage({
          channel: conversation.channel,
          to: normalizedPhone,
          text: text.trim(),
          workspaceId,
        })

        // Atualizar status para SENT
        await prisma.message.update({
          where: { id: message.id },
          data: { status: "SENT" },
        })

        console.log(`[SendMessage] Mensagem enviada via ${conversation.channel.provider || "Z-API"} com sucesso`)
      } catch (error) {
        console.error("[SendMessage] Erro ao enviar mensagem:", error)

        // Atualizar status para ERROR
        await prisma.message.update({
          where: { id: message.id },
          data: {
            status: "ERROR",
            metadata: {
              error: error instanceof Error ? error.message : "Erro desconhecido",
            },
          },
        })

        return NextResponse.json(
          {
            error: "Erro ao enviar mensagem via WhatsApp",
            messageId: message.id,
          },
          { status: 500 }
        )
      }
    }

    // Atualizar lastMessageAt e lastHumanReplyAt da conversa
    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
        lastHumanReplyAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      messageId: message.id,
      status: message.status,
    })
  } catch (error) {
    console.error("[SendMessage] Erro:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Erro ao enviar mensagem",
      },
      { status: 500 }
    )
  }
}


