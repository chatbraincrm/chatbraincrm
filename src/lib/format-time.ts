/**
 * Formata duração em segundos para formato amigável
 * Exemplos:
 * - 120 -> "2m"
 * - 3661 -> "1h 1m"
 * - 45 -> "45s"
 */
export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`
  }

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60

  if (hours > 0) {
    if (minutes > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${hours}h`
  }

  return `${minutes}m`
}

/**
 * Formata duração em milissegundos para formato amigável
 */
export function formatDurationMs(milliseconds: number): string {
  return formatDuration(Math.floor(milliseconds / 1000))
}

