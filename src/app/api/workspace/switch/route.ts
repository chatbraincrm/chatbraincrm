import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { prisma } from "@/lib/prisma"
import { cookies } from "next/headers"

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
  }

  const { workspaceId } = await request.json()

  if (!workspaceId) {
    return NextResponse.json(
      { error: "workspaceId é obrigatório" },
      { status: 400 }
    )
  }

  // Validar se o usuário tem acesso a este workspace
  const workspaceUser = await prisma.workspaceUser.findFirst({
    where: {
      userId: session.user.id,
      workspaceId,
    },
  })

  if (!workspaceUser) {
    return NextResponse.json(
      { error: "Acesso negado a este workspace" },
      { status: 403 }
    )
  }

  // Salvar no cookie
  const cookieStore = await cookies()
  cookieStore.set("currentWorkspaceId", workspaceId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 dias
  })

  return NextResponse.json({ success: true })
}

