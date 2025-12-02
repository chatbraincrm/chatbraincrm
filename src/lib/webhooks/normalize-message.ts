import type { Channel } from "@prisma/client"

export interface NormalizedMessage {
  externalId: string
  from: string // identificador externo (phone, instagramId, etc.)
  name?: string
  message: string
  direction: "incoming"
  metadata?: Record<string, any>
}

/**
 * Normaliza uma mensagem recebida de qualquer canal para um formato interno
 */
export function normalizeIncomingMessage(
  payload: any,
  channel: Channel
): NormalizedMessage {
  // Por enquanto, assume um formato simples de teste
  // No futuro, aqui será feito o parsing específico de cada plataforma

  if (payload.externalId && payload.from && payload.message) {
    // Formato de teste já normalizado
    return {
      externalId: payload.externalId,
      from: payload.from,
      name: payload.name,
      message: payload.message,
      direction: "incoming",
      metadata: payload.metadata || {},
    }
  }

  // Formato genérico - extrair campos básicos
  return {
    externalId: payload.id || payload.messageId || `msg_${Date.now()}`,
    from: payload.from || payload.sender || payload.phone || "",
    name: payload.name || payload.senderName || undefined,
    message: payload.message || payload.text || payload.body || "",
    direction: "incoming",
    metadata: {
      ...payload,
      channelType: channel.type,
      channelId: channel.id,
    },
  }
}

