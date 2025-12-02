"use server"

import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { generateAIResponseForConversation } from "@/lib/ai/conversation-ai"
import { revalidatePath } from "next/cache"

/**
 * Solicita uma resposta da IA para uma conversa
 */
export async function requestAIReply(conversationId: string) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  try {
    const result = await generateAIResponseForConversation({
      workspaceId,
      conversationId,
      maxHistoryMessages: 20,
    })

    revalidatePath("/app/inbox")
    return result
  } catch (error: any) {
    console.error("Erro ao gerar resposta da IA:", error)
    throw new Error(error.message || "Erro ao gerar resposta da IA")
  }
}

