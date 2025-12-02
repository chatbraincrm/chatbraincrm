"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import type { DepartmentSummaryMetric } from "@/modules/reports/departments-metrics"

interface DepartmentsTableProps {
  data: DepartmentSummaryMetric[]
  isLoading: boolean
}

export function DepartmentsTable({
  data,
  isLoading,
}: DepartmentsTableProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center py-8 text-muted-foreground">
            Nenhuma conversa encontrada para este período e filtros selecionados.
          </div>
        </CardContent>
      </Card>
    )
  }

  const formatTime = (ms: number | null | undefined) => {
    if (!ms) return "N/A"
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`
    }
    if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`
    }
    return `${seconds}s`
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Departamento</TableHead>
                <TableHead className="text-right">Conversas</TableHead>
                <TableHead className="text-right">Mensagens</TableHead>
                <TableHead className="text-right">% Mensagens da IA</TableHead>
                <TableHead className="text-right">Pedidos de Humano</TableHead>
                <TableHead className="text-right">Tempo Médio Resolução</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((dept) => (
                <TableRow key={dept.departmentId || `no-dept-${dept.name}`}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {dept.color && (
                        <span
                          className="inline-block h-3 w-3 rounded-full"
                          style={{ backgroundColor: dept.color }}
                        />
                      )}
                      <span className="font-medium">{dept.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{dept.conversations}</TableCell>
                  <TableCell className="text-right">{dept.messages}</TableCell>
                  <TableCell className="text-right">
                    {dept.aiMessagesPercentage}%
                  </TableCell>
                  <TableCell className="text-right">{dept.humanRequests}</TableCell>
                  <TableCell className="text-right">
                    {formatTime(dept.avgResolutionTimeMs)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

