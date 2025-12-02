import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { ZApiClient } from "@/lib/zapi-client"
import { processIncomingMessage } from "@/modules/inbox/process-incoming-message"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Interface do payload de mensagem recebida da Z-API
 */
interface ZApiWebhookPayload {
  event: string // "message", "status", etc
  instanceId: string
  data: {
    phone: string // número do cliente (551199999999)
    message?: string | {
      id?: string
      text?: string
      caption?: string
      type?: string // "text", "image", etc
      timestamp?: number // unix
    }
    direction?: string // "in", "out"
    timestamp?: number // unix
  }
}

/**
 * Webhook para receber mensagens da Z-API
 * POST /api/webhooks/zapi
 */
export async function POST(request: NextRequest) {
  try {
    // (Opcional) Validar webhook secret se configurado
    const webhookSecret = process.env.ZAPI_WEBHOOK_SECRET
    if (webhookSecret) {
      const providedSecret = request.headers.get("x-webhook-secret")
      if (providedSecret !== webhookSecret) {
        console.warn("[ZAPI Webhook] Webhook secret inválido")
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    const body = await request.json() as ZApiWebhookPayload
    console.log("[ZAPI webhook] Payload recebido:", body)

    // Por enquanto, assumir um único workspace default
    // Futuramente: mapear instanceId -> workspaceId via tabela ou campos
    const workspace = await prisma.workspace.findFirst({
      orderBy: { createdAt: "asc" },
    })

    if (!workspace) {
      console.error("[ZAPI Webhook] Nenhum workspace encontrado")
      return NextResponse.json({ error: "No workspace found" }, { status: 500 })
    }

    const workspaceId = workspace.id

    // Extrair telefone do payload (suporta body.data.phone ou body.phone para compatibilidade)
    const rawPhone = body?.data?.phone || (body as any).phone || ""
    
    // Normalizar telefone: remover caracteres não numéricos
    const phone = String(rawPhone).replace(/\D/g, "")

    // Validação permissiva: aceita 10-13 dígitos
    if (!phone || phone.length < 10 || phone.length > 13) {
      console.warn("[ZAPI webhook] Telefone inválido:", rawPhone, "normalizado para:", phone)
      return NextResponse.json({ error: "Invalid phone" }, { status: 400 })
    }

    // Normalizar para formato internacional (adiciona 55 se necessário)
    const normalizedPhone = ZApiClient.normalizePhone(phone)
    console.log("[ZAPI webhook] Phone normalizado:", normalizedPhone)

    // Buscar ou criar canal Z-API (garantir que tem provider=ZAPI)
    let channel = await prisma.channel.findFirst({
      where: {
        workspaceId,
        type: "WHATSAPP_UNOFFICIAL",
        provider: "ZAPI",
      },
    })

    if (!channel) {
      // Buscar canal antigo sem provider (retrocompatibilidade)
      channel = await prisma.channel.findFirst({
        where: {
          workspaceId,
          type: "WHATSAPP_UNOFFICIAL",
          provider: null,
        },
      })

      if (channel) {
        // Atualizar canal antigo para ter provider=ZAPI
        await prisma.channel.update({
          where: { id: channel.id },
          data: { provider: "ZAPI" },
        })
      } else {
        // Criar novo canal
        channel = await prisma.channel.create({
          data: {
            workspaceId,
            type: "WHATSAPP_UNOFFICIAL",
            name: "WhatsApp (Z-API)",
            status: "ACTIVE",
            provider: "ZAPI",
          },
        })
        console.log("[ZAPI Webhook] Canal criado:", channel.id)
      }
    }

    // Extrair dados da mensagem
    const messageData = body.data?.message
    const messageText = 
      typeof messageData === "string" 
        ? messageData 
        : messageData?.text || messageData?.caption || "[Mensagem sem texto]"
    
    const timestamp = 
      body.data?.timestamp 
        ? body.data.timestamp
        : typeof messageData === "object" && messageData?.timestamp
        ? messageData.timestamp
        : Date.now() / 1000

    const messageId = typeof messageData === "object" ? messageData?.id : undefined
    const messageType = typeof messageData === "object" ? messageData?.type || "text" : "text"

    // Processar mensagem usando função comum
    await processIncomingMessage({
      provider: "ZAPI",
      workspaceId,
      instanceId: body.instanceId,
      phone: normalizedPhone,
      messageText,
      messageId,
      timestamp: typeof timestamp === "number" ? timestamp : parseInt(String(timestamp)),
      messageType,
    })

    console.log("[ZAPI Webhook] Mensagem processada com sucesso")

    // Retornar 200 OK rapidamente
    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (error) {
    console.error("[ZAPI Webhook] Erro ao processar webhook:", error)
    // Retornar 200 mesmo em caso de erro para não bloquear o webhook
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 200 }
    )
  }
}


