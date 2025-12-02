"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { DailyMetrics } from "@/modules/dashboard/metrics"

interface DashboardMetricsTableProps {
  dailyMetrics: DailyMetrics[]
}

export function DashboardMetricsTable({
  dailyMetrics,
}: DashboardMetricsTableProps) {
  if (dailyMetrics.length === 0) {
    return (
      <Card className="bg-card border border-border shadow-sm">
        <CardHeader>
          <CardTitle>Últimos 7 dias</CardTitle>
          <CardDescription>
            Resumo de conversas, pedidos de humano e mensagens da IA
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum dado disponível
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border border-border shadow-sm">
      <CardHeader>
        <CardTitle>Últimos 7 dias</CardTitle>
        <CardDescription>
          Resumo de conversas, pedidos de humano e mensagens da IA
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Data</TableHead>
              <TableHead className="text-right">Conversas</TableHead>
              <TableHead className="text-right">Pedidos de Humano</TableHead>
              <TableHead className="text-right">Mensagens da IA</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dailyMetrics.map((day) => (
              <TableRow key={day.date}>
                <TableCell className="font-medium">{day.dateFormatted}</TableCell>
                <TableCell className="text-right">{day.conversationsCount}</TableCell>
                <TableCell className="text-right">{day.humanRequestsCount}</TableCell>
                <TableCell className="text-right">{day.aiMessagesCount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

