"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Inbox, MessageSquare, UserCheck, Bot } from "lucide-react"
import type { DashboardMetrics } from "@/modules/dashboard/metrics"
import type { DashboardSummaryCards } from "@/modules/dashboard/metrics"

interface DashboardMetricsProps {
  metrics: DashboardMetrics
  summary?: DashboardSummaryCards
}

export function DashboardMetrics({ metrics, summary }: DashboardMetricsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {/* Card 1: Atendimentos Novos (Hoje) */}
      <Card className="bg-card border border-border shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Atendimentos Novos (Hoje)
          </CardTitle>
          <Inbox className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-foreground">
            {summary?.newConversationsToday ?? metrics.conversationsToday}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Conversas iniciadas hoje
          </p>
        </CardContent>
      </Card>

      {/* Card 2: Conversas no Período */}
      <Card className="bg-card border border-border shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Conversas no Período
          </CardTitle>
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-foreground">
            {summary?.totalConversationsInPeriod ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Total de conversas no período selecionado
          </p>
        </CardContent>
      </Card>

      {/* Card 3: Mensagens Totais no Período */}
      <Card className="bg-card border border-border shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Mensagens Totais
          </CardTitle>
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-foreground">
            {summary?.totalMessagesInPeriod ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Total de mensagens no período
          </p>
        </CardContent>
      </Card>

      {/* Card 4: % Mensagens da IA */}
      <Card className="bg-card border border-border shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            % Mensagens da IA
          </CardTitle>
          <Bot className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-foreground">
            {summary?.aiMessagesPercentage ?? 0}%
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Porcentagem de mensagens da IA
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

