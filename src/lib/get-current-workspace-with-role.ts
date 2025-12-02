import "server-only"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getSession } from "@/lib/get-session"
import type { WorkspaceRole } from "@prisma/client"

export interface CurrentWorkspaceWithRole {
  workspace: {
    id: string
    name: string
    slug: string
    status: string
    createdAt: Date
    updatedAt: Date
  }
  role: WorkspaceRole
  workspaceUserId: string
}

/**
 * Busca o workspace atual junto com o role do usuário neste workspace
 * Retorna null se não houver workspace ou usuário não for membro
 */
export async function getCurrentWorkspaceWithRole(): Promise<CurrentWorkspaceWithRole | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    console.log("[getCurrentWorkspaceWithRole] Usuário não autenticado")
    return null
  }

  try {
    const workspaceId = await getCurrentWorkspaceId()
    console.log("[getCurrentWorkspaceWithRole] Buscando workspace:", workspaceId, "para usuário:", session.user.id)

    const workspaceUser = await prisma.workspaceUser.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
      },
      include: {
        workspace: true,
      },
    })

    if (!workspaceUser) {
      console.warn("[getCurrentWorkspaceWithRole] WorkspaceUser não encontrado")
      return null
    }

    console.log("[getCurrentWorkspaceWithRole] Workspace encontrado:", workspaceUser.workspace.name, "role:", workspaceUser.role)

    return {
      workspace: {
        id: workspaceUser.workspace.id,
        name: workspaceUser.workspace.name,
        slug: workspaceUser.workspace.slug,
        status: workspaceUser.workspace.status,
        createdAt: workspaceUser.workspace.createdAt,
        updatedAt: workspaceUser.workspace.updatedAt,
      },
      role: workspaceUser.role,
      workspaceUserId: workspaceUser.id,
    }
  } catch (error) {
    console.error("[getCurrentWorkspaceWithRole] Erro:", error)
    return null
  }
}

