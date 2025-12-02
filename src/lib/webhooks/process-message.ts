import { prisma } from "@/lib/prisma"
import type { Channel } from "@prisma/client"
import type { NormalizedMessage } from "./normalize-message"
import { detectHumanRequest } from "@/lib/ai/human-request-detector"
import { handleIncomingMessageWithAI } from "@/lib/ai/assistant-orchestrator"

/**
 * Processa uma mensagem normalizada:
 * - Busca ou cria um Contact
 * - Busca ou cria uma Conversation
 * - Cria uma Message
 */
export async function processIncomingMessage(
  normalizedMessage: NormalizedMessage,
  channel: Channel
) {
  // 1. Buscar ou criar Contact
  let contact = await prisma.contact.findFirst({
    where: {
      workspaceId: channel.workspaceId,
      phone: normalizedMessage.from,
    },
  })

  if (!contact) {
    // Criar novo contato
    contact = await prisma.contact.create({
      data: {
        workspaceId: channel.workspaceId,
        name: normalizedMessage.name || "Contato",
        phone: normalizedMessage.from,
        source: channel.type,
        metadata: {
          externalId: normalizedMessage.externalId,
          ...normalizedMessage.metadata,
        },
      },
    })
  } else {
    // Atualizar nome se fornecido e diferente
    if (normalizedMessage.name && contact.name !== normalizedMessage.name) {
      contact = await prisma.contact.update({
        where: {
          id: contact.id,
        },
        data: {
          name: normalizedMessage.name,
        },
      })
    }
  }

  // 2. Buscar AiConfig para determinar comportamento padrão
  const aiConfig = await prisma.aiConfig.findUnique({
    where: {
      workspaceId: channel.workspaceId,
    },
  })

  // 3. Buscar ou criar Conversation
  let conversation = await prisma.conversation.findFirst({
    where: {
      workspaceId: channel.workspaceId,
      contactId: contact.id,
      channelId: channel.id,
      status: {
        in: ["OPEN", "PENDING"],
      },
    },
    orderBy: {
      lastMessageAt: "desc",
    },
  })

  if (!conversation) {
    // Determinar comportamento padrão baseado no AiConfig
    let defaultHandler: "AI" | "HUMAN" = "HUMAN"
    let defaultAiStatus: "ENABLED" | "PAUSED" | "DISABLED" = "DISABLED"

    if (aiConfig && aiConfig.isEnabled) {
      if (aiConfig.autoStartOnNewConversations) {
        defaultHandler = "AI"
        defaultAiStatus = "ENABLED"
      } else {
        defaultHandler = "HUMAN"
        defaultAiStatus = "PAUSED"
      }
    }

    // Criar nova conversa
    conversation = await prisma.conversation.create({
      data: {
        workspaceId: channel.workspaceId,
        contactId: contact.id,
        channelId: channel.id,
        status: "OPEN",
        currentHandler: defaultHandler,
        aiStatus: defaultAiStatus,
        humanRequested: false,
        lastMessageAt: new Date(),
      },
    })
  } else {
    // Atualizar lastMessageAt
    await prisma.conversation.update({
      where: {
        id: conversation.id,
      },
      data: {
        lastMessageAt: new Date(),
      },
    })
  }

  // 4. Detectar pedido de atendimento humano
  const isHumanRequest = detectHumanRequest(normalizedMessage.message)

  if (isHumanRequest) {
    // Atualizar conversa para marcar pedido de humano
    conversation = await prisma.conversation.update({
      where: {
        id: conversation.id,
      },
      data: {
        humanRequested: true,
        humanRequestedAt: new Date(),
        currentHandler: "HUMAN",
        aiStatus: "PAUSED",
      },
    })
  }

  // 5. Criar Message
  const message = await prisma.message.create({
    data: {
      workspaceId: channel.workspaceId,
      conversationId: conversation.id,
      direction: "INCOMING",
      content: normalizedMessage.message,
      externalId: normalizedMessage.externalId,
      sentAt: new Date(),
      metadata: normalizedMessage.metadata || {},
    },
  })

  // 6. Se não foi pedido de humano, tentar responder com IA automaticamente
  if (!isHumanRequest) {
    await handleIncomingMessageWithAI({
      workspaceId: channel.workspaceId,
      conversationId: conversation.id,
      messageId: message.id,
    })
  }

  return {
    contact,
    conversation,
    message,
  }
}

