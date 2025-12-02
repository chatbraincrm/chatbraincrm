/**
 * Detecta se uma mensagem contém pedido de atendimento humano
 */
export function detectHumanRequest(messageText: string): boolean {
  const normalized = messageText.toLowerCase().trim()

  const keywords = [
    "atendente humano",
    "falar com atendente",
    "falar com humano",
    "falar com uma pessoa",
    "atendimento humano",
    "não quero falar com robô",
    "não quero falar com robo",
    "quero falar com alguém",
    "quero falar com alguem",
    "quero falar com pessoa",
    "preciso de um humano",
    "preciso de atendente",
    "chamar atendente",
    "transferir para humano",
    "transferir para atendente",
  ]

  return keywords.some((keyword) => normalized.includes(keyword))
}

