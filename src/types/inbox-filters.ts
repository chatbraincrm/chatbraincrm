/**
 * Tipos para filtros avançados da Inbox
 */

export type PeriodPreset = "7d" | "30d" | "90d" | "custom"

export type AttendanceType = "all" | "AI_ONLY" | "HUMAN_ONLY" | "MIXED"

export type InboxStatusFilter = 
  | "all" 
  | "OPEN" 
  | "CLOSED" 
  | "PENDING" 
  | "HUMAN_REQUESTED"

export interface InboxFilters {
  // Período
  periodPreset: PeriodPreset
  startDate?: Date | string
  endDate?: Date | string

  // Filtros básicos
  channelId?: string | "all"
  departmentId?: string | "all" | "none"
  status: InboxStatusFilter
  attendanceType: AttendanceType

  // Busca
  search?: string

  // Filtros legados (mantidos para compatibilidade)
  currentHandler?: "AI" | "HUMAN" | "ALL"
  humanRequested?: boolean
}

export interface InboxSavedView {
  id: string
  name: string
  filters: InboxFilters
  createdAt: string
  updatedAt?: string
}

/**
 * Filtros padrão da Inbox
 */
export const DEFAULT_INBOX_FILTERS: InboxFilters = {
  periodPreset: "7d",
  status: "all",
  attendanceType: "all",
  channelId: "all",
  departmentId: "all",
}

