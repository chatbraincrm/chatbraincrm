import crypto from "crypto"
import { prisma } from "@/lib/prisma"

const SIGNATURE_HEADER = "x-chatbrain-signature"
const TOKEN_HEADER = "x-chatbrain-token"
const TIMESTAMP_HEADER = "x-chatbrain-timestamp"

export type DealsIntakeSecurityResult =
  | { ok: true; workspace: { id: string } }
  | { ok: false; status: number; error: string; errorCode: string }

/**
 * Comparação segura contra timing attacks
 */
function safeCompare(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
  } catch {
    return false
  }
}

/**
 * Gera HMAC SHA256
 */
function createHmacSha256(secret: string, data: string): string {
  return crypto.createHmac("sha256", secret).update(data, "utf8").digest("hex")
}

/**
 * Valida segurança do webhook de entrada de negócios
 */
export async function verifyDealsIntakeSecurity(
  req: Request,
  rawBody: string,
  workspaceId: string | undefined | null,
): Promise<DealsIntakeSecurityResult> {
  if (!workspaceId || typeof workspaceId !== "string" || !workspaceId.trim()) {
    return {
      ok: false,
      status: 400,
      error: "workspaceId é obrigatório no corpo da requisição",
      errorCode: "MISSING_WORKSPACE_ID",
    }
  }

  // Buscar workspace
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true },
  })

  if (!workspace) {
    return {
      ok: false,
      status: 400,
      error: `Workspace ${workspaceId} não encontrado`,
      errorCode: "WORKSPACE_NOT_FOUND",
    }
  }

  // Buscar configuração de segurança
  const config = await prisma.crmDealsIntakeConfig.findUnique({
    where: { workspaceId },
  })

  // Se segurança não está habilitada, permitir acesso
  if (!config || !config.securityEnabled) {
    return {
      ok: true,
      workspace,
    }
  }

  // Obter valores de fallback do .env se não houver configurado
  const defaultToken = process.env.CRM_DEALS_WEBHOOK_DEFAULT_TOKEN
  const defaultSecret = process.env.CRM_DEALS_WEBHOOK_DEFAULT_SECRET

  const securityToken = config.securityToken || defaultToken
  const securitySecret = config.securitySecret || defaultSecret
  const securityMode = config.securityMode || "TOKEN"
  const toleranceSeconds = config.securityToleranceSeconds || 300

  // Validar modo TOKEN
  if (securityMode === "TOKEN") {
    if (!securityToken) {
      return {
        ok: false,
        status: 500,
        error: "Token de segurança não configurado",
        errorCode: "TOKEN_NOT_CONFIGURED",
      }
    }

    const headers = req.headers
    
    // Tentar obter token do header ou query param
    const tokenHeader = headers.get(TOKEN_HEADER)
    let tokenQuery: string | null = null
    try {
      const url = new URL(req.url)
      tokenQuery = url.searchParams.get("token")
    } catch {
      // Se não conseguir parsear URL, ignora query param
    }

    const providedToken = tokenHeader || tokenQuery

    if (!providedToken) {
      return {
        ok: false,
        status: 401,
        error: "Token de autenticação não fornecido",
        errorCode: "INVALID_WEBHOOK_TOKEN",
      }
    }

    // Comparação segura
    if (!safeCompare(providedToken, securityToken)) {
      return {
        ok: false,
        status: 401,
        error: "Token de autenticação inválido",
        errorCode: "INVALID_WEBHOOK_TOKEN",
      }
    }

    return {
      ok: true,
      workspace,
    }
  }

  // Validar modo HMAC_SHA256
  if (securityMode === "HMAC_SHA256") {
    if (!securitySecret) {
      return {
        ok: false,
        status: 500,
        error: "Segredo HMAC não configurado",
        errorCode: "SECRET_NOT_CONFIGURED",
      }
    }

    const headers = req.headers
    const signature = headers.get(SIGNATURE_HEADER)
    const timestamp = headers.get(TIMESTAMP_HEADER)

    // Verificar se headers obrigatórios estão presentes
    if (!signature || !timestamp) {
      return {
        ok: false,
        status: 401,
        error: "Headers de assinatura obrigatórios não fornecidos",
        errorCode: "MISSING_SIGNATURE_HEADERS",
      }
    }

    // Validar timestamp
    const timestampNum = parseInt(timestamp, 10)
    if (isNaN(timestampNum)) {
      return {
        ok: false,
        status: 401,
        error: "Timestamp inválido",
        errorCode: "INVALID_TIMESTAMP",
      }
    }

    // Verificar se timestamp está dentro da tolerância
    const now = Math.floor(Date.now() / 1000) // Unix time em segundos
    const diff = Math.abs(now - timestampNum)

    if (diff > toleranceSeconds) {
      return {
        ok: false,
        status: 401,
        error: `Assinatura expirada. Diferença de ${diff}s excede tolerância de ${toleranceSeconds}s`,
        errorCode: "SIGNATURE_EXPIRED",
      }
    }

    // Calcular assinatura esperada
    const data = `${timestamp}.${rawBody}`
    const expectedSignature = createHmacSha256(securitySecret, data)

    // Comparação segura (case-insensitive para o header, mas comparamos o hex que é sempre lowercase)
    const providedSignatureLower = signature.toLowerCase()
    const expectedSignatureLower = expectedSignature.toLowerCase()

    if (!safeCompare(providedSignatureLower, expectedSignatureLower)) {
      return {
        ok: false,
        status: 401,
        error: "Assinatura HMAC inválida",
        errorCode: "INVALID_SIGNATURE",
      }
    }

    return {
      ok: true,
      workspace,
    }
  }

  // Modo desconhecido
  return {
    ok: false,
    status: 500,
    error: `Modo de segurança desconhecido: ${securityMode}`,
    errorCode: "UNKNOWN_SECURITY_MODE",
  }
}
