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
import type { DailyMetric } from "@/modules/dashboard/analytics"

interface DailyLineChartProps {
  data: DailyMetric[]
  loading: boolean
}

export function DailyLineChart({ data, loading }: DailyLineChartProps) {
  if (loading) {
    return (
      <div className="h-[280px] flex items-center justify-center text-muted-foreground">
        Carregando...
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center text-muted-foreground px-4">
        Ainda não há dados para este período.
      </div>
    )
  }

  const chartData = data.map((item) => ({
    ...item,
    label: format(new Date(item.dateISO), "dd/MM", { locale: ptBR }),
  }))

  return (
    <div className="h-[280px] flex flex-col">
      <div className="mb-3 font-medium text-sm">Atendimentos por dia</div>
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
              formatter={(value, _name, props) => {
                const v = value as number
                const dateLabel = props.payload?.dateISO
                  ? format(
                      new Date(props.payload.dateISO),
                      "dd/MM/yyyy",
                      { locale: ptBR }
                    )
                  : ""
                return [`${v} atendimentos`, dateLabel]
              }}
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Line
              type="monotone"
              dataKey="total"
              stroke="#5B8DEF"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

