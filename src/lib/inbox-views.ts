/**
 * Utilitários para gerenciar visualizações salvas da Inbox (localStorage)
 */

import type { InboxSavedView, InboxFilters } from "@/types/inbox-filters"

const STORAGE_KEY = "chatbrain:inbox:views"

/**
 * Carrega todas as visualizações salvas do localStorage
 */
export function loadSavedViews(): InboxSavedView[] {
  if (typeof window === "undefined") {
    return []
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) {
      return []
    }
    return JSON.parse(stored) as InboxSavedView[]
  } catch (error) {
    console.error("[InboxViews] Erro ao carregar visualizações:", error)
    return []
  }
}

/**
 * Salva uma nova visualização
 */
export function saveView(view: Omit<InboxSavedView, "id" | "createdAt">): InboxSavedView {
  const views = loadSavedViews()
  const newView: InboxSavedView = {
    ...view,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  }
  views.push(newView)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(views))
  return newView
}

/**
 * Atualiza uma visualização existente
 */
export function updateView(
  viewId: string,
  updates: Partial<Pick<InboxSavedView, "name" | "filters">>
): InboxSavedView | null {
  const views = loadSavedViews()
  const index = views.findIndex((v) => v.id === viewId)
  if (index === -1) {
    return null
  }

  views[index] = {
    ...views[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(views))
  return views[index]
}

/**
 * Exclui uma visualização
 */
export function deleteView(viewId: string): boolean {
  const views = loadSavedViews()
  const filtered = views.filter((v) => v.id !== viewId)
  if (filtered.length === views.length) {
    return false // Não encontrado
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
  return true
}

/**
 * Aplica uma visualização (retorna os filtros salvos)
 */
export function applyView(viewId: string): InboxFilters | null {
  const views = loadSavedViews()
  const view = views.find((v) => v.id === viewId)
  if (!view) {
    return null
  }

  // Converter strings de data para Date se necessário
  const filters = { ...view.filters }
  if (filters.startDate && typeof filters.startDate === "string") {
    filters.startDate = new Date(filters.startDate)
  }
  if (filters.endDate && typeof filters.endDate === "string") {
    filters.endDate = new Date(filters.endDate)
  }

  return filters
}

/**
 * Verifica se os filtros atuais correspondem a uma visualização salva
 */
export function matchesView(
  filters: InboxFilters,
  view: InboxSavedView
): boolean {
  // Comparação simples (pode ser melhorada)
  return (
    filters.periodPreset === view.filters.periodPreset &&
    filters.channelId === view.filters.channelId &&
    filters.departmentId === view.filters.departmentId &&
    filters.status === view.filters.status &&
    filters.attendanceType === view.filters.attendanceType &&
    filters.search === view.filters.search
  )
}

