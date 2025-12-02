import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import {
  aiRescheduleAppointment,
  aiCancelAppointment,
} from "@/modules/calendar/ai-scheduling"

/**
 * PATCH /api/ai/appointments/:id
 * Remarca um agendamento pela IA
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id: appointmentId } = await params
    const body = await request.json()
    const { newStart, newEnd, reason, updatedBy } = body

    // Validações básicas
    if (!newStart || !newEnd) {
      return NextResponse.json(
        { error: "Campos obrigatórios: newStart, newEnd" },
        { status: 400 }
      )
    }

    const result = await aiRescheduleAppointment({
      workspaceId,
      appointmentId,
      newStart: new Date(newStart),
      newEnd: new Date(newEnd),
      reason,
      updatedBy: updatedBy || "ai",
    })

    return NextResponse.json({
      success: true,
      appointment: result,
      message: `Agendamento "${result.title}" remarcado para ${new Date(result.startDate).toLocaleString("pt-BR")}`,
    })
  } catch (error: any) {
    console.error("Erro ao remarcar agendamento pela IA:", error)
    return NextResponse.json(
      { error: error.message || "Erro ao remarcar agendamento" },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/ai/appointments/:id
 * Cancela um agendamento pela IA
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id: appointmentId } = await params
    const body = await request.json().catch(() => ({}))
    const { reason, updatedBy } = body

    const result = await aiCancelAppointment({
      workspaceId,
      appointmentId,
      reason,
      updatedBy: updatedBy || "ai",
    })

    return NextResponse.json({
      success: true,
      appointment: result,
      message: `Agendamento "${result.title}" cancelado com sucesso`,
    })
  } catch (error: any) {
    console.error("Erro ao cancelar agendamento pela IA:", error)
    return NextResponse.json(
      { error: error.message || "Erro ao cancelar agendamento" },
      { status: 500 }
    )
  }
}

