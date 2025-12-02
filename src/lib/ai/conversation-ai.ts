import { prisma } from "@/lib/prisma"
import { getOpenAIClientForWorkspace, getWorkspaceAiConfig } from "./openai-client"
import OpenAI from "openai"
import type { BusinessStatus } from "@/lib/business-hours/check-business-hours"
import { formatBusinessHours } from "@/lib/business-hours/check-business-hours"

export interface GenerateAIResponseParams {
  workspaceId: string
  conversationId: string
  maxHistoryMessages?: number
  businessStatus?: BusinessStatus
}

export interface GenerateAIResponseResult {
  message: string
  messageId: string
}

/**
 * Gera uma resposta da IA para uma conversa
 */
export async function generateAIResponseForConversation(
  params: GenerateAIResponseParams
): Promise<GenerateAIResponseResult> {
  const { workspaceId, conversationId, maxHistoryMessages = 20, businessStatus = "OPEN" } = params

  // 1. Buscar configuração de IA do workspace
  const aiConfig = await getWorkspaceAiConfig(workspaceId)

  // 2. Buscar conversa com contato
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      workspaceId,
    },
    include: {
      contact: true,
    },
  })

  if (!conversation) {
    throw new Error("Conversa não encontrada")
  }

  // 3. Buscar últimas mensagens
  const messages = await prisma.message.findMany({
    where: {
      conversationId,
      workspaceId,
    },
    orderBy: {
      sentAt: "asc",
    },
    take: maxHistoryMessages,
  })

  // 4. Buscar documentos de conhecimento
  const knowledgeDocs = await prisma.aiKnowledgeDocument.findMany({
    where: {
      workspaceId,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 5, // Limitar a 5 documentos mais recentes
  })

  // 5. Montar contexto da base de conhecimento
  const knowledgeContext =
    knowledgeDocs.length > 0
      ? knowledgeDocs
          .map((doc) => `[${doc.title}]\n${doc.content}`)
          .join("\n\n")
      : ""

  // 6. Montar prompt do sistema (considerar horário comercial)
  let systemPrompt = aiConfig.systemPrompt || `Você é o agente de atendimento da empresa usando o ChatBrain.
Responda em português do Brasil de forma amigável, profissional e prestativa.
Se o cliente pedir para falar com um humano, seja educado e deixe claro que vai encaminhar a solicitação.
Use as informações da base de conhecimento quando relevante para responder às perguntas do cliente.`

  // Se está fora do horário comercial, usar prompt específico
  if (businessStatus !== "OPEN" && aiConfig.offHoursSystemPrompt) {
    systemPrompt = aiConfig.offHoursSystemPrompt

    // Adicionar informações de horário de funcionamento se disponível
    const businessHours = await prisma.businessHours.findUnique({
      where: { workspaceId },
    })

    if (businessHours) {
      const hoursInfo = formatBusinessHours(businessHours)
      systemPrompt += `\n\nHorário de funcionamento: ${hoursInfo}`
    }
  }

  const fullSystemPrompt = knowledgeContext
    ? `${systemPrompt}\n\nContexto da empresa:\n${knowledgeContext}`
    : systemPrompt

  // 7. Montar mensagens para a OpenAI
  const openAIMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = []

  // Adicionar mensagens do histórico
  for (const msg of messages) {
    if (msg.direction === "INCOMING") {
      // Mensagem do cliente
      openAIMessages.push({
        role: "user",
        content: `[Cliente] ${msg.content}`,
      })
    } else if (msg.direction === "AI" || msg.direction === "OUTGOING") {
      // Mensagem da IA ou do agente humano
      openAIMessages.push({
        role: "assistant",
        content: `[Agente] ${msg.content}`,
      })
    }
  }

  // 8. Chamar OpenAI
  const client = await getOpenAIClientForWorkspace(workspaceId)

  let aiResponse: string
  try {
    const completion = await client.chat.completions.create({
      model: aiConfig.defaultModel,
      temperature: aiConfig.temperature,
      max_tokens: aiConfig.maxTokens,
      messages: [
        {
          role: "system",
          content: fullSystemPrompt,
        },
        ...openAIMessages,
      ],
    })

    aiResponse = completion.choices[0]?.message?.content || ""
    if (!aiResponse) {
      throw new Error("Resposta vazia da OpenAI")
    }
  } catch (error: any) {
    console.error("Erro ao chamar OpenAI:", error)
    if (error.message?.includes("API key")) {
      throw new Error(
        "Chave da API OpenAI inválida ou não configurada. Configure em /app/ai"
      )
    }
    if (error.message?.includes("rate limit")) {
      throw new Error(
        "Limite de requisições excedido. Tente novamente em alguns instantes."
      )
    }
    throw new Error(
      "Não foi possível obter resposta da IA agora. Tente novamente."
    )
  }

  // 9. Gravar mensagem da IA
  const savedMessage = await prisma.message.create({
    data: {
      workspaceId,
      conversationId,
      direction: "AI",
      content: aiResponse,
      sentAt: new Date(),
    },
  })

  // 10. Atualizar lastMessageAt e lastAiReplyAt da conversa
  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      lastMessageAt: new Date(),
      lastAiReplyAt: new Date(),
    },
  })

  return {
    message: aiResponse,
    messageId: savedMessage.id,
  }
}

