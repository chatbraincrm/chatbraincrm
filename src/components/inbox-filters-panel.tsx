"use client"

import { Search } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ConversationFilters } from "@/modules/inbox/actions"

interface InboxFiltersPanelProps {
  filters: ConversationFilters
  onFiltersChange: (filters: ConversationFilters) => void
}

export function InboxFiltersPanel({
  filters,
  onFiltersChange,
}: InboxFiltersPanelProps) {
  const updateFilter = (key: keyof ConversationFilters, value: any) => {
    onFiltersChange({ ...filters, [key]: value })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Filtros</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Busca */}
        <div className="space-y-2">
          <Label htmlFor="search">Buscar</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Nome ou telefone..."
              className="pl-10"
              value={filters.search || ""}
              onChange={(e) => updateFilter("search", e.target.value || undefined)}
            />
          </div>
        </div>

        {/* Status */}
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            value={filters.status || "ALL"}
            onValueChange={(value) =>
              updateFilter("status", value === "ALL" ? undefined : value)
            }
          >
            <SelectTrigger id="status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas</SelectItem>
              <SelectItem value="OPEN">Abertas</SelectItem>
              <SelectItem value="PENDING">Pendentes</SelectItem>
              <SelectItem value="CLOSED">Fechadas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tipo de atendimento */}
        <div className="space-y-2">
          <Label htmlFor="handler">Tipo de Atendimento</Label>
          <Select
            value={filters.currentHandler || "ALL"}
            onValueChange={(value) =>
              updateFilter("currentHandler", value === "ALL" ? undefined : value)
            }
          >
            <SelectTrigger id="handler">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos</SelectItem>
              <SelectItem value="AI">IA</SelectItem>
              <SelectItem value="HUMAN">Humano</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Pedidos de atendimento humano */}
        <div className="flex items-center justify-between">
          <Label htmlFor="human-requested" className="cursor-pointer">
            Somente pedidos de atendimento humano
          </Label>
          <Switch
            id="human-requested"
            checked={filters.humanRequested || false}
            onCheckedChange={(checked) =>
              updateFilter("humanRequested", checked || undefined)
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}

