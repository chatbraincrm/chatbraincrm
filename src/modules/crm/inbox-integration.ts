"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"

/**
 * Verifica se uma conversa tem um Deal associado
 */
export async function getDealByConversationId(
  conversationId: string
): Promise<{ id: string; title: string } | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    return null
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    return null
  }

  const deal = await prisma.deal.findFirst({
    where: {
      workspaceId,
      conversationId,
    },
    select: {
      id: true,
      title: true,
    },
  })

  return deal
}

