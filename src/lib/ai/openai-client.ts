import { prisma } from "@/lib/prisma"
import OpenAI from "openai"

export interface WorkspaceAiConfig {
  id: string
  workspaceId: string
  openaiApiKey: string
  defaultModel: string
  temperature: number
  maxTokens: number
  systemPrompt: string | null
  isEnabled: boolean
}

/**
 * Busca a configuração de IA do workspace
 */
export async function getWorkspaceAiConfig(
  workspaceId: string
): Promise<WorkspaceAiConfig> {
  const aiConfig = await prisma.aiConfig.findUnique({
    where: { workspaceId },
  })

  if (!aiConfig) {
    throw new Error(
      "Configuração de IA não encontrada para este workspace. Configure a IA em /app/ai"
    )
  }

  if (!aiConfig.isEnabled) {
    throw new Error("A IA está desabilitada para este workspace")
  }

  if (!aiConfig.openaiApiKey || aiConfig.openaiApiKey.trim() === "") {
    throw new Error(
      "Chave da API OpenAI não configurada. Configure em /app/ai"
    )
  }

  // Verificar se é uma chave placeholder
  if (aiConfig.openaiApiKey.includes("DEMO-PLACEHOLDER")) {
    throw new Error(
      "Chave da API OpenAI não configurada. Substitua a chave placeholder em /app/ai"
    )
  }

  return {
    id: aiConfig.id,
    workspaceId: aiConfig.workspaceId,
    openaiApiKey: aiConfig.openaiApiKey,
    defaultModel: aiConfig.defaultModel,
    temperature: aiConfig.temperature,
    maxTokens: aiConfig.maxTokens,
    systemPrompt: aiConfig.systemPrompt,
    isEnabled: aiConfig.isEnabled,
  }
}

/**
 * Cria e retorna um cliente OpenAI configurado para o workspace
 */
export async function getOpenAIClientForWorkspace(
  workspaceId: string
): Promise<OpenAI> {
  const config = await getWorkspaceAiConfig(workspaceId)

  return new OpenAI({
    apiKey: config.openaiApiKey,
  })
}

