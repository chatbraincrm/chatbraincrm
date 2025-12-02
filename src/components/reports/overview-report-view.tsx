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
import { OverviewSummaryCards } from "@/components/reports/overview-summary-cards"
import { OverviewDailyChart } from "@/components/reports/overview-daily-chart"
import { OverviewDailyTable } from "@/components/reports/overview-daily-table"
import { getOverviewReport } from "@/modules/reports/overview"
import type { OverviewReport } from "@/modules/reports/overview"

interface OverviewReportViewProps {
  workspaceId: string
  channels: Array<{ id: string; name: string; type: string }>
  agents: Array<{ id: string; name: string; email: string | null }>
  departments: Array<{ id: string; name: string; color: string | null }>
}

export function OverviewReportView({
  workspaceId,
  channels,
  agents,
  departments,
}: OverviewReportViewProps) {
  const [range, setRange] = useState<DashboardRange | "custom">("30d")
  const [from, setFrom] = useState<Date | undefined>(undefined)
  const [to, setTo] = useState<Date | undefined>(undefined)
  const [selectedChannelId, setSelectedChannelId] = useState<string | undefined>(
    undefined
  )
  const [selectedAgentId, setSelectedAgentId] = useState<string | undefined>(
    undefined
  )
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(
    null
  )

  const [report, setReport] = useState<OverviewReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        let startDate: Date
        let endDate: Date

        if (range === "custom") {
          if (!from || !to) {
            setIsLoading(false)
            return
          }
          startDate = from
          endDate = to
        } else {
          const dates = getRangeDates(range)
          startDate = dates.from
          endDate = dates.to
        }

        const result = await getOverviewReport({
          workspaceId,
          from: startDate,
          to: endDate,
          channelId: selectedChannelId,
          agentUserId: selectedAgentId,
          departmentId: selectedDepartmentId,
        })

        setReport(result)
      } catch (error) {
        console.error("[OverviewReport] Erro ao carregar dados:", error)
        setReport({
          summary: {
            totalConversations: 0,
            totalMessages: 0,
            aiMessagesPercentage: 0,
            humanRequests: 0,
          },
          daily: [],
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [workspaceId, range, from, to, selectedChannelId, selectedAgentId, selectedDepartmentId])

  const handleRangeChange = (newRange: DashboardRange | "custom") => {
    setRange(newRange)
    if (newRange !== "custom") {
      setFrom(undefined)
      setTo(undefined)
    }
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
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
              value={selectedChannelId || "all"}
              onValueChange={(value) => {
                if (value === "all") {
                  setSelectedChannelId(undefined)
                } else {
                  setSelectedChannelId(value)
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
                      {channel.name}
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
              value={selectedAgentId || "all"}
              onValueChange={(value) => {
                if (value === "all") {
                  setSelectedAgentId(undefined)
                } else {
                  setSelectedAgentId(value)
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

      {/* Cards de resumo */}
      {report && (
        <OverviewSummaryCards summary={report.summary} isLoading={isLoading} />
      )}

      {/* Gráfico */}
      {report && (
        <OverviewDailyChart data={report.daily} isLoading={isLoading} />
      )}

      {/* Tabela */}
      {report && (
        <OverviewDailyTable data={report.daily} isLoading={isLoading} />
      )}
    </div>
  )
}

