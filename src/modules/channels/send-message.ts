/**
 * Função "faixa" que roteia o envio de mensagens entre diferentes provedores
 * (Z-API, Evolution, etc.)
 */

import { Channel } from "@prisma/client"
import { ZApiClient } from "@/lib/zapi-client"
import { evolutionSendMessage } from "./providers/evolution"

export interface SendChannelMessageParams {
  channel: Channel
  to: string // Telefone em formato internacional (ex: 5511999999999)
  text: string
  workspaceId: string
}

/**
 * Envia uma mensagem através do canal, roteando para o provedor correto
 */
export async function sendChannelMessage(
  params: SendChannelMessageParams
): Promise<void> {
  const { channel, to, text, workspaceId } = params

  // Verificar se o canal é WhatsApp não-oficial
  if (channel.type !== "WHATSAPP_UNOFFICIAL") {
    throw new Error(`Tipo de canal não suportado para envio: ${channel.type}`)
  }

  // Roteamento por provedor
  if (channel.provider === "EVOLUTION") {
    if (!channel.providerInstanceId) {
      throw new Error("Canal Evolution não possui instanceId configurado")
    }

    return evolutionSendMessage({
      instanceId: channel.providerInstanceId,
      to,
      text,
    })
  }

  if (channel.provider === "ZAPI" || !channel.provider) {
    // Retrocompatibilidade: se provider for null, assume Z-API
    const zapiClient = new ZApiClient(workspaceId)
    return zapiClient.sendText({
      phone: to,
      message: text,
    })
  }

  throw new Error(`Provider de canal não suportado: ${channel.provider || "null"}`)
}

