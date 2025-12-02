/**
 * Client Evolution API v2.1.1
 * 
 * Client HTTP reutilizável para integração com Evolution API self-hosted
 * Documentação: https://doc.evolution-api.com/
 */

import { evolutionConfig } from "@/config/evolution"

/**
 * Classe de erro customizada para erros da Evolution API
 */
export class EvolutionApiError extends Error {
  status: number
  response: any
  endpoint: string
  method: string

  constructor(
    message: string,
    status: number,
    response: any,
    endpoint: string,
    method: string = "GET"
  ) {
    super(message)
    this.name = "EvolutionApiError"
    this.status = status
    this.response = response
    this.endpoint = endpoint
    this.method = method
  }
}

export type EvolutionInstanceStatus = 'connecting' | 'qrcode' | 'connected' | 'disconnected'

export interface EvolutionInstance {
  instanceName: string
  status: EvolutionInstanceStatus
  qrcode?: string
  phoneNumber?: string
}

export interface EvolutionQRCodeResponse {
  qrcodeImageUrl: string
  qrcode?: string
  base64?: string
}

/**
 * Tipo para resposta bruta da Evolution API
 */
export type EvolutionRawQr = {
  status?: number | string
  qrcode?: string
  qrCode?: string
  base64?: string
  qr?: string
  code?: string
  message?: string
  count?: number
  [key: string]: any
}

/**
 * Resposta normalizada do QR Code
 */
export type NormalizedQrResult =
  | { status: "qrcode"; qrCode: string }
  | { status: "connected" }
  | { status: "waiting" }
  | { status: "error"; message: string }

export interface EvolutionWebhookEvent {
  event: string
  instance: string
  data?: any
}

/**
 * Client HTTP base para Evolution API
 */
async function evolutionFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  if (!evolutionConfig.apiUrl || !evolutionConfig.apiKey) {
    throw new Error(
      "Configuração Evolution não encontrada. Verifique EVOLUTION_API_URL e EVOLUTION_API_KEY."
    )
  }

  const method = options.method || "GET"
  const url = `${evolutionConfig.apiUrl}${endpoint}`
  
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    "apikey": evolutionConfig.apiKey,
    ...options.headers,
  }

  console.log(`[Evolution] ${method} ${endpoint}`)

  const response = await fetch(url, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    const errorMessage = errorData.message || errorData.error || response.statusText
    
    console.error(
      `[Evolution API Error] ${method} ${endpoint} - Status: ${response.status} - Response:`,
      JSON.stringify(errorData, null, 2)
    )

    throw new EvolutionApiError(
      `Evolution API Error: ${response.status} ${response.statusText} - ${errorMessage}`,
      response.status,
      errorData,
      endpoint,
      method
    )
  }

  return response
}

/**
 * Cria ou recupera uma instância Evolution para um workspace
 * 
 * @param workspaceId - ID do workspace
 * @param instanceName - Nome da instância (opcional, usa default se não fornecido)
 * @returns Informações da instância incluindo status e QR code se necessário
 */
export async function createOrGetInstance(
  workspaceId: string,
  instanceName?: string
): Promise<EvolutionInstance> {
  const finalInstanceName = instanceName || `${evolutionConfig.defaultSession}_${workspaceId}`

  try {
    // Primeiro, tentar obter status da instância existente
    try {
      const statusResponse = await evolutionFetch(`/instance/fetchInstances`)
      const instances = await statusResponse.json()
      
      // A Evolution pode retornar um array ou objeto único
      let existingInstance = null
      if (Array.isArray(instances)) {
        existingInstance = instances.find(
          (inst: any) => inst.instance?.instanceName === finalInstanceName || inst.instanceName === finalInstanceName
        )
      } else if (instances.instance?.instanceName === finalInstanceName || instances.instanceName === finalInstanceName) {
        existingInstance = instances
      }

      if (existingInstance) {
        const instanceData = existingInstance.instance || existingInstance
        const currentStatus = mapEvolutionStatus(instanceData.state || instanceData.status)
        
        console.log(`[Evolution] Instância ${finalInstanceName} já existe com status: ${currentStatus}`)
        
        return {
          instanceName: finalInstanceName,
          status: currentStatus,
          phoneNumber: instanceData.phoneNumber,
        }
      }
    } catch (error) {
      // Instância não existe, continuar para criar
      if (error instanceof EvolutionApiError && error.status === 404) {
        console.log(`[Evolution] Instância ${finalInstanceName} não encontrada, criando...`)
      } else {
        console.warn(`[Evolution] Erro ao verificar instância existente:`, error)
      }
    }

    // Criar nova instância
    // Na Evolution API v2.1.1, ao criar com qrcode: true, a conexão é iniciada automaticamente
    try {
      const createResponse = await evolutionFetch(`/instance/create`, {
        method: "POST",
        body: JSON.stringify({
          instanceName: finalInstanceName,
          token: evolutionConfig.apiKey,
          qrcode: true,
          integration: "WHATSAPP-BAILEYS",
          webhook: {
            url: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/api/webhooks/evolution`,
            webhook_by_events: true,
            events: ["MESSAGES_UPSERT", "CONNECTION_UPDATE"],
          },
        }),
      })

      const createData = await createResponse.json()
      const instance = createData.instance || createData
      const instanceStatus = mapEvolutionStatus(instance.state || instance.status || "qrcode")

      console.log(`[Evolution] Instância ${finalInstanceName} criada com status: ${instanceStatus}`)

      return {
        instanceName: finalInstanceName,
        status: instanceStatus === "disconnected" ? "qrcode" : instanceStatus,
        qrcode: instance.qrcode?.base64 || instance.qrcode,
        phoneNumber: instance.phoneNumber,
      }
    } catch (createError) {
      // Verificar se é erro 403/409 com "already in use" ou "instance already exists"
      if (createError instanceof EvolutionApiError) {
        const errorStatus = createError.status
        const errorResponse = createError.response || {}
        const errorMessage = String(errorResponse.message || errorResponse.error || createError.message || "").toLowerCase()

        // 403 ou 409 geralmente indica que a instância já existe
        if (
          (errorStatus === 403 || errorStatus === 409) &&
          (errorMessage.includes("already") || errorMessage.includes("exists") || errorMessage.includes("in use"))
        ) {
          console.warn(
            `[Evolution] Instância ${finalInstanceName} já existe (${errorStatus}), obtendo status...`
          )
          
          // Tentar obter status da instância existente
          try {
            const statusInstance = await getInstanceStatus(finalInstanceName)
            
            return {
              instanceName: finalInstanceName,
              status: statusInstance.status,
              phoneNumber: statusInstance.phoneNumber,
            }
          } catch (statusError) {
            console.warn(
              `[Evolution] Não foi possível obter status da instância existente:`,
              statusError
            )
            // Retornar como desconectado se não conseguir obter status
            return {
              instanceName: finalInstanceName,
              status: "disconnected",
            }
          }
        }
      }

      // Para qualquer outro erro, re-lançar
      console.error(`[Evolution] Erro ao criar instância ${finalInstanceName}:`, createError)
      throw createError
    }
  } catch (error) {
    console.error("[Evolution] Erro ao criar/obter instância:", error)
    throw error instanceof Error
      ? error
      : new Error("Erro desconhecido ao criar/obter instância Evolution")
  }
}

/**
 * Obtém o status de uma instância Evolution
 */
export async function getInstanceStatus(
  instanceName: string
): Promise<EvolutionInstance> {
  try {
    const response = await evolutionFetch(`/instance/fetchInstances`)
    const instances = await response.json()
    
    const instance = Array.isArray(instances)
      ? instances.find((inst: any) => inst.instance?.instanceName === instanceName)
      : instances.instance?.instanceName === instanceName
      ? instances
      : null

    if (!instance) {
      return {
        instanceName,
        status: "disconnected",
      }
    }

    const instanceData = instance.instance || instance
    return {
      instanceName,
      status: mapEvolutionStatus(instanceData.state || instanceData.status),
      phoneNumber: instanceData.phoneNumber,
    }
  } catch (error) {
    console.error("[Evolution] Erro ao obter status:", error)
    return {
      instanceName,
      status: "disconnected",
    }
  }
}

/**
 * Obtém o QR Code de uma instância Evolution (versão antiga, mantida para compatibilidade)
 * 
 * @deprecated Use getInstanceQrCodeNormalized em vez disso
 * 
 * Evolution API v2.1.1: GET /instance/qr-code/{instanceName}
 */
export async function getInstanceQrCode(
  instanceName: string
): Promise<EvolutionQRCodeResponse> {
  try {
    // Usar o endpoint correto para QR Code da Evolution v2.1.1
    const encodedInstanceName = encodeURIComponent(instanceName)
    const response = await evolutionFetch(`/instance/qr-code/${encodedInstanceName}`, {
      method: "GET",
    })
    const data = await response.json()

    // Logar resposta crua da Evolution
    console.log(
      "[Evolution] Resposta crua do QR Code:",
      JSON.stringify(data, null, 2)
    )

    // A Evolution pode retornar o QR de diferentes formas
    let qrcode: string | undefined

    if (data.qrcodes && Array.isArray(data.qrcodes) && data.qrcodes.length > 0) {
      qrcode = data.qrcodes[0].code || data.qrcodes[0].qrcode || data.qrcodes[0].base64
    } else {
      qrcode = 
        data.qrcode?.base64 ||
        data.qrcode ||
        data.base64 ||
        data.qr ||
        data.code ||
        data.qrCode ||
        data.qrcodeImageUrl
    }

    if (!qrcode) {
      throw new Error("QR Code não disponível. A instância pode já estar conectada.")
    }

    // Formatar como data URL se for base64
    const qrcodeImageUrl = qrcode.startsWith("data:")
      ? qrcode
      : `data:image/png;base64,${qrcode}`

    return {
      qrcodeImageUrl,
      qrcode,
      base64: qrcode,
    }
  } catch (error) {
    console.error("[Evolution] Erro ao obter QR Code:", error)
    throw error instanceof Error
      ? error
      : new Error("Erro ao obter QR Code da Evolution")
  }
}

/**
 * NOTA: Na Evolution API v2.1.1, a conexão é iniciada automaticamente
 * quando a instância é criada com qrcode: true.
 * Não há necessidade de chamar um endpoint de "connect" separado.
 * 
 * Esta função foi removida pois o endpoint /instance/connect/:instanceName
 * não existe na Evolution API v2.1.1 e gera erro 404.
 */

/**
 * Obtém e normaliza o QR Code de uma instância Evolution
 * Retorna um objeto normalizado com status e qrCode
 * 
 * Evolution API v2.1.1: GET /instance/qr-code/{instanceName}
 */
export async function getInstanceQrCodeNormalized(
  instanceName: string
): Promise<NormalizedQrResult> {
  try {
    // Verificar status primeiro
    const instanceStatus = await getInstanceStatus(instanceName)
    
    if (instanceStatus.status === "connected") {
      console.log(`[Evolution QR] Instância ${instanceName} já está conectada`)
      return { status: "connected" }
    }

    // Buscar QR Code usando o endpoint correto da Evolution v2.1.1
    // Tentar diferentes endpoints possíveis
    const possibleEndpoints = [
      `/instance/qr-code/${encodeURIComponent(instanceName)}`,
      `/instance/${encodeURIComponent(instanceName)}/qr-code`,
      `/instance/qr/${encodeURIComponent(instanceName)}`,
    ]

    let response: Response | null = null
    let data: EvolutionRawQr | null = null
    let usedEndpoint: string | null = null
    let lastError: any = null

    // Tentar cada endpoint possível
    for (const endpoint of possibleEndpoints) {
      try {
        response = await evolutionFetch(endpoint, {
          method: "GET",
        })
        data = await response.json()
        usedEndpoint = endpoint
        console.log(`[Evolution QR] Endpoint ${endpoint} funcionou`)
        break
      } catch (err) {
        lastError = err
        if (err instanceof EvolutionApiError) {
          // Se for 404, tentar próximo endpoint
          if (err.status === 404) {
            console.log(`[Evolution QR] Endpoint ${endpoint} retornou 404, tentando próximo...`)
            continue
          }
          // Se for outro erro (400, 401, 500, etc), tratar especificamente
          console.warn(`[Evolution QR] Endpoint ${endpoint} retornou ${err.status}`)
        }
      }
    }

    // Se nenhum endpoint funcionou
    if (!response || !data) {
      if (lastError instanceof EvolutionApiError) {
        // Se todos os endpoints retornaram 404, significa que o endpoint não existe
        if (lastError.status === 404) {
          console.error(
            `[Evolution QR] Nenhum endpoint de QR Code funcionou para ${instanceName}. Endpoint correto pode não existir.`
          )
          return {
            status: "error",
            message: `Endpoint de QR Code da Evolution retornou 404. Verifique se a instância existe e se a API está corretamente configurada.`
          }
        }

        // Para 400, pode ser que o QR ainda não esteja disponível
        if (lastError.status === 400) {
          const errorMessage = String(lastError.response?.message || lastError.response?.error || "").toLowerCase()
          if (errorMessage.includes("not available") || errorMessage.includes("not ready") || errorMessage.includes("waiting")) {
            console.log(`[Evolution QR] QR Code ainda não disponível (400): ${errorMessage}`)
            
            // Verificar status novamente
            const recheckStatus = await getInstanceStatus(instanceName)
            if (recheckStatus.status === "connected") {
              return { status: "connected" }
            }
            
            return { status: "waiting" }
          }
        }

        // Para outros erros, retornar erro
        console.error(`[Evolution QR] Erro ${lastError.status} ao buscar QR Code:`, lastError.response)
        return {
          status: "error",
          message: `Erro ao buscar QR Code: ${lastError.status} - ${lastError.response?.message || lastError.message}`
        }
      }

      // Erro desconhecido
      console.error("[Evolution QR] Erro desconhecido ao buscar QR Code:", lastError)
      return {
        status: "error",
        message: "Erro desconhecido ao buscar QR Code"
      }
    }

    // Logar resposta crua da Evolution
    console.log(
      `[Evolution QR] Resposta de ${usedEndpoint}:`,
      JSON.stringify(data, null, 2)
    )

    // Verificar se já está conectado (pode estar na resposta)
    const statusStr = String(data.status || "").toUpperCase()
    const messageStr = String(data.message || "").toLowerCase()

    if (
      statusStr === "CONNECTED" ||
      statusStr === "OPEN" ||
      messageStr.includes("already connected") ||
      messageStr.includes("instance is connected") ||
      messageStr.includes("connected successfully")
    ) {
      return { status: "connected" }
    }

    // Se retornou { count: 0 } ou count não existe/é 0, significa que não tem QR ainda
    if (typeof data.count === "number" && data.count === 0) {
      console.log("[Evolution QR] Count é 0, aguardando QR Code...")
      // Verificar status novamente para garantir
      const recheckStatus = await getInstanceStatus(instanceName)
      if (recheckStatus.status === "connected") {
        return { status: "connected" }
      }
      return { status: "waiting" }
    }

    // Tentar extrair QR Code de diferentes campos
    let qrcode: string | undefined

    if (data.qrcodes && Array.isArray(data.qrcodes) && data.qrcodes.length > 0) {
      // Formato: { count: 1, qrcodes: [{ code: "...", base64: "...", ... }] }
      const firstQr = data.qrcodes[0]
      qrcode = firstQr.code || firstQr.qrcode || firstQr.base64 || firstQr.qr || firstQr.qrcodeImageUrl
      
      console.log("[Evolution QR] QR Code encontrado no array qrcodes")
    } else {
      // Tentar outros formatos diretos
      qrcode =
        data.qrcode ||
        data.qrCode ||
        data.base64 ||
        data.qr ||
        data.code ||
        data.qrcodeImageUrl ||
        (data as any).qrcode?.base64 ||
        (data as any).qrcode?.code ||
        (data as any).qrcode?.qrcode
    }

    if (qrcode && qrcode.trim().length > 0) {
      // Formatar como data URL se necessário
      const qrCodeFormatted = qrcode.startsWith("data:")
        ? qrcode
        : qrcode.includes("base64,")
        ? qrcode
        : `data:image/png;base64,${qrcode}`

      const result: NormalizedQrResult = {
        status: "qrcode",
        qrCode: qrCodeFormatted,
      }
      
      console.log(`[Evolution QR] QR Code encontrado! Tamanho: ${qrCodeFormatted.length} chars`)
      return result
    }

    // Se não tem QR e não está conectado, está aguardando
    console.log("[Evolution QR] Nenhum QR Code encontrado na resposta, verificando status...")
    
    // Verificar status uma última vez
    const finalStatus = await getInstanceStatus(instanceName)
    if (finalStatus.status === "connected") {
      return { status: "connected" }
    }
    
    return { status: "waiting" }
  } catch (error) {
    console.error("[Evolution] Erro ao obter QR Code normalizado:", error)
    
    // Em caso de erro, verificar status
    try {
      const status = await getInstanceStatus(instanceName)
      if (status.status === "connected") {
        return { status: "connected" }
      }
    } catch (statusError) {
      console.error("[Evolution] Erro ao verificar status após erro de QR:", statusError)
    }

    // Se for erro de endpoint não encontrado, retornar erro
    if (error instanceof EvolutionApiError && error.status === 404) {
      return {
        status: "error",
        message: `Endpoint de QR Code não encontrado. Verifique a configuração da Evolution API.`
      }
    }

    // Para outros erros, retornar waiting para continuar tentando (mas limitado no frontend)
    return { status: "waiting" }
  }
}

/**
 * Configura o webhook de uma instância
 */
export async function setInstanceWebhook(
  instanceName: string,
  webhookUrl: string,
  events?: string[]
): Promise<void> {
  try {
    await evolutionFetch(`/webhook/set/${instanceName}`, {
      method: "POST",
      body: JSON.stringify({
        url: webhookUrl,
        webhook_by_events: true,
        events: events || [
          "MESSAGES_UPSERT",
          "MESSAGES_UPDATE",
          "MESSAGES_DELETE",
          "SEND_MESSAGE",
          "CONNECTION_UPDATE",
          "CONTACTS_UPDATE",
          "CONTACTS_UPSERT",
          "PRESENCE_UPDATE",
          "CHATS_UPDATE",
          "CHATS_UPSERT",
          "CHATS_DELETE",
          "GROUPS_UPDATE",
          "GROUP_UPDATE",
          "GROUP_PARTICIPANTS_UPDATE",
          "TYPEBOT_START",
          "TYPEBOT_CHANGE_STATUS",
        ],
      }),
    })
  } catch (error) {
    console.error("[Evolution] Erro ao configurar webhook:", error)
    throw error instanceof Error
      ? error
      : new Error("Erro ao configurar webhook da Evolution")
  }
}

/**
 * Envia uma mensagem de texto via Evolution
 */
export async function sendTextMessage(
  instanceName: string,
  to: string,
  text: string
): Promise<void> {
  try {
    await evolutionFetch(`/message/sendText/${instanceName}`, {
      method: "POST",
      body: JSON.stringify({
        number: to,
        textMessage: {
          text,
        },
      }),
    })
  } catch (error) {
    console.error("[Evolution] Erro ao enviar mensagem:", error)
    throw error instanceof Error
      ? error
      : new Error("Erro ao enviar mensagem via Evolution")
  }
}

/**
 * Mapeia o status da Evolution para nosso enum
 */
function mapEvolutionStatus(
  status: string | undefined
): "connected" | "qrcode" | "connecting" | "disconnected" {
  if (!status) return "disconnected"

  const normalized = status.toLowerCase()

  if (normalized.includes("open") || normalized.includes("connected")) {
    return "connected"
  }

  if (normalized.includes("qrcode") || normalized.includes("qr")) {
    return "qrcode"
  }

  if (normalized.includes("connecting") || normalized.includes("opening")) {
    return "connecting"
  }

  return "disconnected"
}

