"use client"

import { useState, useEffect } from "react"
import { ChartCard } from "@/components/ui/chart-card"
import { Button } from "@/components/ui/button"
import { getRangeLabel, type DashboardRange } from "@/lib/date-range"
import { DailyLineChart } from "./daily-line-chart"
import { DonutChart } from "./donut-chart"
import { HorizontalBarChart } from "./horizontal-bar-chart"
import { TimeLineChart } from "./time-line-chart"
import type {
  NewConversationsMetric,
  ChannelMetric,
  IntentMetric,
  TypeMetric,
  AverageTimeMetric,
  NewContactsMetric,
} from "@/modules/dashboard/metrics"

interface DashboardProChartsProps {
  workspaceId: string
  initialRange?: DashboardRange
}

export function DashboardProCharts({
  workspaceId,
  initialRange = "30d",
}: DashboardProChartsProps) {
  const [range, setRange] = useState<DashboardRange>(initialRange)
  const [loading, setLoading] = useState(true)
  const [newConversations, setNewConversations] = useState<NewConversationsMetric[]>([])
  const [byChannel, setByChannel] = useState<ChannelMetric[]>([])
  const [byIntent, setByIntent] = useState<IntentMetric[]>([])
  const [byType, setByType] = useState<TypeMetric[]>([])
  const [avgFirstResponse, setAvgFirstResponse] = useState<AverageTimeMetric[]>([])
  const [avgDuration, setAvgDuration] = useState<AverageTimeMetric[]>([])
  const [newContacts, setNewContacts] = useState<NewContactsMetric[]>([])

  useEffect(() => {
    fetchData(range)
  }, [range, workspaceId])

  async function fetchData(selectedRange: DashboardRange) {
    setLoading(true)
    try {
      // Buscar todas as métricas em paralelo
      const [
        newConversationsRes,
        byChannelRes,
        byIntentRes,
        byTypeRes,
        avgFirstResponseRes,
        avgDurationRes,
        newContactsRes,
      ] = await Promise.all([
        fetch(`/api/dashboard/new-conversations?range=${selectedRange}`).then((r) => r.json()),
        fetch(`/api/dashboard/by-channel?range=${selectedRange}`).then((r) => r.json()),
        fetch(`/api/dashboard/by-intent?range=${selectedRange}`).then((r) => r.json()),
        fetch(`/api/dashboard/by-type?range=${selectedRange}`).then((r) => r.json()),
        fetch(`/api/dashboard/avg-first-response?range=${selectedRange}`).then((r) => r.json()),
        fetch(`/api/dashboard/avg-duration?range=${selectedRange}`).then((r) => r.json()),
        fetch(`/api/dashboard/new-contacts?range=${selectedRange}`).then((r) => r.json()),
      ])

      setNewConversations(newConversationsRes.data || [])
      setByChannel(byChannelRes.data || [])
      setByIntent(byIntentRes.data || [])
      setByType(byTypeRes.data || [])
      setAvgFirstResponse(avgFirstResponseRes.data || [])
      setAvgDuration(avgDurationRes.data || [])
      setNewContacts(newContactsRes.data || [])
    } catch (error) {
      console.error("[DashboardProCharts] Erro ao carregar dados:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header com seletor de período */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Análise Detalhada</h2>
          <p className="text-sm text-muted-foreground">
            Métricas e gráficos do período selecionado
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

      {/* Grid de gráficos - Layout responsivo */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {/* 1. Atendimentos Novos (linha) */}
        <ChartCard
          title="Atendimentos Novos"
          description="Evolução diária de conversas iniciadas"
          isLoading={loading}
          isEmpty={!loading && newConversations.length === 0}
        >
          {!loading && newConversations.length > 0 ? (
            <DailyLineChart
              data={newConversations.map((item) => ({
                date: item.dateLabel,
                dateISO: item.dateISO,
                total: item.total,
              }))}
              loading={false}
            />
          ) : (
            <div className="h-[280px] flex items-center justify-center text-muted-foreground px-4">
              {loading ? "Carregando..." : "Ainda não há dados para este período."}
            </div>
          )}
        </ChartCard>

        {/* 2. Atendimentos por Canal (donut) */}
        <ChartCard
          title="Atendimentos por Canal"
          description="Distribuição de conversas por canal de comunicação"
          isLoading={loading}
          isEmpty={!loading && byChannel.length === 0}
        >
          <DonutChart
            data={byChannel.map((item, index) => ({
              id: item.channelId,
              label: item.channelName,
              total: item.total,
            }))}
            loading={loading}
            title=""
            emptyMessage="Ainda não há dados para este período."
          />
        </ChartCard>

        {/* 3. Atendimentos por Intenção (barras horizontais) */}
        <ChartCard
          title="Atendimentos por Intenção"
          description="Distribuição de conversas por intenção/tag"
          isLoading={loading}
          isEmpty={!loading && byIntent.length === 0}
        >
          <HorizontalBarChart
            data={byIntent.map((item) => ({
              label: item.label,
              total: item.total,
              percentage: item.percentage,
            }))}
            loading={loading}
          />
        </ChartCard>

        {/* 4. Atendimentos por Tipo (barras horizontais) */}
        <ChartCard
          title="Atendimentos por Tipo"
          description="Distribuição de conversas por tipo/campanha"
          isLoading={loading}
          isEmpty={!loading && byType.length === 0}
        >
          <HorizontalBarChart
            data={byType.map((item) => ({
              label: item.label,
              total: item.total,
            }))}
            loading={loading}
            color="#34D399"
          />
        </ChartCard>

        {/* 5. Tempo médio de 1ª resposta (linha) */}
        <ChartCard
          title="Tempo Médio de 1ª Resposta"
          description="Tempo médio entre primeira mensagem do cliente e primeira resposta"
          isLoading={loading}
          isEmpty={!loading && avgFirstResponse.length === 0}
        >
          <TimeLineChart
            data={avgFirstResponse}
            loading={loading}
            title="Tempo médio de 1ª resposta"
            color="#FBBF24"
          />
        </ChartCard>

        {/* 6. Tempo médio de atendimento (linha) */}
        <ChartCard
          title="Tempo Médio de Atendimento"
          description="Duração média das conversas (do início ao fim)"
          isLoading={loading}
          isEmpty={!loading && avgDuration.length === 0}
        >
          <TimeLineChart
            data={avgDuration}
            loading={loading}
            title="Tempo médio de atendimento"
            color="#F97373"
          />
        </ChartCard>

        {/* 7. Contatos Novos (linha) */}
        <ChartCard
          title="Contatos Novos"
          description="Evolução diária de novos contatos criados"
          isLoading={loading}
          isEmpty={!loading && newContacts.length === 0}
        >
          {!loading && newContacts.length > 0 ? (
            <DailyLineChart
              data={newContacts.map((item) => ({
                date: item.dateLabel,
                dateISO: item.dateISO,
                total: item.total,
              }))}
              loading={false}
            />
          ) : (
            <div className="h-[280px] flex items-center justify-center text-muted-foreground px-4">
              {loading ? "Carregando..." : "Ainda não há dados para este período."}
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

