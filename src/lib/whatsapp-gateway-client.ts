/**
 * Client para integração com whatsapp-gateway
 * 
 * Variáveis de ambiente necessárias:
 * - WHATSAPP_GATEWAY_URL: URL base do gateway (ex: http://localhost:3000)
 */

export interface CreateInstanceParams {
  name: string
  webhookUrl: string
}

export interface CreateInstanceResponse {
  id: string
  status: string
}

export interface GetInstanceQrResponse {
  instanceId: string
  qrCode: string
  expiresAt: string
}

export interface GetInstanceStatusResponse {
  status: string
  connected: boolean
  phoneNumber?: string
}

export interface SendMessageParams {
  instanceId: string
  to: string // telefone E.164, ex: 5511999999999
  type: "text"
  text: string
}

export interface SendMessageResponse {
  messageId: string
}

export class WhatsappGatewayClient {
  private baseUrl: string

  constructor() {
    this.baseUrl = process.env.WHATSAPP_GATEWAY_URL || "http://localhost:3000"
    
    if (!this.baseUrl) {
      console.warn("[WhatsappGatewayClient] WHATSAPP_GATEWAY_URL não configurado")
    }
  }

  /**
   * Cria uma nova instância no whatsapp-gateway
   */
  async createInstance(params: CreateInstanceParams): Promise<CreateInstanceResponse> {
    const url = `${this.baseUrl}/instances`

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: params.name,
          webhookUrl: params.webhookUrl,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("[WhatsappGatewayClient] Erro ao criar instância:", {
          status: response.status,
          statusText: response.statusText,
          error: errorData,
        })
        throw new Error(
          `Erro ao criar instância no whatsapp-gateway: ${response.status} ${response.statusText}`
        )
      }

      const data = await response.json()
      console.log("[WhatsappGatewayClient] Instância criada com sucesso:", data)
      
      return {
        id: data.id || data.instanceId,
        status: data.status || "pending",
      }
    } catch (error) {
      console.error("[WhatsappGatewayClient] Erro ao criar instância:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Erro desconhecido ao criar instância no whatsapp-gateway")
    }
  }

  /**
   * Obtém o QR Code da instância
   */
  async getInstanceQr(params: { instanceId: string }): Promise<GetInstanceQrResponse> {
    const url = `${this.baseUrl}/instances/${params.instanceId}/qr`

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("[WhatsappGatewayClient] Erro ao obter QR Code:", {
          status: response.status,
          error: errorData,
        })
        throw new Error(`Erro ao obter QR Code: ${response.status}`)
      }

      const data = await response.json()
      
      return {
        instanceId: data.instanceId || params.instanceId,
        qrCode: data.qrCode || data.qr || data.code,
        expiresAt: data.expiresAt || data.expires || new Date(Date.now() + 60 * 1000).toISOString(),
      }
    } catch (error) {
      console.error("[WhatsappGatewayClient] Erro ao obter QR Code:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Erro desconhecido ao obter QR Code")
    }
  }

  /**
   * Verifica o status da instância
   */
  async getInstanceStatus(params: { instanceId: string }): Promise<GetInstanceStatusResponse> {
    const url = `${this.baseUrl}/instances/${params.instanceId}/status`

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("[WhatsappGatewayClient] Erro ao obter status:", {
          status: response.status,
          error: errorData,
        })
        throw new Error(`Erro ao obter status: ${response.status}`)
      }

      const data = await response.json()
      
      return {
        status: data.status || "unknown",
        connected: data.connected === true || data.status === "connected",
        phoneNumber: data.phoneNumber || data.phone || undefined,
      }
    } catch (error) {
      console.error("[WhatsappGatewayClient] Erro ao obter status:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Erro desconhecido ao obter status")
    }
  }

  /**
   * Deleta uma instância
   */
  async deleteInstance(params: { instanceId: string }): Promise<void> {
    const url = `${this.baseUrl}/instances/${params.instanceId}`

    try {
      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Ignorar 404 (instância já pode ter sido deletada)
      if (!response.ok && response.status !== 404) {
        const errorData = await response.json().catch(() => ({}))
        console.error("[WhatsappGatewayClient] Erro ao deletar instância:", {
          status: response.status,
          error: errorData,
        })
        throw new Error(`Erro ao deletar instância: ${response.status}`)
      }

      console.log("[WhatsappGatewayClient] Instância deletada com sucesso")
    } catch (error) {
      console.error("[WhatsappGatewayClient] Erro ao deletar instância:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Erro desconhecido ao deletar instância")
    }
  }

  /**
   * Envia uma mensagem de texto
   */
  async sendMessage(params: SendMessageParams): Promise<SendMessageResponse> {
    const url = `${this.baseUrl}/messages/send`

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          instanceId: params.instanceId,
          to: params.to,
          type: params.type,
          text: params.text,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("[WhatsappGatewayClient] Erro ao enviar mensagem:", {
          status: response.status,
          statusText: response.statusText,
          error: errorData,
        })
        throw new Error(
          `Erro ao enviar mensagem via whatsapp-gateway: ${response.status} ${response.statusText}`
        )
      }

      const data = await response.json()
      console.log("[WhatsappGatewayClient] Mensagem enviada com sucesso:", data)
      
      return {
        messageId: data.messageId || data.id || data.message_id,
      }
    } catch (error) {
      console.error("[WhatsappGatewayClient] Erro ao enviar mensagem:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Erro desconhecido ao enviar mensagem via whatsapp-gateway")
    }
  }
}

// Exportar instância singleton
export const whatsappGatewayClient = new WhatsappGatewayClient()

