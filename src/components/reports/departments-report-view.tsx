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
import { getDepartmentsReport } from "@/modules/reports/departments-metrics"
import type { DepartmentsReportMetrics } from "@/modules/reports/departments-metrics"
import { DepartmentsSummaryCards } from "@/components/reports/departments-summary-cards"
import { DepartmentsDonutChart } from "@/components/reports/departments-donut-chart"
import { DepartmentsLineChart } from "@/components/reports/departments-line-chart"
import { DepartmentsTable } from "@/components/reports/departments-table"
import { Download } from "lucide-react"

interface DepartmentsReportViewProps {
  workspaceId: string
  channels: Array<{ id: string; name: string; type: string }>
  departments: Array<{ id: string; name: string; color: string | null }>
}

export function DepartmentsReportView({
  workspaceId,
  channels,
  departments,
}: DepartmentsReportViewProps) {
  const [range, setRange] = useState<DashboardRange | "custom">("30d")
  const [from, setFrom] = useState<Date | undefined>(undefined)
  const [to, setTo] = useState<Date | undefined>(undefined)
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(
    null
  )
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(
    null
  )

  const [report, setReport] = useState<DepartmentsReportMetrics | null>(null)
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

        const result = await getDepartmentsReport({
          workspaceId,
          startDate,
          endDate,
          channelId: selectedChannelId || null,
          departmentId: selectedDepartmentId,
        })

        setReport(result)
      } catch (error) {
        console.error("[DepartmentsReport] Erro ao carregar dados:", error)
        setReport({
          cards: {
            totalConversations: 0,
            totalMessages: 0,
            aiPercentage: 0,
            humanRequests: 0,
          },
          departments: [],
          donutData: [],
          dailySeries: [],
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [workspaceId, range, from, to, selectedChannelId, selectedDepartmentId])

  const handleRangeChange = (newRange: DashboardRange | "custom") => {
    setRange(newRange)
    if (newRange !== "custom") {
      setFrom(undefined)
      setTo(undefined)
    }
  }

  const getExportUrl = () => {
    let startDate: Date
    let endDate: Date

    if (range === "custom" && from && to) {
      startDate = from
      endDate = to
    } else {
      const dates = getRangeDates(range)
      startDate = dates.from
      endDate = dates.to
    }

    const params = new URLSearchParams({
      workspaceId,
      from: startDate.toISOString(),
      to: endDate.toISOString(),
      ...(selectedChannelId && { channelId: selectedChannelId }),
      ...(selectedDepartmentId && { departmentId: selectedDepartmentId }),
    })

    return `/app/reports/departments/export?${params.toString()}`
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-sm font-medium mb-2 block">Canal</Label>
            <Select
              value={selectedChannelId || "all"}
              onValueChange={(value) => {
                setSelectedChannelId(value === "all" ? null : value)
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
        <DepartmentsSummaryCards cards={report.cards} isLoading={isLoading} />
      )}

      {/* Gráficos */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {report && (
          <>
            <DepartmentsDonutChart
              data={report.donutData}
              isLoading={isLoading}
            />
            <DepartmentsLineChart
              data={report.dailySeries}
              isLoading={isLoading}
            />
          </>
        )}
      </div>

      {/* Tabela */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Detalhamento por Departamento</h2>
          {report && report.departments.length > 0 && (
            <a href={getExportUrl()} download>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </a>
          )}
        </div>
        {report && (
          <DepartmentsTable data={report.departments} isLoading={isLoading} />
        )}
      </div>
    </div>
  )
}

