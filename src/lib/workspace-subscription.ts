import type { Workspace, WorkspacePlan } from "@prisma/client"

export type WorkspaceSubscription = {
  plan: WorkspacePlan
  planStatus: string
  trialEndsAt: Date | null
  expiresAt: Date | null
  isPro: boolean
  isTrial: boolean
  isExpired: boolean
}

/**
 * Calcula o status da assinatura de um workspace
 * 
 * NOTA: Esta função trabalha apenas com campos internos (plan, planStatus, expiresAt).
 * Não há dependência de Stripe. O plano é gerenciado manualmente no banco de dados.
 */
export function getWorkspaceSubscription(workspace: Workspace): WorkspaceSubscription {
  const now = new Date()

  const trialEndsAt = workspace.trialEndsAt ?? null
  const expiresAt = workspace.expiresAt ?? null

  const isTrial = !!trialEndsAt && trialEndsAt > now
  const isExpired =
    workspace.plan === "PRO" &&
    !!expiresAt &&
    expiresAt < now

  const isPro = workspace.plan === "PRO" && !isExpired

  return {
    plan: workspace.plan,
    planStatus: workspace.planStatus,
    trialEndsAt,
    expiresAt,
    isPro,
    isTrial,
    isExpired,
  }
}

/**
 * Verifica se o workspace está no plano Pro (ativo e não expirado)
 */
export function isProWorkspace(workspace: Workspace): boolean {
  return getWorkspaceSubscription(workspace).isPro
}

