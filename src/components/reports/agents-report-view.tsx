"use client"

import { useState, useEffect } from "react"
import { AgentFilters } from "@/components/reports/agent-filters"
import { AgentSummaryCards } from "@/components/reports/agent-summary-cards"
import { AgentTable } from "@/components/reports/agent-table"
import { getAgentsPerformanceReport } from "@/modules/reports/agent-performance"
import type { AgentsPerformanceReport } from "@/modules/reports/agent-performance"
import type { DashboardRange } from "@/lib/date-range"
import { getRangeDates } from "@/lib/date-range"

interface AgentsReportViewProps {
  workspaceId: string
  channels: Array<{ id: string; name: string; type: string }>
  agents: Array<{ id: string; name: string; email: string | null }>
  departments: Array<{ id: string; name: string; color: string | null }>
}

export function AgentsReportView({
  workspaceId,
  channels,
  agents,
  departments,
}: AgentsReportViewProps) {

  const [report, setReport] = useState<AgentsPerformanceReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [filters, setFilters] = useState<{
    range: DashboardRange | "custom"
    from: Date
    to: Date
    channelIds?: string[]
    agentIds?: string[]
    departmentId?: string | null
  }>(() => {
    const { from, to } = getRangeDates("30d")
    return {
      range: "30d",
      from,
      to,
    }
  })

  // Carregar relatório quando filtros mudarem
  useEffect(() => {
    async function loadReport() {
      setIsLoading(true)
      try {
        const result = await getAgentsPerformanceReport({
          workspaceId,
          from: filters.from,
          to: filters.to,
          channelIds: filters.channelIds,
          agentIds: filters.agentIds,
          departmentId: filters.departmentId,
        })
        setReport(result)
      } catch (error) {
        console.error("[AgentsReport] Erro ao carregar relatório:", error)
        setReport({
          summary: {
            totalAgents: 0,
            totalConversations: 0,
            avgFirstResponseTimeMs: null,
            avgResolutionTimeMs: null,
          },
          rows: [],
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadReport()
  }, [workspaceId, filters.from, filters.to, filters.channelIds, filters.agentIds, filters.departmentId])

  const handleFiltersChange = (newFilters: {
    range: DashboardRange | "custom"
    from: Date
    to: Date
    channelIds?: string[]
    agentIds?: string[]
    departmentId?: string | null
  }) => {
    setFilters(newFilters)
  }


  return (
    <>
      <AgentFilters
        onFiltersChange={handleFiltersChange}
        channels={channels}
        agents={agents}
        departments={departments}
      />

      {isLoading && !report ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-muted animate-pulse rounded" />
            ))}
          </div>
          <div className="h-64 bg-muted animate-pulse rounded" />
        </div>
      ) : report ? (
        <>
          <AgentSummaryCards summary={report.summary} isLoading={isLoading} />
          <AgentTable rows={report.rows} isLoading={isLoading} />
        </>
      ) : (
        <div className="border rounded-lg p-8 text-center">
          <p className="text-muted-foreground">
            Carregando relatório...
          </p>
        </div>
      )}
    </>
  )
}

