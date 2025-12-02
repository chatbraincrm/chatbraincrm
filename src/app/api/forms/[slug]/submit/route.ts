import { NextRequest, NextResponse } from "next/server"
import { createLeadFromForm } from "@/modules/crm/lead-form-actions"
import { getLeadFormBySlug } from "@/modules/crm/lead-form-actions"
import { prisma } from "@/lib/prisma"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params

    // Buscar formulário
    const form = await getLeadFormBySlug(slug)

    if (!form) {
      return NextResponse.json(
        { ok: false, error: "FORM_NOT_FOUND" },
        { status: 404 }
      )
    }

    if (!form.active) {
      return NextResponse.json(
        { ok: false, error: "FORM_DISABLED" },
        { status: 403 }
      )
    }

    // Parse body (pode ser JSON ou form-urlencoded)
    let body: any
    const contentType = req.headers.get("content-type") || ""

    if (contentType.includes("application/json")) {
      body = await req.json()
    } else {
      const formData = await req.formData()
      body = Object.fromEntries(formData.entries())
    }

    // Validar campos obrigatórios
    const fullName = body.fullName || body.full_name || body.name
    if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
      return NextResponse.json(
        { ok: false, error: "FULL_NAME_REQUIRED" },
        { status: 400 }
      )
    }

    // Validar email se fornecido
    const email = body.email?.trim() || null
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        return NextResponse.json(
          { ok: false, error: "INVALID_EMAIL" },
          { status: 400 }
        )
      }
    }

    // Validar message (limitar tamanho)
    const message = body.message || body.description || null
    if (message && message.length > 2000) {
      return NextResponse.json(
        { ok: false, error: "MESSAGE_TOO_LONG" },
        { status: 400 }
      )
    }

    // Extrair UTM params da query string
    const url = new URL(req.url)
    const utms = {
      utm_source: url.searchParams.get("utm_source") || undefined,
      utm_medium: url.searchParams.get("utm_medium") || undefined,
      utm_campaign: url.searchParams.get("utm_campaign") || undefined,
      utm_term: url.searchParams.get("utm_term") || undefined,
      utm_content: url.searchParams.get("utm_content") || undefined,
    }

    console.log("[Form Submit] Processando submissão:", {
      formId: form.id,
      formSlug: form.slug,
      workspaceId: form.workspaceId,
      fullName: fullName.trim(),
    })

    // Criar lead e deal
    const { leadId, dealId } = await createLeadFromForm({
      formId: form.id,
      fullName: fullName.trim(),
      email: email || undefined,
      phone: body.phone?.trim() || undefined,
      message: message?.trim() || undefined,
      utms,
    })

    console.log("[Form Submit] Lead e Deal criados:", { leadId, dealId })

    return NextResponse.json({
      ok: true,
      leadId,
      dealId,
      redirectUrl: form.redirectUrl || null,
    })
  } catch (error: any) {
    console.error("Erro ao processar submissão de formulário:", error)
    return NextResponse.json(
      { ok: false, error: "INTERNAL_ERROR", message: error.message },
      { status: 500 }
    )
  }
}

