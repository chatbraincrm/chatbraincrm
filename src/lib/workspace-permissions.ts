import { getCurrentUserWorkspaceRole } from "./workspace-members"
import type { WorkspaceRole } from "@prisma/client"

/**
 * Hierarquia de roles (maior = mais permissões)
 */
const ROLE_HIERARCHY: Record<WorkspaceRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  MEMBER: 2,
  VIEWER: 1,
}

/**
 * Grupos de roles para verificação de permissões
 */
const ADMIN_ROLES: WorkspaceRole[] = ["OWNER", "ADMIN"]
const EDIT_ROLES: WorkspaceRole[] = ["OWNER", "ADMIN"]
const VIEW_ROLES: WorkspaceRole[] = ["OWNER", "ADMIN", "MEMBER", "VIEWER"]
const INBOX_ROLES: WorkspaceRole[] = ["OWNER", "ADMIN", "MEMBER"]

/**
 * Verifica se o usuário atual tem pelo menos o role mínimo necessário
 */
export async function requireWorkspaceRole(
  minRole: WorkspaceRole
): Promise<void> {
  const userRole = await getCurrentUserWorkspaceRole()

  if (!userRole) {
    throw new Error("Usuário não é membro deste workspace.")
  }

  const userRoleLevel = ROLE_HIERARCHY[userRole]
  const minRoleLevel = ROLE_HIERARCHY[minRole]

  if (userRoleLevel < minRoleLevel) {
    throw new Error(
      `Você precisa ser pelo menos ${minRole} para realizar esta ação.`
    )
  }
}

// ============================================
// PERMISSÕES DE VISUALIZAÇÃO
// ============================================

/**
 * Verifica se um role pode visualizar o workspace (todos os roles)
 */
export function canViewWorkspace(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return VIEW_ROLES.includes(role)
}

/**
 * Verifica se um role pode visualizar relatórios
 */
export function canViewReports(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return VIEW_ROLES.includes(role)
}

/**
 * Verifica se um role pode acessar a inbox
 */
export function canViewInbox(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return INBOX_ROLES.includes(role)
}

// ============================================
// PERMISSÕES DE CONFIGURAÇÕES
// ============================================

/**
 * Verifica se um role pode acessar configurações do workspace
 */
export function canViewSettings(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return ADMIN_ROLES.includes(role)
}

/**
 * Verifica se um role pode gerenciar canais
 */
export function canManageChannels(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return EDIT_ROLES.includes(role)
}

/**
 * Verifica se um role pode gerenciar departamentos
 */
export function canManageDepartments(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return EDIT_ROLES.includes(role)
}

/**
 * Verifica se um role pode gerenciar horário comercial
 */
export function canManageBusinessHours(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return EDIT_ROLES.includes(role)
}

// ============================================
// PERMISSÕES DE MEMBROS
// ============================================

/**
 * Verifica se um role pode gerenciar membros (OWNER ou ADMIN)
 */
export function canManageMembers(role: WorkspaceRole | null | undefined): boolean {
  if (!role) return false
  return ADMIN_ROLES.includes(role)
}

/**
 * Verifica se um role pode promover alguém a OWNER (apenas OWNER)
 */
export function canPromoteToOwner(role: WorkspaceRole | null | undefined): boolean {
  return role === "OWNER"
}

/**
 * Verifica se um role pode modificar outro OWNER (apenas OWNER)
 */
export function canModifyOwner(role: WorkspaceRole | null | undefined): boolean {
  return role === "OWNER"
}

// ============================================
// HELPERS ASSÍNCRONOS (para uso em server components/actions)
// ============================================

/**
 * Verifica se o usuário atual pode gerenciar membros (OWNER ou ADMIN)
 */
export async function canManageMembersAsync(): Promise<boolean> {
  try {
    await requireWorkspaceRole("ADMIN")
    return true
  } catch {
    return false
  }
}

/**
 * Verifica se o usuário atual é OWNER
 */
export async function isWorkspaceOwner(): Promise<boolean> {
  const userRole = await getCurrentUserWorkspaceRole()
  return userRole === "OWNER"
}

/**
 * Verifica se o usuário atual pode acessar configurações
 */
export async function canViewSettingsAsync(): Promise<boolean> {
  try {
    await requireWorkspaceRole("ADMIN")
    return true
  } catch {
    return false
  }
}

/**
 * Verifica se o usuário atual pode visualizar relatórios
 */
export async function canViewReportsAsync(): Promise<boolean> {
  try {
    const userRole = await getCurrentUserWorkspaceRole()
    return canViewReports(userRole)
  } catch {
    return false
  }
}

/**
 * Verifica se o usuário atual pode acessar inbox
 */
export async function canViewInboxAsync(): Promise<boolean> {
  try {
    const userRole = await getCurrentUserWorkspaceRole()
    return canViewInbox(userRole)
  } catch {
    return false
  }
}

