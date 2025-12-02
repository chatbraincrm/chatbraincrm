"use client"

import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import type { DepartmentsDailySeries } from "@/modules/reports/departments-metrics"
import { Card, CardContent } from "@/components/ui/card"

interface DepartmentsLineChartProps {
  data: DepartmentsDailySeries[]
  isLoading: boolean
}

export function DepartmentsLineChart({
  data,
  isLoading,
}: DepartmentsLineChartProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="h-[280px] flex items-center justify-center text-muted-foreground">
            Carregando...
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="h-[280px] flex items-center justify-center text-muted-foreground px-4">
            Nenhuma conversa encontrada para este período e filtros selecionados.
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="h-[280px] flex flex-col">
          <div className="mb-3 font-medium text-sm">
            Evolução Diária de Conversas
          </div>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="dateFormatted"
                  tick={{ fontSize: 12 }}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value, _name, props) => {
                    const v = value as number
                    const dateLabel = props.payload?.dateFormatted || ""
                    return [`${v} conversas`, dateLabel]
                  }}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="totalConversations"
                  stroke="#5B8DEF"
                  strokeWidth={2}
                  dot={false}
                  name="Conversas"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

