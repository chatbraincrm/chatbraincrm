"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { getRangeDates, getRangeLabel, type DashboardRange } from "@/lib/date-range"
import { format } from "date-fns"
import type { InboxFilters } from "@/types/inbox-filters"
import {
  loadSavedViews,
  saveView,
  updateView,
  deleteView,
  applyView,
  matchesView,
} from "@/lib/inbox-views"
import type { InboxSavedView } from "@/types/inbox-filters"
import { MoreVertical, Save, Edit2, Trash2, X } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"

interface InboxAdvancedFiltersProps {
  workspaceId: string
  channels: Array<{ id: string; name: string; type: string }>
  departments: Array<{ id: string; name: string; color: string | null }>
  filters: InboxFilters
  onFiltersChange: (filters: InboxFilters) => void
}

export function InboxAdvancedFilters({
  workspaceId,
  channels,
  departments,
  filters,
  onFiltersChange,
}: InboxAdvancedFiltersProps) {
  const [savedViews, setSavedViews] = useState<InboxSavedView[]>([])
  const [selectedViewId, setSelectedViewId] = useState<string | null>(null)
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false)
  const [saveViewName, setSaveViewName] = useState("")
  const [editingViewId, setEditingViewId] = useState<string | null>(null)

  useEffect(() => {
    const views = loadSavedViews()
    setSavedViews(views)
  }, [])

  // Verificar se os filtros atuais correspondem a alguma vista salva
  useEffect(() => {
    const currentView = savedViews.find((v) => matchesView(filters, v))
    setSelectedViewId(currentView?.id || null)
  }, [filters, savedViews])

  const handlePeriodChange = (preset: DashboardRange | "custom") => {
    if (preset === "custom") {
      onFiltersChange({ ...filters, periodPreset: "custom" })
    } else {
      const dates = getRangeDates(preset)
      onFiltersChange({
        ...filters,
        periodPreset: preset,
        startDate: dates.from,
        endDate: dates.to,
      })
    }
  }

  const handleSaveView = () => {
    if (!saveViewName.trim()) {
      return
    }

    if (editingViewId) {
      updateView(editingViewId, { name: saveViewName, filters })
    } else {
      saveView({ name: saveViewName, filters })
    }

    setSavedViews(loadSavedViews())
    setIsSaveDialogOpen(false)
    setSaveViewName("")
    setEditingViewId(null)
  }

  const handleApplyView = (viewId: string) => {
    const viewFilters = applyView(viewId)
    if (viewFilters) {
      onFiltersChange(viewFilters)
      setSelectedViewId(viewId)
    }
  }

  const handleDeleteView = (viewId: string) => {
    if (confirm("Tem certeza que deseja excluir esta visualização?")) {
      deleteView(viewId)
      setSavedViews(loadSavedViews())
      if (selectedViewId === viewId) {
        setSelectedViewId(null)
      }
    }
  }

  const handleEditView = (view: InboxSavedView) => {
    setEditingViewId(view.id)
    setSaveViewName(view.name)
    setIsSaveDialogOpen(true)
  }

  const selectedView = savedViews.find((v) => v.id === selectedViewId)

  return (
    <div className="space-y-3">
      {/* Visualizações salvas */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Visualização</Label>
        <div className="flex gap-2">
          <Select
            value={selectedViewId || "default"}
            onValueChange={(value) => {
              if (value === "default") {
                setSelectedViewId(null)
                onFiltersChange({
                  periodPreset: "7d",
                  status: "all",
                  attendanceType: "all",
                  channelId: "all",
                  departmentId: "all",
                })
              } else {
                handleApplyView(value)
              }
            }}
          >
            <SelectTrigger className="h-9 text-xs flex-1">
              <SelectValue placeholder="Vista atual" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Padrão</SelectItem>
              {savedViews.map((view) => (
                <SelectItem key={view.id} value={view.id}>
                  {view.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            className="h-9"
            onClick={() => {
              setEditingViewId(null)
              setSaveViewName("")
              setIsSaveDialogOpen(true)
            }}
          >
            <Save className="h-3 w-3" />
          </Button>
          {selectedView && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9">
                  <MoreVertical className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleEditView(selectedView)}>
                  <Edit2 className="h-4 w-4 mr-2" />
                  Renomear
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => handleDeleteView(selectedView.id)}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Filtro de Período */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Período</Label>
        <div className="flex gap-2 flex-wrap">
          {(["7d", "30d", "90d"] as DashboardRange[]).map((preset) => (
            <Button
              key={preset}
              variant={filters.periodPreset === preset ? "default" : "outline"}
              size="sm"
              className="h-8 text-xs"
              onClick={() => handlePeriodChange(preset)}
            >
              {getRangeLabel(preset)}
            </Button>
          ))}
          <Button
            variant={filters.periodPreset === "custom" ? "default" : "outline"}
            size="sm"
            className="h-8 text-xs"
            onClick={() => handlePeriodChange("custom")}
          >
            Personalizado
          </Button>
        </div>
        {filters.periodPreset === "custom" && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs mb-1 block">Início</Label>
              <Input
                type="date"
                className="h-8 text-xs"
                value={
                  filters.startDate
                    ? format(
                        typeof filters.startDate === "string"
                          ? new Date(filters.startDate)
                          : filters.startDate,
                        "yyyy-MM-dd"
                      )
                    : ""
                }
                onChange={(e) => {
                  onFiltersChange({
                    ...filters,
                    startDate: e.target.value ? new Date(e.target.value) : undefined,
                  })
                }}
              />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Fim</Label>
              <Input
                type="date"
                className="h-8 text-xs"
                value={
                  filters.endDate
                    ? format(
                        typeof filters.endDate === "string"
                          ? new Date(filters.endDate)
                          : filters.endDate,
                        "yyyy-MM-dd"
                      )
                    : ""
                }
                onChange={(e) => {
                  onFiltersChange({
                    ...filters,
                    endDate: e.target.value ? new Date(e.target.value) : undefined,
                  })
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Filtro de Canal */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Canal</Label>
        <Select
          value={filters.channelId || "all"}
          onValueChange={(value) => {
            onFiltersChange({
              ...filters,
              channelId: value === "all" ? "all" : value,
            })
          }}
        >
          <SelectTrigger className="h-9 text-xs">
            <SelectValue placeholder="Todos os canais" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os canais</SelectItem>
            {channels.map((channel) => (
              <SelectItem key={channel.id} value={channel.id}>
                {channel.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Filtro de Departamento */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Departamento</Label>
        <Select
          value={filters.departmentId || "all"}
          onValueChange={(value) => {
            onFiltersChange({
              ...filters,
              departmentId: value === "all" ? "all" : value === "none" ? "none" : value,
            })
          }}
        >
          <SelectTrigger className="h-9 text-xs">
            <SelectValue placeholder="Todos os departamentos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os departamentos</SelectItem>
            <SelectItem value="none">Sem departamento</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Filtro de Status */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Status</Label>
        <Select
          value={filters.status || "all"}
          onValueChange={(value) => {
            onFiltersChange({
              ...filters,
              status: value as InboxFilters["status"],
            })
          }}
        >
          <SelectTrigger className="h-9 text-xs">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="OPEN">Abertas</SelectItem>
            <SelectItem value="CLOSED">Encerradas</SelectItem>
            <SelectItem value="PENDING">Pendentes</SelectItem>
            <SelectItem value="HUMAN_REQUESTED">Com pedido de humano</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Filtro de Tipo de Atendimento */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Tipo de Atendimento</Label>
        <Select
          value={filters.attendanceType || "all"}
          onValueChange={(value) => {
            onFiltersChange({
              ...filters,
              attendanceType: value as InboxFilters["attendanceType"],
            })
          }}
        >
          <SelectTrigger className="h-9 text-xs">
            <SelectValue placeholder="Tipo de atendimento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="AI_ONLY">Só IA</SelectItem>
            <SelectItem value="HUMAN_ONLY">Só Humano</SelectItem>
            <SelectItem value="MIXED">Misto (IA + Humano)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Dialog para salvar visualização */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingViewId ? "Renomear Visualização" : "Salvar Visualização"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome da visualização</Label>
              <Input
                value={saveViewName}
                onChange={(e) => setSaveViewName(e.target.value)}
                placeholder="Ex: Pendências WhatsApp"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSaveDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveView} disabled={!saveViewName.trim()}>
              {editingViewId ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

