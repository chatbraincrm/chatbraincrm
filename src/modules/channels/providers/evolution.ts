/**
 * Client para integração com Evolution API (WhatsApp)
 * 
 * TODO: Ajustar endpoints conforme documentação real da Evolution
 * Documentação: https://evo.companygenesis.com.br/manager/
 */

import { evolutionConfig, getEvolutionWebhookUrl } from "@/config/evolution"

export interface EvolutionCreateInstanceParams {
  workspaceId: string
  channelId: string
  webhookUrl: string
}

export interface EvolutionCreateInstanceResponse {
  instanceId: string
  // Outros campos retornados pela Evolution
}

export interface EvolutionQRCodeResponse {
  qrData: string // String do QR Code (pode ser base64 ou texto)
}

export interface EvolutionStatusResponse {
  isConnected: boolean
  status: string // "CONNECTED", "DISCONNECTED", "OPENING", etc.
  raw: any // Dados completos da resposta
}

export interface EvolutionSendMessageParams {
  instanceId: string
  to: string // Telefone em formato internacional (ex: 5511999999999)
  text: string
}

/**
 * Cria uma nova instância/sessão na Evolution
 * 
 * TODO: Ajustar endpoint e payload conforme documentação real
 */
export async function evolutionCreateInstance(
  params: EvolutionCreateInstanceParams
): Promise<EvolutionCreateInstanceResponse> {
  if (!evolutionConfig.baseUrl || !evolutionConfig.apiKey) {
    throw new Error("Configuração Evolution não encontrada. Verifique as variáveis de ambiente.")
  }

  // TODO: Ajustar endpoint conforme documentação real da Evolution
  // Exemplo assumido: POST /instances ou POST /instance/create
  const url = `${evolutionConfig.baseUrl}/instance/create`

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": evolutionConfig.apiKey, // TODO: ajustar header conforme doc
        // ou "Authorization": `Bearer ${evolutionConfig.apiKey}`
      },
      body: JSON.stringify({
        instanceName: `ws-${params.workspaceId}-ch-${params.channelId}`,
        token: evolutionConfig.apiKey, // TODO: ajustar conforme necessário
        qrcode: true, // Gerar QR Code
        webhook: {
          url: params.webhookUrl,
          // TODO: adicionar outros campos de webhook se necessário
        },
        // TODO: adicionar outros campos exigidos pela Evolution
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[Evolution] Erro ao criar instância:", {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
      })
      throw new Error(
        `Erro ao criar instância na Evolution: ${response.status} ${response.statusText}`
      )
    }

    const data = await response.json()
    
    // TODO: Ajustar conforme estrutura real da resposta
    // Assumindo que retorna { instance: { instanceName: "...", ... } } ou { id: "...", ... }
    const instanceId = data.instance?.instanceName || data.instanceName || data.id || data.instanceId

    if (!instanceId) {
      throw new Error("Resposta da Evolution não contém instanceId")
    }

    console.log("[Evolution] Instância criada com sucesso:", instanceId)
    return { instanceId }
  } catch (error) {
    console.error("[Evolution] Erro ao criar instância:", error)
    if (error instanceof Error) {
      throw error
    }
    throw new Error("Erro desconhecido ao criar instância na Evolution")
  }
}

/**
 * Obtém o QR Code da instância
 * 
 * TODO: Ajustar endpoint conforme documentação real
 */
export async function evolutionGetQRCode(
  instanceId: string
): Promise<EvolutionQRCodeResponse> {
  if (!evolutionConfig.baseUrl || !evolutionConfig.apiKey) {
    throw new Error("Configuração Evolution não encontrada")
  }

  // Evolution API v2.1.1: GET /instance/qr-code/{instanceName}
  const encodedInstanceId = encodeURIComponent(instanceId)
  const url = `${evolutionConfig.baseUrl}/instance/qr-code/${encodedInstanceId}`

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "apikey": evolutionConfig.apiKey, // TODO: ajustar header
      },
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[Evolution] Erro ao obter QR Code:", {
        status: response.status,
        error: errorData,
      })
      throw new Error(`Erro ao obter QR Code: ${response.status}`)
    }

    const data = await response.json()
    
    // TODO: Ajustar conforme estrutura real da resposta
    // Pode vir como { qrcode: { base64: "..." } } ou { qr: "..." } ou { code: "..." }
    const qrData = data.qrcode?.base64 || data.qrcode || data.qr || data.code || data.qrcodeData

    if (!qrData) {
      throw new Error("Resposta da Evolution não contém QR Code")
    }

    return { qrData }
  } catch (error) {
    console.error("[Evolution] Erro ao obter QR Code:", error)
    if (error instanceof Error) {
      throw error
    }
    throw new Error("Erro desconhecido ao obter QR Code")
  }
}

/**
 * Verifica o status da instância (conectado/desconectado)
 * 
 * TODO: Ajustar endpoint conforme documentação real
 */
export async function evolutionGetStatus(
  instanceId: string
): Promise<EvolutionStatusResponse> {
  if (!evolutionConfig.baseUrl || !evolutionConfig.apiKey) {
    throw new Error("Configuração Evolution não encontrada")
  }

  // TODO: Ajustar endpoint conforme documentação real
  // Exemplo assumido: GET /instance/{instanceId}/status ou GET /instance/{instanceId}
  const url = `${evolutionConfig.baseUrl}/instance/${instanceId}`

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "apikey": evolutionConfig.apiKey, // TODO: ajustar header
      },
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[Evolution] Erro ao obter status:", {
        status: response.status,
        error: errorData,
      })
      throw new Error(`Erro ao obter status: ${response.status}`)
    }

    const data = await response.json()
    
    // TODO: Ajustar conforme estrutura real da resposta
    // Assumindo que retorna { status: "CONNECTED" | "DISCONNECTED" | "OPENING" }
    const status = data.status || data.state || data.connectionState
    const isConnected = status === "CONNECTED" || status === "open" || data.connected === true

    return {
      isConnected,
      status: status || "UNKNOWN",
      raw: data,
    }
  } catch (error) {
    console.error("[Evolution] Erro ao obter status:", error)
    if (error instanceof Error) {
      throw error
    }
    throw new Error("Erro desconhecido ao obter status")
  }
}

/**
 * Envia uma mensagem de texto via Evolution
 * 
 * TODO: Ajustar endpoint conforme documentação real
 */
export async function evolutionSendMessage(
  params: EvolutionSendMessageParams
): Promise<void> {
  if (!evolutionConfig.baseUrl || !evolutionConfig.apiKey) {
    throw new Error("Configuração Evolution não encontrada")
  }

  // TODO: Ajustar endpoint conforme documentação real
  // Exemplo assumido: POST /message/sendText/{instanceId} ou POST /instance/{instanceId}/send-text
  const url = `${evolutionConfig.baseUrl}/message/sendText/${params.instanceId}`

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": evolutionConfig.apiKey, // TODO: ajustar header
      },
      body: JSON.stringify({
        number: params.to, // TODO: ajustar campo conforme doc
        text: params.text,
        // TODO: adicionar outros campos se necessário
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[Evolution] Erro ao enviar mensagem:", {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
      })
      throw new Error(
        `Erro ao enviar mensagem via Evolution: ${response.status} ${response.statusText}`
      )
    }

    const data = await response.json()
    console.log("[Evolution] Mensagem enviada com sucesso:", data)
  } catch (error) {
    console.error("[Evolution] Erro ao enviar mensagem:", error)
    if (error instanceof Error) {
      throw error
    }
    throw new Error("Erro desconhecido ao enviar mensagem via Evolution")
  }
}

/**
 * Configura o webhook da instância
 * 
 * TODO: Ajustar endpoint conforme documentação real
 */
export async function evolutionSetWebhook(
  instanceId: string,
  webhookUrl: string
): Promise<void> {
  if (!evolutionConfig.baseUrl || !evolutionConfig.apiKey) {
    throw new Error("Configuração Evolution não encontrada")
  }

  // TODO: Ajustar endpoint conforme documentação real
  // Exemplo assumido: PUT /instance/{instanceId}/webhook ou POST /webhook/set
  const url = `${evolutionConfig.baseUrl}/webhook/set/${instanceId}`

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": evolutionConfig.apiKey, // TODO: ajustar header
      },
      body: JSON.stringify({
        url: webhookUrl,
        // TODO: adicionar outros campos se necessário (events, etc)
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[Evolution] Erro ao configurar webhook:", {
        status: response.status,
        error: errorData,
      })
      throw new Error(`Erro ao configurar webhook: ${response.status}`)
    }

    console.log("[Evolution] Webhook configurado com sucesso")
  } catch (error) {
    console.error("[Evolution] Erro ao configurar webhook:", error)
    if (error instanceof Error) {
      throw error
    }
    throw new Error("Erro desconhecido ao configurar webhook")
  }
}

