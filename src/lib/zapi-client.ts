/**
 * Client para integração com Z-API (WhatsApp)
 * 
 * Por enquanto, usa configuração global via variáveis de ambiente.
 * Futuramente pode evoluir para usar campos por workspace.
 */

export interface SendWhatsAppTextParams {
  workspaceId: string
  phone: string // formato: 5511999999999 (sem máscara)
  message: string
}

export interface ZApiResponse {
  success: boolean
  message?: string
  data?: any
}

export class ZApiClient {
  private instanceId: string
  private token: string
  private clientToken: string
  private baseUrl = "https://api.z-api.io"

  constructor(workspaceId: string) {
    // Por enquanto, usa configuração global
    // Futuramente: buscar do workspace (workspace.zapiInstanceId, etc.)
    this.instanceId = process.env.ZAPI_INSTANCE_ID || ""
    this.token = process.env.ZAPI_TOKEN || ""
    this.clientToken = process.env.ZAPI_CLIENT_TOKEN || ""

    if (!this.instanceId || !this.token || !this.clientToken) {
      console.warn("[ZApiClient] Configuração Z-API incompleta. Verifique as variáveis de ambiente.")
    }
  }

  /**
   * Envia mensagem de texto via Z-API
   */
  async sendText(params: Omit<SendWhatsAppTextParams, "workspaceId">): Promise<void> {
    if (!this.instanceId || !this.token || !this.clientToken) {
      throw new Error("Configuração Z-API não encontrada. Verifique as variáveis de ambiente.")
    }

    const url = `${this.baseUrl}/instances/${this.instanceId}/token/${this.token}/send-text`

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "client-token": this.clientToken,
        },
        body: JSON.stringify({
          phone: params.phone,
          message: params.message,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("[ZApiClient] Erro ao enviar mensagem:", {
          status: response.status,
          statusText: response.statusText,
          error: errorData,
        })
        throw new Error(
          `Erro ao enviar mensagem via Z-API: ${response.status} ${response.statusText}`
        )
      }

      const data = await response.json()
      console.log("[ZApiClient] Mensagem enviada com sucesso:", data)
    } catch (error) {
      console.error("[ZApiClient] Erro ao enviar mensagem:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Erro desconhecido ao enviar mensagem via Z-API")
    }
  }

  /**
   * Normaliza número de telefone para o formato esperado pela Z-API
   * Remove caracteres especiais e garante formato internacional
   */
  static normalizePhone(phone: string): string {
    // Remove todos os caracteres não numéricos
    const cleaned = phone.replace(/\D/g, "")

    // Se não começar com código do país, assume Brasil (55)
    if (cleaned.length === 10 || cleaned.length === 11) {
      return `55${cleaned}`
    }

    return cleaned
  }
}


