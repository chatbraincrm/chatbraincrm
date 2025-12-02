"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getSession } from "@/lib/get-session"
import type { WorkspaceRole } from "@prisma/client"

export interface WorkspaceMember {
  id: string
  userId: string
  name: string
  email: string
  role: WorkspaceRole
  createdAt: Date
}

export interface WorkspaceInviteItem {
  id: string
  email: string
  role: WorkspaceRole
  status: string
  token: string
  expiresAt: Date | null
  createdAt: Date
}

/**
 * Busca todos os membros do workspace atual
 */
export async function getWorkspaceMembers(): Promise<WorkspaceMember[]> {
  const workspaceId = await getCurrentWorkspaceId()

  const workspaceUsers = await prisma.workspaceUser.findMany({
    where: {
      workspaceId,
    },
    include: {
      user: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  })

  return workspaceUsers.map((wu) => ({
    id: wu.id,
    userId: wu.userId,
    name: wu.user.name,
    email: wu.user.email,
    role: wu.role,
    createdAt: wu.createdAt,
  }))
}

/**
 * Busca convites pendentes do workspace atual
 */
export async function getWorkspaceInvites(): Promise<WorkspaceInviteItem[]> {
  const workspaceId = await getCurrentWorkspaceId()

  const now = new Date()

  const invites = await prisma.workspaceInvite.findMany({
    where: {
      workspaceId,
      status: "PENDING",
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
    orderBy: {
      createdAt: "desc",
    },
  })

  return invites.map((invite) => ({
    id: invite.id,
    email: invite.email,
    role: invite.role,
    status: invite.status,
    token: invite.token,
    expiresAt: invite.expiresAt,
    createdAt: invite.createdAt,
  }))
}

/**
 * Busca o role do usuário atual no workspace atual
 */
export async function getCurrentUserWorkspaceRole(): Promise<WorkspaceRole | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    return null
  }

  const workspaceId = await getCurrentWorkspaceId()

  const workspaceUser = await prisma.workspaceUser.findFirst({
    where: {
      userId: session.user.id,
      workspaceId,
    },
  })

  return workspaceUser?.role || null
}

