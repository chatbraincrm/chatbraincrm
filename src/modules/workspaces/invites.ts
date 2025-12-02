"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { setCurrentWorkspace } from "@/lib/workspace-actions"
import type { WorkspaceInvite, WorkspaceRole } from "@prisma/client"

export interface WorkspaceInviteWithWorkspace extends WorkspaceInvite {
  workspace: {
    id: string
    name: string
    slug: string
  }
}

export enum InviteError {
  NOT_FOUND = "NOT_FOUND",
  ALREADY_ACCEPTED = "ALREADY_ACCEPTED",
  ALREADY_CANCELLED = "ALREADY_CANCELLED",
  EXPIRED = "EXPIRED",
  EMAIL_MISMATCH = "EMAIL_MISMATCH",
  NOT_AUTHENTICATED = "NOT_AUTHENTICATED",
}

export interface InviteResult {
  ok: boolean
  error?: InviteError
  invite?: WorkspaceInviteWithWorkspace
  message?: string
}

/**
 * Busca um convite pelo token
 */
export async function getWorkspaceInviteByToken(
  token: string
): Promise<InviteResult> {
  try {
    const invite = await prisma.workspaceInvite.findUnique({
      where: { token },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    })

    if (!invite) {
      return {
        ok: false,
        error: InviteError.NOT_FOUND,
        message: "Este link de convite é inválido ou foi digitado incorretamente.",
      }
    }

    // Verificar se já foi aceito
    if (invite.status === "ACCEPTED") {
      return {
        ok: false,
        error: InviteError.ALREADY_ACCEPTED,
        message: "Este convite já foi utilizado.",
      }
    }

    // Verificar se foi cancelado
    if (invite.status === "CANCELLED") {
      return {
        ok: false,
        error: InviteError.ALREADY_CANCELLED,
        message: "Este convite foi cancelado pelo administrador.",
      }
    }

    // Verificar se expirou
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      // Marcar como expirado se ainda não estiver
      if (invite.status !== "EXPIRED") {
        await prisma.workspaceInvite.update({
          where: { id: invite.id },
          data: { status: "EXPIRED" },
        })
      }
      return {
        ok: false,
        error: InviteError.EXPIRED,
        message: `Este convite expirou em ${invite.expiresAt.toLocaleDateString("pt-BR")}.`,
      }
    }

    // Verificar se está pendente
    if (invite.status !== "PENDING") {
      return {
        ok: false,
        error: InviteError.ALREADY_ACCEPTED,
        message: "Este convite já foi processado.",
      }
    }

    return {
      ok: true,
      invite: invite as WorkspaceInviteWithWorkspace,
    }
  } catch (error) {
    console.error("[getWorkspaceInviteByToken] Erro:", error)
    return {
      ok: false,
      error: InviteError.NOT_FOUND,
      message: "Erro ao buscar convite. Tente novamente.",
    }
  }
}

/**
 * Aceita um convite de workspace
 */
export async function acceptWorkspaceInvite(
  token: string
): Promise<InviteResult> {
  const session = await getSession()
  if (!session?.user?.id || !session?.user?.email) {
    return {
      ok: false,
      error: InviteError.NOT_AUTHENTICATED,
      message: "Você precisa estar logado para aceitar este convite.",
    }
  }

  // Buscar convite
  const inviteResult = await getWorkspaceInviteByToken(token)
  if (!inviteResult.ok || !inviteResult.invite) {
    return inviteResult
  }

  const invite = inviteResult.invite

  // Validar email
  if (invite.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return {
      ok: false,
      error: InviteError.EMAIL_MISMATCH,
      message: `Este convite foi enviado para o e-mail ${invite.email}, mas você está logado como ${session.user.email}.`,
      invite,
    }
  }

  try {
    // Verificar se já é membro do workspace
    const existingMembership = await prisma.workspaceUser.findFirst({
      where: {
        userId: session.user.id,
        workspaceId: invite.workspaceId,
      },
    })

    if (existingMembership) {
      // Se já é membro, apenas marcar convite como aceito
      await prisma.workspaceInvite.update({
        where: { id: invite.id },
        data: {
          status: "ACCEPTED",
          acceptedById: session.user.id,
        },
      })

      // Atualizar role apenas se o convite tiver role maior (hierarquia)
      const ROLE_HIERARCHY: Record<WorkspaceRole, number> = {
        OWNER: 4,
        ADMIN: 3,
        MEMBER: 2,
        VIEWER: 1,
      }

      const currentRoleLevel = ROLE_HIERARCHY[existingMembership.role] || 0
      const inviteRoleLevel = ROLE_HIERARCHY[invite.role] || 0

      if (inviteRoleLevel > currentRoleLevel) {
        await prisma.workspaceUser.update({
          where: { id: existingMembership.id },
          data: { role: invite.role },
        })
      }

      // Definir workspace como atual
      await setCurrentWorkspace(invite.workspaceId)

      return {
        ok: true,
        invite,
        message: `Você já é membro deste workspace. Role atualizado para ${invite.role}.`,
      }
    }

    // Criar WorkspaceUser
    await prisma.workspaceUser.create({
      data: {
        userId: session.user.id,
        workspaceId: invite.workspaceId,
        role: invite.role,
      },
    })

    // Marcar convite como aceito
    await prisma.workspaceInvite.update({
      where: { id: invite.id },
      data: {
        status: "ACCEPTED",
        acceptedById: session.user.id,
      },
    })

    // Definir workspace como atual
    await setCurrentWorkspace(invite.workspaceId)

    return {
      ok: true,
      invite,
      message: `Você entrou no workspace ${invite.workspace.name} como ${invite.role}.`,
    }
  } catch (error) {
    console.error("[acceptWorkspaceInvite] Erro:", error)
    return {
      ok: false,
      error: InviteError.NOT_FOUND,
      message: "Erro ao aceitar convite. Tente novamente.",
    }
  }
}

