"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getSession } from "@/lib/get-session"
import { requireWorkspaceRole } from "./workspace-permissions"
import { setCurrentWorkspace } from "./workspace-actions"
import { randomBytes } from "crypto"
import type { WorkspaceRole } from "@prisma/client"

export interface InviteToWorkspaceParams {
  email: string
  role: WorkspaceRole
}

export interface InviteToWorkspaceResult {
  success: boolean
  message: string
  inviteUrl?: string
}

/**
 * Convidar um usuário para o workspace atual
 */
export async function inviteToWorkspace(
  params: InviteToWorkspaceParams
): Promise<InviteToWorkspaceResult> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()

  // Buscar role do usuário atual para validações específicas
  const currentUserRole = await prisma.workspaceUser.findFirst({
    where: {
      userId: session.user.id,
      workspaceId,
    },
  })

  // ADMIN não pode convidar como OWNER
  if (params.role === "OWNER" && currentUserRole?.role !== "OWNER") {
    throw new Error("Apenas OWNER pode convidar usuários como OWNER")
  }

  // Validar email
  const email = params.email.trim().toLowerCase()
  if (!email || !email.includes("@")) {
    throw new Error("E-mail inválido")
  }

  // Verificar se o usuário já é membro do workspace
  const existingUser = await prisma.user.findUnique({
    where: { email },
    include: {
      workspaceUsers: {
        where: { workspaceId },
      },
    },
  })

  if (existingUser?.workspaceUsers.length > 0) {
    throw new Error("Este usuário já é membro deste workspace")
  }

  // Verificar se já existe convite pendente para este email
  const existingInvite = await prisma.workspaceInvite.findFirst({
    where: {
      workspaceId,
      email,
      status: "PENDING",
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } },
      ],
    },
  })

  if (existingInvite) {
    throw new Error("Já existe um convite pendente para este e-mail")
  }

  // Gerar token único
  const token = randomBytes(32).toString("hex")

  // Definir expiração (7 dias)
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7)

  // Criar convite
  await prisma.workspaceInvite.create({
    data: {
      workspaceId,
      email,
      role: params.role,
      token,
      expiresAt,
      status: "PENDING",
      invitedById: session.user.id,
    },
  })

  // Gerar URL do convite
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const inviteUrl = `${baseUrl}/invite/${token}`

  // TODO: Enviar e-mail com link de convite
  // Por enquanto, apenas log
  console.log(
    `[INVITE] Convite criado para ${email} no workspace ${workspaceId}. Token: ${token}`
  )
  console.log(`[INVITE] Link: ${inviteUrl}`)

  return {
    success: true,
    message: `Convite enviado para ${email}`,
    inviteUrl, // Retornar URL para o frontend exibir/copiar
  }
}

/**
 * Aceitar um convite de workspace
 */
export async function acceptWorkspaceInvite(token: string): Promise<{
  success: boolean
  workspaceId: string
  workspaceName: string
  message: string
}> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Buscar convite
  const invite = await prisma.workspaceInvite.findUnique({
    where: { token },
    include: {
      workspace: true,
    },
  })

  if (!invite) {
    throw new Error("Convite não encontrado")
  }

  // Validar status
  if (invite.status !== "PENDING") {
    throw new Error("Este convite já foi usado ou revogado")
  }

  // Validar expiração (se houver)
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    // Marcar como expirado
    await prisma.workspaceInvite.update({
      where: { id: invite.id },
      data: { status: "EXPIRED" },
    })
    throw new Error("Este convite expirou")
  }

  // Verificar se o email do convite corresponde ao email do usuário logado
  if (invite.email.toLowerCase() !== session.user.email?.toLowerCase()) {
    throw new Error(
      "Este convite foi enviado para outro e-mail. Faça login com o e-mail correto."
    )
  }

  // Verificar se o usuário já é membro do workspace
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
    const ROLE_HIERARCHY: Record<string, number> = {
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

      return {
        success: true,
        workspaceId: invite.workspaceId,
        workspaceName: invite.workspace.name,
        message: `Você já é membro deste workspace. Role atualizado para ${invite.role}.`,
      }
    }

    return {
      success: true,
      workspaceId: invite.workspaceId,
      workspaceName: invite.workspace.name,
      message: `Você já é membro deste workspace.`,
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
    success: true,
    workspaceId: invite.workspaceId,
    workspaceName: invite.workspace.name,
    message: `Você entrou no workspace ${invite.workspace.name}`,
  }
}

/**
 * Revogar um convite
 */
export async function revokeWorkspaceInvite(
  inviteId: string
): Promise<{ success: boolean; message: string }> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()

  // Buscar convite
  const invite = await prisma.workspaceInvite.findFirst({
    where: {
      id: inviteId,
      workspaceId,
    },
  })

  if (!invite) {
    throw new Error("Convite não encontrado")
  }

  if (invite.status !== "PENDING") {
    throw new Error("Apenas convites pendentes podem ser cancelados")
  }

  // Cancelar convite
  await prisma.workspaceInvite.update({
    where: { id: inviteId },
    data: {
      status: "CANCELLED",
    },
  })

  return {
    success: true,
    message: "Convite cancelado com sucesso",
  }
}

/**
 * Atualizar role de um membro
 */
export async function updateMemberRole(
  memberId: string,
  newRole: WorkspaceRole
): Promise<{ success: boolean; message: string }> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()

  // Buscar membro
  const member = await prisma.workspaceUser.findFirst({
    where: {
      id: memberId,
      workspaceId,
    },
  })

  if (!member) {
    throw new Error("Membro não encontrado")
  }

  // Buscar role do usuário atual
  const actorRole = await prisma.workspaceUser.findFirst({
    where: {
      userId: session.user.id,
      workspaceId,
    },
  })

  if (!actorRole) {
    throw new Error("Você não é membro deste workspace")
  }

  // Regra: Não permitir alterar role de OWNER por outro usuário
  if (member.role === "OWNER" && member.userId !== session.user.id) {
    throw new Error("Não é possível alterar o role de outro OWNER")
  }

  // Regra: Não permitir promover alguém a OWNER se não for OWNER
  if (newRole === "OWNER" && actorRole.role !== "OWNER") {
    throw new Error("Apenas OWNER pode promover alguém a OWNER")
  }

  // Regra: Não permitir que OWNER altere seu próprio role se for o único OWNER
  if (member.userId === session.user.id && member.role === "OWNER") {
    const ownerCount = await prisma.workspaceUser.count({
      where: {
        workspaceId,
        role: "OWNER",
      },
    })

    if (ownerCount === 1) {
      throw new Error(
        "Você é o único OWNER deste workspace. Não é possível alterar seu role."
      )
    }
  }

  // Regra: ADMIN não pode promover alguém a OWNER
  if (newRole === "OWNER" && actorRole.role === "ADMIN") {
    throw new Error("ADMIN não pode promover alguém a OWNER")
  }

  // Atualizar role
  await prisma.workspaceUser.update({
    where: { id: memberId },
    data: { role: newRole },
  })

  return {
    success: true,
    message: "Role atualizado com sucesso",
  }
}

/**
 * Remover membro do workspace
 */
export async function removeWorkspaceMember(
  memberId: string
): Promise<{ success: boolean; message: string }> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()

  // Buscar membro
  const member = await prisma.workspaceUser.findFirst({
    where: {
      id: memberId,
      workspaceId,
    },
  })

  if (!member) {
    throw new Error("Membro não encontrado")
  }

  // Não permitir remover OWNER
  if (member.role === "OWNER") {
    throw new Error("Não é possível remover um OWNER do workspace")
  }

  // Não permitir remover a si mesmo
  if (member.userId === session.user.id) {
    throw new Error("Você não pode remover a si mesmo do workspace")
  }

  // Remover membro
  await prisma.workspaceUser.delete({
    where: { id: memberId },
  })

  return {
    success: true,
    message: "Membro removido com sucesso",
  }
}

