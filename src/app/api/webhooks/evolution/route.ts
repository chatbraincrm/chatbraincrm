import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { evolutionConfig } from "@/config/evolution"
import { processIncomingMessage } from "@/modules/inbox/process-incoming-message"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Interface do payload de mensagem recebida da Evolution
 * TODO: Ajustar conforme estrutura real da Evolution
 */
interface EvolutionWebhookPayload {
  event: string // "message", "status", etc
  instance?: string // Nome da instância
  instanceId?: string // ID da instância
  data?: {
    key?: {
      remoteJid?: string // Telefone (ex: 5511999999999@s.whatsapp.net)
      id?: string // ID da mensagem
    }
    message?: {
      conversation?: string // Texto da mensagem
      extendedTextMessage?: {
        text?: string
      }
    }
    messageType?: string
    timestamp?: number // Unix timestamp
    from?: string // Telefone do remetente
    to?: string // Telefone do destinatário
  }
  // Outros campos possíveis conforme documentação
}

/**
 * Webhook para receber mensagens da Evolution
 * POST /api/webhooks/evolution
 */
export async function POST(request: NextRequest) {
  try {
    // Validar webhook secret se configurado
    if (evolutionConfig.webhookSecret) {
      const providedSecret = request.headers.get("x-webhook-secret") ||
                            request.headers.get("authorization")?.replace("Bearer ", "")
      
      if (providedSecret !== evolutionConfig.webhookSecret) {
        console.warn("[Evolution Webhook] Webhook secret inválido")
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    const body = await request.json() as EvolutionWebhookPayload
    console.log("[Evolution webhook] Payload recebido:", JSON.stringify(body, null, 2))

    // Extrair instanceName
    const instanceName = body.instance || body.instanceName || ""
    if (!instanceName) {
      console.warn("[Evolution Webhook] InstanceName não encontrado no payload")
      return NextResponse.json({ error: "instanceName não encontrado" }, { status: 400 })
    }

    // Buscar workspace pelo instanceName
    const whatsappInstance = await prisma.whatsappInstance.findFirst({
      where: {
        instanceName,
        provider: "evolution",
      },
      include: {
        workspace: true,
      },
    })

    if (!whatsappInstance) {
      console.warn(`[Evolution Webhook] Instância não encontrada para instanceName: ${instanceName}`)
      // Retornar 200 para não derrubar a Evolution, mas logar
      return NextResponse.json({ ok: true, warning: "Instância não encontrada" }, { status: 200 })
    }

    const workspaceId = whatsappInstance.workspaceId

    // Logar webhook recebido
    let webhookLogId: string | null = null
    try {
      const log = await prisma.crmWebhookLog.create({
        data: {
          workspaceId,
          endpoint: "evolution_webhook",
          method: "POST",
          statusCode: 200,
          success: true,
        },
      })
      webhookLogId = log.id
    } catch (logError) {
      console.error("[Evolution Webhook] Erro ao criar log:", logError)
    }

    // Processar apenas eventos de mensagem
    const eventName = body.event || body.eventName || body.data?.event || ""
    
    // Evolution v2.1.1 envia eventos como "MESSAGES_UPSERT", "CONNECTION_UPDATE", etc.
    if (!eventName.includes("MESSAGES") && eventName !== "message" && eventName !== "messages.upsert") {
      console.log(`[Evolution Webhook] Evento ignorado: ${eventName}`)
      return NextResponse.json({ ok: true }, { status: 200 })
    }

    // Extrair dados da mensagem (Evolution v2.1.1 estrutura)
    const data = body.data || body
    
    // Para MESSAGES_UPSERT, a estrutura é diferente
    let messageData = null
    if (eventName === "MESSAGES_UPSERT" && Array.isArray(data.messages)) {
      messageData = data.messages[0] // Pegar primeira mensagem
    } else if (data.message) {
      messageData = data.message
    } else {
      messageData = data
    }

    // Extrair telefone (pode vir em vários formatos)
    let phone = 
      messageData?.key?.remoteJid?.replace("@s.whatsapp.net", "")?.replace("@c.us", "") ||
      messageData?.from?.replace("@s.whatsapp.net", "")?.replace("@c.us", "") ||
      data.from?.replace("@s.whatsapp.net", "")?.replace("@c.us", "") ||
      ""
    
    // Remover caracteres não numéricos
    phone = phone.replace(/\D/g, "")

    if (!phone || phone.length < 10) {
      console.warn("[Evolution Webhook] Telefone inválido:", phone)
      return NextResponse.json({ error: "Telefone inválido" }, { status: 400 })
    }

    // Extrair texto da mensagem (Evolution v2.1.1)
    const messageText = 
      messageData?.message?.conversation ||
      messageData?.message?.extendedTextMessage?.text ||
      messageData?.message?.extendedTextMessage?.textMessage ||
      messageData?.messageText?.text ||
      messageData?.text ||
      data.message?.conversation ||
      data.text ||
      ""

    if (!messageText) {
      console.log("[Evolution Webhook] Mensagem sem texto, ignorando")
      return NextResponse.json({ ok: true }, { status: 200 })
    }

    // Extrair timestamp
    const timestamp = 
      messageData?.messageTimestamp ||
      messageData?.timestamp ||
      data.timestamp || 
      data.messageTimestamp ||
      Date.now() / 1000

    // Extrair messageId
    const messageId = 
      messageData?.key?.id ||
      messageData?.messageId ||
      data.key?.id ||
      data.messageId ||
      data.id

    // Processar mensagem usando função comum
    try {
      await processIncomingMessage({
        provider: "EVOLUTION",
        workspaceId,
        instanceId: instanceName, // Usar instanceName como instanceId
        phone,
        messageText,
        messageId,
        timestamp: typeof timestamp === "number" ? timestamp : parseInt(String(timestamp)),
        messageType: data.messageType || "text",
      })

      console.log("[Evolution Webhook] Mensagem processada com sucesso")

      // Atualizar log como sucesso
      if (webhookLogId) {
        await prisma.crmWebhookLog.update({
          where: { id: webhookLogId },
          data: { success: true },
        })
      }

      // Retornar 200 OK rapidamente
      return NextResponse.json({ ok: true }, { status: 200 })
    } catch (processError) {
      console.error("[Evolution Webhook] Erro ao processar mensagem:", processError)
      
      // Atualizar log como erro
      if (webhookLogId) {
        await prisma.crmWebhookLog.update({
          where: { id: webhookLogId },
          data: {
            success: false,
            errorMessage: processError instanceof Error ? processError.message : "Erro desconhecido",
          },
        })
      }

      // Retornar 200 mesmo em caso de erro para não bloquear o webhook
      return NextResponse.json({ ok: true, error: "Erro ao processar" }, { status: 200 })
    }
  } catch (error) {
    console.error("[Evolution Webhook] Erro ao processar webhook:", error)
    // Retornar 200 mesmo em caso de erro para não bloquear o webhook
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 200 }
    )
  }
}

