import type { Workspace } from "@prisma/client"
import { isPro } from "./workspace-plan"

/**
 * Verifica se o workspace pode usar relatórios avançados
 * Apenas planos Pro podem acessar relatórios avançados
 */
export function canUseAdvancedReports(workspace: Workspace): boolean {
  return isPro(workspace)
}

