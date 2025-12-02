"use client"

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"
import type { DepartmentsDonutData } from "@/modules/reports/departments-metrics"
import { Card, CardContent } from "@/components/ui/card"

const DEFAULT_COLORS = [
  "#5B8DEF",
  "#34D399",
  "#FBBF24",
  "#F97373",
  "#A855F7",
  "#0EA5E9",
  "#EC4899",
  "#14B8A6",
]

interface DepartmentsDonutChartProps {
  data: DepartmentsDonutData[]
  isLoading: boolean
}

export function DepartmentsDonutChart({
  data,
  isLoading,
}: DepartmentsDonutChartProps) {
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

  const total = data.reduce((acc, item) => acc + item.value, 0)

  // Preparar dados para o gráfico (usando DonutMetric format)
  const chartData = data.map((item) => ({
    id: item.departmentId || `no-dept-${item.name}`,
    label: item.name,
    total: item.value,
    color: item.color,
  }))

  return (
    <Card>
      <CardContent className="p-6">
        <div className="h-[280px] flex flex-col">
          <div className="mb-3 font-medium text-sm">
            Distribuição de Conversas por Departamento
          </div>
          <div className="flex-1 flex gap-4">
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="total"
                    nameKey="label"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {chartData.map((entry, index) => {
                      // Usar cor do departamento se disponível, senão usar cor padrão
                      const fillColor = entry.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]
                      return <Cell key={entry.id} fill={fillColor} />
                    })}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, props) => {
                      const v = value as number
                      const percent = total
                        ? ((v / total) * 100).toFixed(1) + "%"
                        : "0%"
                      return [
                        `${v} conversas (${percent})`,
                        props.payload?.label || "",
                      ]
                    }}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="w-40 space-y-2 text-sm overflow-y-auto">
              {chartData.map((item, index) => {
                const percent = total
                  ? ((item.total / total) * 100).toFixed(1)
                  : "0"
                const fillColor = item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span
                        className="inline-block h-3 w-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: fillColor }}
                      />
                      <span className="truncate text-xs" title={item.label}>
                        {item.label}
                      </span>
                    </div>
                    <span className="text-muted-foreground text-xs flex-shrink-0">
                      {percent}%
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

