import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { prisma } from "@/lib/prisma"
import { getInstanceQrCodeNormalized, getInstanceStatus, EvolutionApiError } from "@/lib/evolution"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * GET /api/evolution/qr?instanceName=...
 * 
 * Obtém o QR Code da instância Evolution do workspace atual
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const workspaceId = await getCurrentWorkspaceId()
    if (!workspaceId) {
      return NextResponse.json(
        { error: "Workspace não encontrado" },
        { status: 400 }
      )
    }

    const { searchParams } = new URL(request.url)
    let instanceName = searchParams.get("instanceName")

    // Validar instanceName
    if (!instanceName) {
      // Se não fornecido, buscar do banco
      const whatsappInstance = await prisma.whatsappInstance.findUnique({
        where: { workspaceId },
      })

      if (!whatsappInstance) {
        return NextResponse.json(
          { status: "error", message: "Instância Evolution não encontrada. Crie uma sessão primeiro." },
          { status: 404 }
        )
      }

      instanceName = whatsappInstance.instanceName
    }

    try {
      // Obter status da instância primeiro
      const instanceStatus = await getInstanceStatus(instanceName)

      // Se já estiver conectado, retornar imediatamente
      if (instanceStatus.status === "connected") {
        // Atualizar no banco
        await prisma.whatsappInstance.updateMany({
          where: {
            workspaceId,
            instanceName,
          },
          data: {
            status: "connected",
            phoneNumber: instanceStatus.phoneNumber || null,
          },
        })

        const result = {
          status: "connected" as const,
          qrCode: null,
        }
        console.log("[Evolution QR] Result normalizado:", result)
        return NextResponse.json(result)
      }

      // Obter QR Code normalizado da Evolution
      const qrResult = await getInstanceQrCodeNormalized(instanceName)

      // Logar resultado normalizado
      console.log("[Evolution QR] Result normalizado:", qrResult)

      // Atualizar banco conforme resultado
      if (qrResult.status === "connected") {
        const instanceStatus = await getInstanceStatus(instanceName)
        await prisma.whatsappInstance.updateMany({
          where: {
            workspaceId,
            instanceName,
          },
          data: {
            status: "connected",
            phoneNumber: instanceStatus.phoneNumber || null,
          },
        })

        return NextResponse.json({
          status: "connected",
          qrCode: null,
        })
      }

      if (qrResult.status === "qrcode" && qrResult.qrCode) {
        // Atualizar no banco
        await prisma.whatsappInstance.updateMany({
          where: {
            workspaceId,
            instanceName,
          },
          data: {
            status: "qrcode",
            lastQrCode: qrResult.qrCode,
            lastQrExpiresAt: new Date(Date.now() + 60 * 1000), // Expira em 1 minuto
          },
        })

        return NextResponse.json({
          status: "qrcode",
          qrCode: qrResult.qrCode,
        })
      }

      if (qrResult.status === "error") {
        return NextResponse.json(
          {
            status: "error",
            message: qrResult.message,
          },
          { status: 500 }
        )
      }

      // Se está waiting, retornar waiting para o front continuar tentando
      return NextResponse.json({
        status: "waiting",
        qrCode: null,
      })
    } catch (error) {
      console.error("[Evolution QR] Erro ao obter QR:", error)
      
      // Se for EvolutionApiError, tratar especificamente
      if (error instanceof EvolutionApiError) {
        // Se for 404, pode ser que o endpoint não existe
        if (error.status === 404) {
          return NextResponse.json(
            {
              status: "error",
              message: "Endpoint de QR Code da Evolution retornou 404. Verifique se a instância existe e se a API está corretamente configurada.",
            },
            { status: 404 }
          )
        }
        
        // Para outros erros da Evolution, retornar status correspondente
        return NextResponse.json(
          {
            status: "error",
            message: error.message || "Erro ao obter QR Code da Evolution API",
            details: error.response,
          },
          { status: error.status >= 400 && error.status < 600 ? error.status : 500 }
        )
      }
      
      return NextResponse.json(
        {
          status: "error",
          message: error instanceof Error ? error.message : "Erro ao obter QR Code",
        },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("[Evolution QR] Erro geral:", error)
    
    // Se for EvolutionApiError, tratar especificamente
    if (error instanceof EvolutionApiError) {
      return NextResponse.json(
        {
          status: "error",
          message: error.message || "Erro ao obter QR Code da Evolution API",
          details: error.response,
        },
        { status: error.status >= 400 && error.status < 600 ? error.status : 500 }
      )
    }
    
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Erro ao obter QR Code",
      },
      { status: 500 }
    )
  }
}

