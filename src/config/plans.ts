import { WorkspacePlan } from "@prisma/client"

/**
 * Tipo para identificação de planos
 * 
 * NOTA: Os planos são gerenciados internamente, sem integração com Stripe.
 * O plano do workspace deve ser definido manualmente no banco de dados (FREE/PRO).
 * Não há fluxo automático de upgrade/downgrade via pagamento.
 */
export type PlanId = WorkspacePlan

/**
 * Configuração de limites por plano
 * 
 * Os limites são aplicados internamente baseados apenas no campo workspace.plan.
 * Não há dependência de stripeCustomerId ou stripeSubscriptionId.
 */
export interface PlanConfig {
  maxAgents: number | null // null = ilimitado
  maxChannels: number | null
  maxDepartments: number | null
  maxMembers: number | null
  maxWorkspacesPerUser?: number | null // Informativo por enquanto
}

/**
 * Configuração central de limites por plano
 */
export const PLAN_CONFIG: Record<PlanId, PlanConfig> = {
  FREE: {
    maxAgents: 3,
    maxChannels: 2,
    maxDepartments: 3,
    maxMembers: 3,
    maxWorkspacesPerUser: null, // Sem limite por enquanto
  },
  PRO: {
    maxAgents: null, // Ilimitado
    maxChannels: null, // Ilimitado
    maxDepartments: null, // Ilimitado
    maxMembers: null, // Ilimitado
    maxWorkspacesPerUser: null,
  },
}

/**
 * Retorna a configuração de limites para um plano específico
 */
export function getPlanConfig(plan: WorkspacePlan): PlanConfig {
  return PLAN_CONFIG[plan]
}

/**
 * Verifica se um valor é ilimitado (null ou undefined)
 */
export function isUnlimited(
  value: number | null | undefined
): boolean {
  return value === null || value === undefined
}

/**
 * Verifica se um valor está dentro do limite
 * @param current - Valor atual
 * @param limit - Limite máximo (null = ilimitado)
 * @returns true se estiver dentro do limite, false caso contrário
 */
export function isWithinLimit(
  current: number,
  limit: number | null | undefined
): boolean {
  if (isUnlimited(limit)) {
    return true
  }
  return current < limit
}

/**
 * Calcula a porcentagem de uso de um limite
 * @param current - Valor atual
 * @param limit - Limite máximo (null = ilimitado)
 * @returns Porcentagem de uso (0-100) ou null se ilimitado
 */
export function getUsagePercentage(
  current: number,
  limit: number | null | undefined
): number | null {
  if (isUnlimited(limit) || limit === 0) {
    return null
  }
  return Math.min(100, Math.round((current / limit) * 100))
}

/**
 * Verifica se o uso está acima de um threshold (ex: 80%)
 * @param current - Valor atual
 * @param limit - Limite máximo (null = ilimitado)
 * @param threshold - Threshold em porcentagem (padrão: 80)
 * @returns true se estiver acima do threshold, false caso contrário
 */
export function isAboveThreshold(
  current: number,
  limit: number | null | undefined,
  threshold: number = 80
): boolean {
  const percentage = getUsagePercentage(current, limit)
  if (percentage === null) {
    return false
  }
  return percentage >= threshold
}

