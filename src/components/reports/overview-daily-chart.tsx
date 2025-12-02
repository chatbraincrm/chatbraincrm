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
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { OverviewDailyRow } from "@/modules/reports/overview"
import { ChartCard } from "@/components/ui/chart-card"

interface OverviewDailyChartProps {
  data: OverviewDailyRow[]
  isLoading?: boolean
}

export function OverviewDailyChart({
  data,
  isLoading = false,
}: OverviewDailyChartProps) {
  const chartData = data.map((row) => ({
    ...row,
    label: row.date,
  }))

  return (
    <ChartCard
      title="Conversas por Dia"
      description="Evolução diária de conversas no período selecionado"
      isLoading={isLoading}
      isEmpty={!isLoading && data.length === 0}
      emptyMessage="Ainda não há dados para este período."
    >
      {data.length > 0 && (
        <div className="h-[280px] flex flex-col">
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="label"
                  className="text-xs"
                  tick={{ fill: "currentColor", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  className="text-xs"
                  tick={{ fill: "currentColor", fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value, name) => {
                    const v = value as number
                    if (name === "conversations") {
                      return [`${v} conversas`, "Conversas"]
                    }
                    return [value, name]
                  }}
                  labelFormatter={(value) => {
                    const item = chartData.find((d) => d.label === value)
                    return item?.dateISO
                      ? format(new Date(item.dateISO), "dd/MM/yyyy", {
                          locale: ptBR,
                        })
                      : value
                  }}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="conversations"
                  stroke="#5B8DEF"
                  strokeWidth={2}
                  name="Conversas"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ChartCard>
  )
}

