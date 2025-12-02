import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import {
  aiCreateAppointment,
  aiRescheduleAppointment,
  aiCancelAppointment,
} from "@/modules/calendar/ai-scheduling"

/**
 * POST /api/ai/appointments
 * Cria um novo agendamento pela IA
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const {
      conversationId,
      contactId,
      calendarId,
      title,
      notes,
      start,
      end,
      createdBy,
    } = body

    // Validações básicas
    if (!conversationId || !calendarId || !title || !start || !end) {
      return NextResponse.json(
        { error: "Campos obrigatórios: conversationId, calendarId, title, start, end" },
        { status: 400 }
      )
    }

    const result = await aiCreateAppointment({
      workspaceId,
      conversationId,
      contactId,
      calendarId,
      title,
      notes,
      start: new Date(start),
      end: new Date(end),
      createdBy: createdBy || "ai",
    })

    return NextResponse.json({
      success: true,
      appointment: result,
      message: `Agendamento "${result.title}" criado com sucesso para ${new Date(result.startDate).toLocaleString("pt-BR")}`,
    })
  } catch (error: any) {
    console.error("Erro ao criar agendamento pela IA:", error)
    return NextResponse.json(
      { error: error.message || "Erro ao criar agendamento" },
      { status: 500 }
    )
  }
}

