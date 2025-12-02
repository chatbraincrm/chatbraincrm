"use client"

import { useState, useEffect } from "react"
import { ChartCard } from "@/components/ui/chart-card"
import { Button } from "@/components/ui/button"
import { getDashboardAnalyticsForCurrentWorkspace } from "@/modules/dashboard/analytics"
import type { DashboardAnalytics } from "@/modules/dashboard/analytics"
import type { DashboardRange } from "@/lib/date-range"
import { getRangeLabel } from "@/lib/date-range"
import { DonutChart } from "@/components/dashboard/donut-chart"
import { DailyLineChart } from "@/components/dashboard/daily-line-chart"
import { PlatformLineChart } from "@/components/dashboard/platform-line-chart"

interface DashboardAnalyticsChartsProps {
  workspaceId: string
}

export function DashboardAnalyticsCharts({
  workspaceId,
}: DashboardAnalyticsChartsProps) {
  const [range, setRange] = useState<DashboardRange>("30d")
  const [data, setData] = useState<DashboardAnalytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalytics(range)
  }, [range])

  async function fetchAnalytics(selectedRange: DashboardRange) {
    setLoading(true)
    try {
      const result = await getDashboardAnalyticsForCurrentWorkspace(
        selectedRange
      )
      console.log("[dashboard] analytics result", {
        range: selectedRange,
        departments: result.departments.length,
        agents: result.agents.length,
        daily: result.daily.length,
        platforms: result.platforms.length,
        result,
      })
      setData(result)
    } catch (error) {
      console.error("[dashboard] error loading analytics", error)
      setData({
        departments: [],
        agents: [],
        daily: [],
        platforms: [],
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header com seletor de período */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Visão Analítica</h2>
          <p className="text-sm text-muted-foreground">
            Análise detalhada de atendimentos e canais
          </p>
        </div>
        <div className="flex gap-2">
          {(["7d", "30d", "90d"] as DashboardRange[]).map((r) => (
            <Button
              key={r}
              variant={range === r ? "default" : "outline"}
              size="sm"
              onClick={() => setRange(r)}
              disabled={loading}
            >
              {getRangeLabel(r)}
            </Button>
          ))}
        </div>
      </div>

      {/* Grid de gráficos 2x2 */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {/* Gráfico 1: Atendimentos por departamento (Donut) */}
        <ChartCard
          title="Atendimentos por Departamento"
          description="Atendimentos iniciados por departamento no período"
          isLoading={loading}
          isEmpty={!loading && (!data || data.departments.length === 0)}
        >
          <DonutChart
            data={data?.departments ?? []}
            loading={loading}
            title=""
            emptyMessage="Ainda não há dados para este período."
          />
        </ChartCard>

        {/* Gráfico 2: Atendimentos por atendente (Donut) */}
        <ChartCard
          title="Atendimentos por Atendente"
          description="Atendimentos iniciados por atendentes no período"
          isLoading={loading}
          isEmpty={!loading && (!data || data.agents.length === 0)}
        >
          <DonutChart
            data={data?.agents ?? []}
            loading={loading}
            title=""
            emptyMessage="Ainda não há dados para este período."
          />
        </ChartCard>

        {/* Gráfico 3: Atendimentos por dia (Linha) */}
        <ChartCard
          title="Atendimentos por Dia"
          description="Evolução diária de atendimentos no período selecionado"
          isLoading={loading}
          isEmpty={!loading && (!data || data.daily.length === 0)}
        >
          <DailyLineChart data={data?.daily ?? []} loading={loading} />
        </ChartCard>

        {/* Gráfico 4: Atendimentos por plataforma (Linha multi-série) */}
        <ChartCard
          title="Atendimentos por Plataforma"
          description="Evolução de atendimentos por canal/plataforma"
          isLoading={loading}
          isEmpty={
            !loading &&
            (!data || data.platforms.length === 0)
          }
        >
          <PlatformLineChart data={data?.platforms ?? []} loading={loading} />
        </ChartCard>
      </div>
    </div>
  )
}
