"use server"

import { prisma } from "@/lib/prisma"
import { getPlanConfig, isWithinLimit, type PlanConfig } from "@/config/plans"
import type { Workspace, WorkspacePlan } from "@prisma/client"

/**
 * Erro específico para limites de plano excedidos
 */
export class PlanLimitError extends Error {
  constructor(
    message: string,
    public code: string,
    public limitType: "agents" | "channels" | "departments" | "members",
    public current: number,
    public limit: number
  ) {
    super(message)
    this.name = "PlanLimitError"
  }
}

/**
 * Busca o workspace completo pelo ID
 */
async function getWorkspace(workspaceId: string): Promise<Workspace> {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
  })

  if (!workspace) {
    throw new Error(`Workspace não encontrado: ${workspaceId}`)
  }

  return workspace
}

/**
 * Conta o número de agents (atendentes) no workspace
 * Agents são WorkspaceUsers que não são VIEWER
 */
async function countAgents(workspaceId: string): Promise<number> {
  return prisma.workspaceUser.count({
    where: {
      workspaceId,
      role: {
        not: "VIEWER", // VIEWER não conta como agent
      },
    },
  })
}

/**
 * Conta o número de canais no workspace
 */
async function countChannels(workspaceId: string): Promise<number> {
  return prisma.channel.count({
    where: {
      workspaceId,
    },
  })
}

/**
 * Conta o número de departamentos no workspace
 */
async function countDepartments(workspaceId: string): Promise<number> {
  return prisma.department.count({
    where: {
      workspaceId,
    },
  })
}

/**
 * Conta o número de membros (WorkspaceUsers) no workspace
 */
async function countMembers(workspaceId: string): Promise<number> {
  return prisma.workspaceUser.count({
    where: {
      workspaceId,
    },
  })
}

/**
 * Verifica se pode adicionar um novo agent (atendente) ao workspace
 * @param workspace - Workspace ou workspaceId
 * @returns true se pode adicionar, false caso contrário
 * @throws PlanLimitError se o limite foi excedido
 */
export async function canAddAgent(
  workspace: Workspace | string
): Promise<boolean> {
  const workspaceData =
    typeof workspace === "string" ? await getWorkspace(workspace) : workspace

  const config = getPlanConfig(workspaceData.plan)
  const current = await countAgents(workspaceData.id)

  if (!isWithinLimit(current, config.maxAgents)) {
    throw new PlanLimitError(
      `Limite de atendentes excedido. Plano ${workspaceData.plan} permite até ${config.maxAgents} atendentes.`,
      "AGENT_LIMIT_EXCEEDED",
      "agents",
      current,
      config.maxAgents ?? 0
    )
  }

  return true
}

/**
 * Verifica se pode adicionar um novo canal ao workspace
 * @param workspace - Workspace ou workspaceId
 * @returns true se pode adicionar, false caso contrário
 * @throws PlanLimitError se o limite foi excedido
 */
export async function canAddChannel(
  workspace: Workspace | string
): Promise<boolean> {
  const workspaceData =
    typeof workspace === "string" ? await getWorkspace(workspace) : workspace

  const config = getPlanConfig(workspaceData.plan)
  const current = await countChannels(workspaceData.id)

  if (!isWithinLimit(current, config.maxChannels)) {
    throw new PlanLimitError(
      `Limite de canais excedido. Plano ${workspaceData.plan} permite até ${config.maxChannels} canais.`,
      "CHANNEL_LIMIT_EXCEEDED",
      "channels",
      current,
      config.maxChannels ?? 0
    )
  }

  return true
}

/**
 * Verifica se pode adicionar um novo departamento ao workspace
 * @param workspace - Workspace ou workspaceId
 * @returns true se pode adicionar, false caso contrário
 * @throws PlanLimitError se o limite foi excedido
 */
export async function canAddDepartment(
  workspace: Workspace | string
): Promise<boolean> {
  const workspaceData =
    typeof workspace === "string" ? await getWorkspace(workspace) : workspace

  const config = getPlanConfig(workspaceData.plan)
  const current = await countDepartments(workspaceData.id)

  if (!isWithinLimit(current, config.maxDepartments)) {
    throw new PlanLimitError(
      `Limite de departamentos excedido. Plano ${workspaceData.plan} permite até ${config.maxDepartments} departamentos.`,
      "DEPARTMENT_LIMIT_EXCEEDED",
      "departments",
      current,
      config.maxDepartments ?? 0
    )
  }

  return true
}

/**
 * Verifica se pode convidar um novo membro ao workspace
 * @param workspace - Workspace ou workspaceId
 * @returns true se pode adicionar, false caso contrário
 * @throws PlanLimitError se o limite foi excedido
 */
export async function canInviteMember(
  workspace: Workspace | string
): Promise<boolean> {
  const workspaceData =
    typeof workspace === "string" ? await getWorkspace(workspace) : workspace

  const config = getPlanConfig(workspaceData.plan)
  const current = await countMembers(workspaceData.id)

  if (!isWithinLimit(current, config.maxMembers)) {
    throw new PlanLimitError(
      `Limite de membros excedido. Plano ${workspaceData.plan} permite até ${config.maxMembers} membros.`,
      "MEMBER_LIMIT_EXCEEDED",
      "members",
      current,
      config.maxMembers ?? 0
    )
  }

  return true
}

/**
 * Retorna informações sobre os limites e uso atual do workspace
 */
export async function getWorkspaceLimits(workspaceId: string) {
  const workspace = await getWorkspace(workspaceId)
  const config = getPlanConfig(workspace.plan)

  const [agents, channels, departments, members] = await Promise.all([
    countAgents(workspaceId),
    countChannels(workspaceId),
    countDepartments(workspaceId),
    countMembers(workspaceId),
  ])

  return {
    plan: workspace.plan,
    limits: {
      agents: {
        current: agents,
        max: config.maxAgents,
        isUnlimited: config.maxAgents === null,
      },
      channels: {
        current: channels,
        max: config.maxChannels,
        isUnlimited: config.maxChannels === null,
      },
      departments: {
        current: departments,
        max: config.maxDepartments,
        isUnlimited: config.maxDepartments === null,
      },
      members: {
        current: members,
        max: config.maxMembers,
        isUnlimited: config.maxMembers === null,
      },
    },
  }
}

