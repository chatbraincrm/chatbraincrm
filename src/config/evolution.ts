/**
 * Configuração do Evolution API
 * 
 * Variáveis de ambiente necessárias:
 * - EVOLUTION_API_URL: URL base da API (ex: http://54.94.177.17:8080)
 * - EVOLUTION_API_KEY: Chave de API para autenticação
 * - EVOLUTION_DEFAULT_SESSION: Nome da sessão padrão (ex: "chatbrain_default")
 * - EVOLUTION_WEBHOOK_SECRET: Segredo para validar webhooks (opcional)
 */

export const evolutionConfig = {
  apiUrl: process.env.EVOLUTION_API_URL || "",
  apiKey: process.env.EVOLUTION_API_KEY || "",
  defaultSession: process.env.EVOLUTION_DEFAULT_SESSION || "chatbrain_default",
  webhookSecret: process.env.EVOLUTION_WEBHOOK_SECRET || "",
}

/**
 * Valida se a configuração do Evolution está completa
 */
export function isEvolutionConfigured(): boolean {
  return !!(
    evolutionConfig.apiUrl &&
    evolutionConfig.apiKey
  )
}

/**
 * Retorna a URL do webhook para o ChatBrain
 * Usa NEXTAUTH_URL ou assume localhost em desenvolvimento
 */
export function getEvolutionWebhookUrl(): string {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000"
  return `${baseUrl}/api/webhooks/evolution`
}

