"use server"

/**
 * Módulo de gerenciamento de Departamentos (Setores)
 *
 * Este módulo fornece funções para CRUD de departamentos por workspace.
 * Os departamentos são usados para organizar conversas e atendentes.
 *
 * IMPORTANTE: Após adicionar o modelo Department ao schema.prisma,
 * é necessário regenerar o Prisma Client com: npx prisma generate
 * e aplicar as mudanças no banco com: npx prisma db push (dev) ou npx prisma migrate dev
 */

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { requireWorkspaceRole } from "@/lib/workspace-permissions"

export type Department = {
  id: string
  workspaceId: string
  name: string
  slug: string
  color: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface CreateDepartmentParams {
  workspaceId: string
  name: string
  slug: string
  color?: string | null
  isActive?: boolean
}

export interface UpdateDepartmentParams {
  id: string
  name?: string
  slug?: string
  color?: string | null
  isActive?: boolean
}

/**
 * Busca todos os departamentos de um workspace
 */
export async function getWorkspaceDepartments(
  workspaceId: string
): Promise<Department[]> {
  try {
    const departments = await prisma.department.findMany({
      where: {
        workspaceId,
      },
      orderBy: {
        name: "asc",
      },
    })

    return departments
  } catch (error) {
    console.error("[getWorkspaceDepartments] Erro:", error)
    return []
  }
}

/**
 * Busca departamentos ativos de um workspace
 */
export async function getActiveWorkspaceDepartments(
  workspaceId: string
): Promise<Department[]> {
  try {
    const departments = await prisma.department.findMany({
      where: {
        workspaceId,
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    })

    return departments
  } catch (error) {
    console.error("[getActiveWorkspaceDepartments] Erro:", error)
    return []
  }
}

/**
 * Busca um departamento por ID
 * IMPORTANTE: Deve receber workspaceId para garantir isolamento multi-tenant
 */
export async function getDepartmentById(
  id: string,
  workspaceId: string
): Promise<Department | null> {
  try {
    const department = await prisma.department.findFirst({
      where: { 
        id,
        workspaceId,
      },
    })

    return department
  } catch (error) {
    console.error("[getDepartmentById] Erro:", error)
    return null
  }
}

/**
 * Cria um novo departamento
 */
export async function createDepartment(
  params: CreateDepartmentParams
): Promise<Department> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const { workspaceId, name, slug, color, isActive = true } = params

  // Verificar se já existe um departamento com o mesmo slug no workspace
  const existing = await prisma.department.findFirst({
    where: {
      workspaceId,
      slug,
    },
  })

  if (existing) {
    throw new Error("Já existe um departamento com este slug neste workspace")
  }

  const department = await prisma.department.create({
    data: {
      workspaceId,
      name,
      slug,
      color: color || null,
      isActive,
    },
  })

  return department
}

/**
 * Atualiza um departamento
 */
export async function updateDepartment(
  params: UpdateDepartmentParams
): Promise<Department> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const { id, name, slug, color, isActive } = params

  // Se estiver atualizando o slug, verificar se não existe outro com o mesmo slug
  if (slug) {
    const department = await prisma.department.findUnique({
      where: { id },
    })

    if (department) {
      const existing = await prisma.department.findFirst({
        where: {
          workspaceId: department.workspaceId,
          slug,
          NOT: { id },
        },
      })

      if (existing) {
        throw new Error("Já existe um departamento com este slug neste workspace")
      }
    }
  }

  const updateData: any = {}
  if (name !== undefined) updateData.name = name
  if (slug !== undefined) updateData.slug = slug
  if (color !== undefined) updateData.color = color
  if (isActive !== undefined) updateData.isActive = isActive

  const updated = await prisma.department.update({
    where: { id },
    data: updateData,
  })

  return updated
}

/**
 * Deleta um departamento (apenas se não tiver conversas vinculadas)
 * IMPORTANTE: workspaceId necessário para garantir isolamento multi-tenant
 */
export async function deleteDepartment(
  id: string,
  workspaceId: string
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")
  // Verificar se o departamento pertence ao workspace
  const department = await prisma.department.findFirst({
    where: {
      id,
      workspaceId,
    },
  })

  if (!department) {
    throw new Error("Departamento não encontrado ou não pertence a este workspace")
  }

  // Verificar se há conversas vinculadas no workspace
  const conversationsCount = await prisma.conversation.count({
    where: {
      departmentId: id,
      workspaceId,
    },
  })

  if (conversationsCount > 0) {
    throw new Error(
      `Não é possível deletar este departamento pois há ${conversationsCount} conversa(s) vinculada(s)`
    )
  }

  await prisma.department.delete({
    where: { id },
  })
}

/**
 * Conta quantas conversas estão vinculadas a um departamento
 * IMPORTANTE: workspaceId necessário para garantir isolamento multi-tenant
 */
export async function getDepartmentConversationsCount(
  departmentId: string,
  workspaceId: string
): Promise<number> {
  return await prisma.conversation.count({
    where: {
      departmentId,
      workspaceId,
    },
  })
}

/**
 * Atualiza o departamento de uma conversa
 * IMPORTANTE: workspaceId necessário para garantir isolamento multi-tenant
 * NOTA: Esta função já existe em inbox/actions.ts com verificação de workspaceId.
 * Esta é mantida apenas para compatibilidade, mas deve usar a outra implementação.
 */
export async function updateConversationDepartment(
  conversationId: string,
  departmentId: string | null,
  workspaceId: string
): Promise<void> {
  // Verificar se a conversa pertence ao workspace
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      workspaceId,
    },
  })

  if (!conversation) {
    throw new Error("Conversa não encontrada ou não pertence a este workspace")
  }

  // Se departmentId foi fornecido, verificar se o departamento pertence ao workspace
  if (departmentId) {
    const department = await prisma.department.findFirst({
      where: {
        id: departmentId,
        workspaceId,
      },
    })

    if (!department) {
      throw new Error("Departamento não encontrado ou não pertence a este workspace")
    }
  }

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      departmentId,
    },
  })
}

