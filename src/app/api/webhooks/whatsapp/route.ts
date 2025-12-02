import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { processIncomingMessage } from "@/modules/inbox/process-incoming-message"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Interface do payload de mensagem recebida do whatsapp-gateway
 * Conforme especificação do gateway
 */
interface WhatsappGatewayWebhookPayload {
  instanceId: string
  from: string // telefone origem (ex: 5511999999999)
  to: string // telefone destino (ex: 5511888888888)
  type: "text" | "image" | "audio" | "video" | "document" | string
  text?: string // conteúdo da mensagem (se tipo for text)
  timestamp?: string // ISO string (ex: "2025-11-27T14:30:00.000Z")
  raw?: any // payload completo opcional
}

/**
 * Webhook para receber mensagens do whatsapp-gateway
 * POST /api/webhooks/whatsapp
 * 
 * Headers:
 *   X-Webhook-Secret: <WHATSAPP_WEBHOOK_SECRET>
 * 
 * Body JSON:
 *   {
 *     "instanceId": "string",
 *     "from": "5511999999999",
 *     "to": "5511888888888",
 *     "type": "text",
 *     "text": "conteúdo da mensagem",
 *     "timestamp": "2025-11-27T14:30:00.000Z",
 *     "raw": { ... }
 *   }
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Validar webhook secret
    const webhookSecret = process.env.WHATSAPP_WEBHOOK_SECRET
    if (webhookSecret) {
      // Verificar header X-Webhook-Secret (case-sensitive conforme especificação)
      const providedSecret = request.headers.get("X-Webhook-Secret")
      
      if (!providedSecret || providedSecret !== webhookSecret) {
        console.warn("[WhatsApp Gateway Webhook] Webhook secret inválido ou ausente")
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    // 2. Ler JSON do body
    const body = await request.json() as WhatsappGatewayWebhookPayload
    console.log("[WhatsApp Gateway Webhook] Payload recebido:", {
      instanceId: body.instanceId,
      from: body.from,
      to: body.to,
      type: body.type,
      hasText: !!body.text,
      timestamp: body.timestamp,
    })

    // Validar campos obrigatórios
    if (!body.instanceId) {
      console.warn("[WhatsApp Gateway Webhook] instanceId não encontrado no payload")
      return NextResponse.json({ error: "instanceId não encontrado" }, { status: 400 })
    }

    if (!body.from) {
      console.warn("[WhatsApp Gateway Webhook] Campo 'from' não encontrado no payload")
      return NextResponse.json({ error: "Campo 'from' não encontrado" }, { status: 400 })
    }

    // 3. Encontrar WhatsappInstance pelo instanceId
    const whatsappInstance = await prisma.whatsappInstance.findFirst({
      where: {
        instanceId: body.instanceId,
      },
      include: {
        workspace: true,
      },
    })

    if (!whatsappInstance) {
      console.warn(
        `[WhatsApp Gateway Webhook] Instância não encontrada para instanceId: ${body.instanceId}. ` +
        `Retornando 200 para evitar retentativas infinitas.`
      )
      // Retornar 200 mesmo assim para não ficar re-tentando infinito
      return NextResponse.json({ ok: true, warning: "Instância não encontrada" }, { status: 200 })
    }

    // 4. Obter workspaceId da instância
    const workspaceId = whatsappInstance.workspaceId
    console.log(`[WhatsApp Gateway Webhook] Workspace encontrado: ${workspaceId}`)

    // 5. Processar apenas mensagens de texto por enquanto
    if (body.type !== "text" || !body.text) {
      console.log(
        `[WhatsApp Gateway Webhook] Mensagem não é texto ou não tem texto, ignorando. ` +
        `Tipo: ${body.type}, hasText: ${!!body.text}`
      )
      return NextResponse.json({ ok: true }, { status: 200 })
    }

    // Normalizar telefone do remetente
    let phone = body.from || ""
    // Remover caracteres não numéricos
    phone = phone.replace(/\D/g, "")

    if (!phone || phone.length < 10) {
      console.warn(`[WhatsApp Gateway Webhook] Telefone inválido: ${body.from} (normalizado: ${phone})`)
      return NextResponse.json({ error: "Telefone inválido" }, { status: 400 })
    }

    // Converter timestamp para número (Unix timestamp em segundos)
    let timestamp: number | undefined
    if (body.timestamp) {
      const date = new Date(body.timestamp)
      if (!isNaN(date.getTime())) {
        timestamp = Math.floor(date.getTime() / 1000) // converter para Unix timestamp
      } else {
        console.warn(`[WhatsApp Gateway Webhook] Timestamp inválido: ${body.timestamp}`)
      }
    }

    // 6. Processar mensagem usando função comum do módulo inbox
    // Esta função cuida de:
    // - Encontrar ou criar Contact
    // - Encontrar ou criar Conversation
    // - Criar Message com direction: "INCOMING"
    await processIncomingMessage({
      provider: "WHATSAPP_GATEWAY", // Provider específico para whatsapp-gateway
      workspaceId,
      instanceId: body.instanceId,
      phone,
      messageText: body.text,
      messageId: body.raw?.id || body.raw?.messageId || undefined,
      timestamp: timestamp || Math.floor(Date.now() / 1000),
      messageType: body.type || "text",
    })

    console.log(`[WhatsApp Gateway Webhook] Mensagem processada com sucesso para workspace ${workspaceId}`)

    // 7. Retornar 200 JSON { ok: true }
    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (error) {
    console.error("[WhatsApp Gateway Webhook] Erro ao processar webhook:", error)
    // Retornar 200 mesmo em caso de erro para não bloquear o webhook
    // O gateway pode reenviar se necessário, mas não queremos derrubar o serviço
    return NextResponse.json(
      { ok: true, error: "Internal server error" },
      { status: 200 }
    )
  }
}

