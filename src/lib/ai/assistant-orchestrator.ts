"use server"

import { prisma } from "@/lib/prisma"
import { generateAIResponseForConversation } from "@/lib/ai/conversation-ai"
import type { Conversation, AiConfig } from "@prisma/client"
import { isWithinBusinessHours, type BusinessStatus } from "@/lib/business-hours/check-business-hours"

interface ShouldAutoReplyParams {
  workspaceId: string
  conversation: Conversation
  aiConfig: AiConfig | null
}

/**
 * Determina se a IA deve responder automaticamente a uma conversa
 */
export async function shouldAutoReplyWithAI({
  workspaceId,
  conversation,
  aiConfig,
}: ShouldAutoReplyParams): Promise<boolean> {
  // Se não há configuração de IA ou está desabilitada globalmente
  if (!aiConfig || !aiConfig.isEnabled) {
    return false
  }

  // Se a IA não está habilitada nesta conversa
  if (conversation.aiStatus !== "ENABLED") {
    return false
  }

  // Se o handler atual não é IA
  if (conversation.currentHandler !== "AI") {
    return false
  }

  // Se o cliente pediu atendimento humano
  if (conversation.humanRequested) {
    return false
  }

  // Verificar horário comercial
  const businessHours = await prisma.businessHours.findUnique({
    where: { workspaceId },
  })

  if (businessHours && businessHours.enabled) {
    const holidays = await prisma.holiday.findMany({
      where: { workspaceId },
    })

    const businessStatus = isWithinBusinessHours(new Date(), businessHours, holidays)

    // Se está fechado (fora de horário ou feriado)
    if (businessStatus !== "OPEN") {
      // Se não permite IA fora do horário, não responder
      if (!businessHours.allowAiOutsideHours) {
        return false
      }
      // Se permite, continuar (mas usar prompt de fora de horário)
    }
  }

  // (Opcional) Limitar frequência - não responder se já respondeu há menos de 30 segundos
  if (conversation.lastAiReplyAt) {
    const timeSinceLastReply = Date.now() - conversation.lastAiReplyAt.getTime()
    const minInterval = 30000 // 30 segundos
    if (timeSinceLastReply < minInterval) {
      return false
    }
  }

  return true
}

interface HandleIncomingMessageParams {
  workspaceId: string
  conversationId: string
  messageId: string
}

/**
 * Processa uma mensagem recebida e decide se a IA deve responder automaticamente
 */
export async function handleIncomingMessageWithAI({
  workspaceId,
  conversationId,
  messageId,
}: HandleIncomingMessageParams): Promise<{ replied: boolean; messageId?: string }> {
  try {
    // Buscar conversa e configuração de IA
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        workspaceId,
      },
    })

    if (!conversation) {
      console.error("Conversa não encontrada:", conversationId)
      return { replied: false }
    }

    const aiConfig = await prisma.aiConfig.findUnique({
      where: {
        workspaceId,
      },
    })

    // Verificar se deve responder automaticamente
    const shouldReply = await shouldAutoReplyWithAI({
      workspaceId,
      conversation,
      aiConfig,
    })

    if (!shouldReply) {
      return { replied: false }
    }

    // Verificar status de horário comercial para passar contexto
    const businessHours = await prisma.businessHours.findUnique({
      where: { workspaceId },
    })

    let businessStatus: BusinessStatus = "OPEN"
    if (businessHours && businessHours.enabled) {
      const holidays = await prisma.holiday.findMany({
        where: { workspaceId },
      })
      businessStatus = isWithinBusinessHours(new Date(), businessHours, holidays)
    }

    // Gerar resposta da IA
    const result = await generateAIResponseForConversation({
      workspaceId,
      conversationId,
      maxHistoryMessages: 20,
      businessStatus, // Passar status de horário comercial
    })

    // Atualizar lastAiReplyAt
    await prisma.conversation.update({
      where: {
        id: conversationId,
      },
      data: {
        lastAiReplyAt: new Date(),
      },
    })

    return {
      replied: true,
      messageId: result.messageId,
    }
  } catch (error) {
    console.error("Erro ao processar mensagem com IA:", error)
    return { replied: false }
  }
}

