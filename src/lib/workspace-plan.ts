import type { Workspace } from "@prisma/client"

/**
 * Verifica se o workspace está no plano Pro e ativo
 */
export function isPro(workspace: Pick<Workspace, "plan" | "planStatus">): boolean {
  return workspace.plan === "PRO" && workspace.planStatus === "ACTIVE"
}

/**
 * Verifica se o workspace está no plano Free
 */
export function isFree(workspace: Pick<Workspace, "plan">): boolean {
  return workspace.plan === "FREE"
}

