"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { format } from "date-fns"
import type { DashboardRange } from "@/lib/date-range"
import { getRangeDates, getRangeLabel } from "@/lib/date-range"

interface AgentFiltersProps {
  onFiltersChange: (filters: {
    range: DashboardRange | "custom"
    from: Date
    to: Date
    channelIds?: string[]
    agentIds?: string[]
    departmentId?: string | null
  }) => void
  channels: Array<{ id: string; name: string; type: string }>
  agents: Array<{ id: string; name: string; email: string | null }>
  departments: Array<{ id: string; name: string; color: string | null }>
}

export function AgentFilters({
  onFiltersChange,
  channels,
  agents,
  departments,
}: AgentFiltersProps) {
  const [range, setRange] = useState<DashboardRange | "custom">("30d")
  const [from, setFrom] = useState<Date | undefined>(undefined)
  const [to, setTo] = useState<Date | undefined>(undefined)
  const [selectedChannels, setSelectedChannels] = useState<string[]>([])
  const [selectedAgents, setSelectedAgents] = useState<string[]>([])
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null)


  useEffect(() => {
    if (range === "custom") {
      if (from && to) {
        onFiltersChange({
          range: "custom",
          from,
          to,
          channelIds: selectedChannels.length > 0 ? selectedChannels : undefined,
          agentIds: selectedAgents.length > 0 ? selectedAgents : undefined,
          departmentId: selectedDepartmentId || undefined,
        })
      }
    } else {
      const { from: rangeFrom, to: rangeTo } = getRangeDates(range)
      onFiltersChange({
        range,
        from: rangeFrom,
        to: rangeTo,
        channelIds: selectedChannels.length > 0 ? selectedChannels : undefined,
        agentIds: selectedAgents.length > 0 ? selectedAgents : undefined,
        departmentId: selectedDepartmentId || undefined,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, from, to, selectedChannels, selectedAgents, selectedDepartmentId])

  const handleRangeChange = (newRange: DashboardRange | "custom") => {
    setRange(newRange)
    if (newRange !== "custom") {
      setFrom(undefined)
      setTo(undefined)
      // Disparar atualização imediatamente para períodos pré-definidos
      const { from: rangeFrom, to: rangeTo } = getRangeDates(newRange)
      onFiltersChange({
        range: newRange,
        from: rangeFrom,
        to: rangeTo,
        channelIds: selectedChannels.length > 0 ? selectedChannels : undefined,
        agentIds: selectedAgents.length > 0 ? selectedAgents : undefined,
        departmentId: selectedDepartmentId || undefined,
      })
    }
  }

  return (
    <div className="space-y-4 p-4 border rounded-lg bg-card">
      <div>
        <Label className="text-sm font-medium mb-2 block">Período</Label>
        <div className="flex gap-2 flex-wrap">
          {(["7d", "30d", "90d"] as DashboardRange[]).map((r) => (
            <Button
              key={r}
              variant={range === r ? "default" : "outline"}
              size="sm"
              onClick={() => handleRangeChange(r)}
            >
              {getRangeLabel(r)}
            </Button>
          ))}
          <Button
            variant={range === "custom" ? "default" : "outline"}
            size="sm"
            onClick={() => handleRangeChange("custom")}
          >
            Personalizado
          </Button>
        </div>
      </div>

      {range === "custom" && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-xs mb-1 block">Data inicial</Label>
            <Input
              type="date"
              value={from ? format(from, "yyyy-MM-dd") : ""}
              onChange={(e) => {
                if (e.target.value) {
                  setFrom(new Date(e.target.value))
                }
              }}
            />
          </div>
          <div>
            <Label className="text-xs mb-1 block">Data final</Label>
            <Input
              type="date"
              value={to ? format(to, "yyyy-MM-dd") : ""}
              onChange={(e) => {
                if (e.target.value) {
                  setTo(new Date(e.target.value))
                }
              }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label className="text-sm font-medium mb-2 block">Canal</Label>
          <Select
            value={selectedChannels.length > 0 ? selectedChannels[0] : "all"}
            onValueChange={(value) => {
              if (value === "all") {
                setSelectedChannels([])
              } else {
                setSelectedChannels([value])
              }
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos os canais" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os canais</SelectItem>
              {channels.length > 0 ? (
                channels.map((channel) => (
                  <SelectItem key={channel.id} value={channel.id}>
                    {channel.name} ({channel.type})
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="none" disabled>
                  Nenhum canal encontrado
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-sm font-medium mb-2 block">Atendente</Label>
          <Select
            value={selectedAgents.length > 0 ? selectedAgents[0] : "all"}
            onValueChange={(value) => {
              if (value === "all") {
                setSelectedAgents([])
              } else {
                setSelectedAgents([value])
              }
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos os atendentes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os atendentes</SelectItem>
              {agents.length > 0 ? (
                agents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    {agent.name}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="none" disabled>
                  Nenhum atendente encontrado
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-sm font-medium mb-2 block">Departamento</Label>
          <Select
            value={selectedDepartmentId || "all"}
            onValueChange={(value) => {
              setSelectedDepartmentId(value === "all" ? null : value)
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos os departamentos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os departamentos</SelectItem>
              {departments.length > 0 ? (
                departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.name}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="none" disabled>
                  Nenhum departamento encontrado
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}

