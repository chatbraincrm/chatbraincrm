import "server-only"

import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"

/**
 * Busca o workspaceId do workspace ativo para o usuário atual.
 * Lança erro se não houver usuário autenticado ou workspace disponível.
 * 
 * Este helper deve ser usado APENAS em:
 * - Server Components
 * - Server Actions
 * - API Route Handlers
 * 
 * NÃO deve ser importado em Client Components.
 */
export async function getCurrentWorkspaceId(): Promise<string> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Usuário não autenticado ao buscar workspace atual.")
  }

  const cookieStore = await cookies()
  const workspaceIdCookie = cookieStore.get("currentWorkspaceId")

  if (workspaceIdCookie?.value) {
    // Validar se o usuário tem acesso a este workspace
    try {
      const workspaceUser = await prisma.workspaceUser.findFirst({
        where: {
          userId: session.user.id,
          workspaceId: workspaceIdCookie.value,
        },
      })

      if (workspaceUser) {
        console.log("[getCurrentWorkspaceId] Workspace encontrado via cookie:", workspaceIdCookie.value)
        return workspaceIdCookie.value
      }
    } catch (error) {
      console.error("[getCurrentWorkspaceId] Erro ao buscar workspace do cookie:", error)
      // Continuar para buscar o primeiro workspace
    }
  }

  // Se não há workspace selecionado, buscar o primeiro workspace do usuário
  try {
    const firstWorkspace = await prisma.workspaceUser.findFirst({
      where: {
        userId: session.user.id,
      },
      include: {
        workspace: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    })

    if (firstWorkspace) {
      console.log("[getCurrentWorkspaceId] Primeiro workspace encontrado:", firstWorkspace.workspaceId)
      // Retornar o workspaceId (não podemos setar cookie aqui em server component)
      // O cookie será setado na API route quando o usuário trocar de workspace
      return firstWorkspace.workspaceId
    }
  } catch (error) {
    console.error("[getCurrentWorkspaceId] Erro ao buscar primeiro workspace:", error)
    throw error
  }

  throw new Error("Nenhum workspace selecionado para o usuário atual. Por favor, selecione ou crie um workspace.")
}

/**
 * Busca o workspace completo do workspace ativo para o usuário atual.
 * Lança erro se não houver usuário autenticado ou workspace disponível.
 * 
 * Este helper deve ser usado APENAS em:
 * - Server Components
 * - Server Actions
 * - API Route Handlers
 * 
 * NÃO deve ser importado em Client Components.
 */
export async function getCurrentWorkspace() {
  const workspaceId = await getCurrentWorkspaceId()

  const workspace = await prisma.workspace.findUnique({
    where: {
      id: workspaceId,
    },
  })

  if (!workspace) {
    throw new Error("Workspace não encontrado ou inacessível.")
  }

  return workspace
}

