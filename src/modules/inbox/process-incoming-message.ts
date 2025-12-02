/**
 * Função comum para processar mensagens recebidas de qualquer provedor
 * (Z-API, Evolution, etc.)
 */

import { prisma } from "@/lib/prisma"
import { ZApiClient } from "@/lib/zapi-client"

export interface IncomingMessageData {
  provider: "ZAPI" | "EVOLUTION" | "WHATSAPP_GATEWAY"
  workspaceId: string
  instanceId: string
  phone: string // Telefone do remetente (formato internacional)
  messageText: string
  messageId?: string // ID da mensagem no provedor
  timestamp?: Date | number // Timestamp da mensagem
  messageType?: string // "text", "image", etc.
}

/**
 * Processa uma mensagem recebida de qualquer provedor
 * Cria/atualiza contato, conversa e mensagem
 */
export async function processIncomingMessage(
  data: IncomingMessageData
): Promise<void> {
  const { workspaceId, phone, messageText, timestamp, messageId, messageType } = data

  // Normalizar telefone
  const normalizedPhone = ZApiClient.normalizePhone(phone)
  console.log(`[processIncomingMessage] Phone normalizado: ${normalizedPhone}`)

  // Upsert do contato
  let contact = await prisma.contact.findFirst({
    where: {
      workspaceId,
      phone: normalizedPhone,
    },
  })

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        workspaceId,
        phone: normalizedPhone,
        name: normalizedPhone, // Nome padrão é o telefone
        source: data.provider.toLowerCase(),
      },
    })
    console.log(`[processIncomingMessage] Contato criado: ${contact.id}`)
  }

  // Mapear provider para o enum do Prisma
  const prismaProvider = data.provider === "WHATSAPP_GATEWAY" ? "EVOLUTION" : data.provider

  // Buscar ou criar canal baseado no provedor
  let channel = await prisma.channel.findFirst({
    where: {
      workspaceId,
      type: "WHATSAPP_UNOFFICIAL",
      provider: prismaProvider,
      providerInstanceId: data.instanceId,
    },
  })

  if (!channel) {
    // Se não encontrar por instanceId, buscar qualquer canal do provedor
    channel = await prisma.channel.findFirst({
      where: {
        workspaceId,
        type: "WHATSAPP_UNOFFICIAL",
        provider: prismaProvider,
      },
    })

    if (!channel) {
      // Criar canal se não existir
      let channelName = "WhatsApp"
      if (data.provider === "EVOLUTION") {
        channelName = "WhatsApp (Evolution)"
      } else if (data.provider === "ZAPI") {
        channelName = "WhatsApp (Z-API)"
      } else if (data.provider === "WHATSAPP_GATEWAY") {
        channelName = "WhatsApp (Gateway)"
      }
      
      channel = await prisma.channel.create({
        data: {
          workspaceId,
          type: "WHATSAPP_UNOFFICIAL",
          name: channelName,
          status: "ACTIVE",
          provider: prismaProvider, // Usar provider mapeado
          providerInstanceId: data.instanceId,
        },
      })
      console.log(`[processIncomingMessage] Canal criado: ${channel.id}`)
    } else if (data.instanceId && !channel.providerInstanceId) {
      // Atualizar canal existente com instanceId se não tiver
      await prisma.channel.update({
        where: { id: channel.id },
        data: { providerInstanceId: data.instanceId },
      })
    }
  }

  // Buscar conversa aberta ou criar nova
  let conversation = await prisma.conversation.findFirst({
    where: {
      workspaceId,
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
    conversation = await prisma.conversation.create({
      data: {
        workspaceId,
        contactId: contact.id,
        channelId: channel.id,
        status: "OPEN",
        currentHandler: "AI",
        aiStatus: "ENABLED",
      },
    })
    console.log(`[processIncomingMessage] Conversa criada: ${conversation.id}`)
  }

  // Verificar se deve criar negócio automaticamente (apenas para WhatsApp)
  if (data.provider === "EVOLUTION" || data.provider === "ZAPI" || data.provider === "WHATSAPP_GATEWAY") {
    try {
      const whatsappCrmSettings = await prisma.whatsappCrmSettings.findUnique({
        where: { workspaceId },
      })

      if (whatsappCrmSettings?.autoCreateDeal) {
        // Verificar se já existe um Deal aberto para esse contato
        const existingDeal = await prisma.deal.findFirst({
          where: {
            workspaceId,
            contactId: contact.id,
            status: "OPEN",
          },
        })

        if (!existingDeal) {
          // Buscar pipeline (usar o configurado ou o padrão)
          let pipelineId = whatsappCrmSettings.pipelineId
          if (!pipelineId) {
            const defaultPipeline = await prisma.pipeline.findFirst({
              where: {
                workspaceId,
                isDefault: true,
                isActive: true,
              },
            })
            if (defaultPipeline) {
              pipelineId = defaultPipeline.id
            }
          }

          if (pipelineId) {
            // Buscar stage (usar o configurado ou a primeira etapa do pipeline)
            let stageId = whatsappCrmSettings.stageId
            if (!stageId) {
              const firstStage = await prisma.stage.findFirst({
                where: {
                  pipelineId,
                },
                orderBy: {
                  order: "asc",
                },
              })
              if (firstStage) {
                stageId = firstStage.id
              }
            }

            if (stageId) {
              // Criar o Deal
              const deal = await prisma.deal.create({
                data: {
                  workspaceId,
                  pipelineId,
                  stageId,
                  contactId: contact.id,
                  conversationId: conversation.id,
                  title: `WhatsApp - ${contact.name || contact.phone || "Contato"}`,
                  status: "OPEN",
                  ownerUserId: whatsappCrmSettings.assignUserId || null,
                },
              })

              console.log(`[processIncomingMessage] Deal criado automaticamente: ${deal.id}`)

              // Aplicar tags se configuradas
              if (whatsappCrmSettings.tags.length > 0) {
                // Buscar ou criar tags
                for (const tagName of whatsappCrmSettings.tags) {
                  const normalizedTagName = tagName.trim().toLowerCase()
                  if (!normalizedTagName) continue

                  let tag = await prisma.tag.findFirst({
                    where: {
                      workspaceId,
                      name: normalizedTagName,
                    },
                  })

                  if (!tag) {
                    tag = await prisma.tag.create({
                      data: {
                        workspaceId,
                        name: normalizedTagName,
                        color: "#3B82F6", // Cor padrão
                      },
                    })
                  }

                  // Vincular tag à conversa (se ainda não estiver vinculada)
                  const existingConversationTag = await prisma.conversationTag.findUnique({
                    where: {
                      conversationId_tagId: {
                        conversationId: conversation.id,
                        tagId: tag.id,
                      },
                    },
                  })

                  if (!existingConversationTag) {
                    await prisma.conversationTag.create({
                      data: {
                        conversationId: conversation.id,
                        tagId: tag.id,
                      },
                    })
                  }
                }
              }
            } else {
              console.warn(`[processIncomingMessage] Stage não encontrado para pipeline ${pipelineId}`)
            }
          } else {
            console.warn(`[processIncomingMessage] Pipeline não encontrado para criar Deal automaticamente`)
          }
        } else {
          // Se já existe Deal aberto, garantir que a conversa esteja vinculada
          if (!existingDeal.conversationId) {
            await prisma.deal.update({
              where: { id: existingDeal.id },
              data: { conversationId: conversation.id },
            })
            console.log(`[processIncomingMessage] Conversa vinculada ao Deal existente: ${existingDeal.id}`)
          }
        }
      }
    } catch (error) {
      // Logar erro mas não quebrar o fluxo de processamento de mensagem
      console.error(`[processIncomingMessage] Erro ao criar Deal automaticamente:`, error)
    }
  }

  // Criar mensagem INBOUND
  const messageTimestamp = timestamp
    ? typeof timestamp === "number"
      ? new Date(timestamp * 1000)
      : new Date(timestamp)
    : new Date()

  await prisma.message.create({
    data: {
      workspaceId,
      conversationId: conversation.id,
      direction: "INCOMING",
      content: messageText || "[Mensagem sem texto]",
      externalId: messageId || null,
      provider: "whatsapp",
      status: "SENT",
      sentAt: messageTimestamp,
      metadata: {
        type: messageType || "text",
        instanceId: data.instanceId,
        provider: data.provider,
      },
    },
  })

  // Atualizar lastMessageAt da conversa
  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      lastMessageAt: messageTimestamp,
    },
  })

  console.log(`[processIncomingMessage] Mensagem processada com sucesso`)
}

