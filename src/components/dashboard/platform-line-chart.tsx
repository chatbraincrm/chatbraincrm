"use client"

import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { PlatformDailyMetric } from "@/modules/dashboard/analytics"

const COLORS = [
  "#5B8DEF",
  "#34D399",
  "#FBBF24",
  "#F97373",
  "#A855F7",
  "#0EA5E9",
  "#EC4899",
  "#14B8A6",
]

interface PlatformLineChartProps {
  data: PlatformDailyMetric[]
  loading: boolean
}

export function PlatformLineChart({
  data,
  loading,
}: PlatformLineChartProps) {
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

  // Extrair todas as plataformas únicas
  const platforms = new Set<string>()
  data.forEach((item) => {
    Object.keys(item).forEach((key) => {
      if (key !== "date" && key !== "dateISO" && key !== "total") {
        platforms.add(key)
      }
    })
  })

  const platformArray = Array.from(platforms)

  if (platformArray.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center text-muted-foreground px-4">
        Ainda não há dados de plataformas para este período.
      </div>
    )
  }

  const chartData = data.map((item) => ({
    ...item,
    label: format(new Date(item.dateISO), "dd/MM", { locale: ptBR }),
  }))

  return (
    <div className="h-[280px] flex flex-col">
      <div className="mb-3 font-medium text-sm">Atendimentos por plataforma</div>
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
                return [`${v} atendimentos`, name]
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
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {platformArray.map((platform, index) => (
              <Line
                key={platform}
                type="monotone"
                dataKey={platform}
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={2}
                name={platform}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

