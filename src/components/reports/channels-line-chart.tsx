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
import type { ChannelDailyMetric } from "@/modules/reports/channel-metrics"
import { ChartCard } from "@/components/ui/chart-card"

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

interface ChannelsLineChartProps {
  data: ChannelDailyMetric[]
  isLoading?: boolean
}

export function ChannelsLineChart({
  data,
  isLoading = false,
}: ChannelsLineChartProps) {
  // Agrupar dados por data e criar séries por canal
  const channelNames = Array.from(new Set(data.map((d) => d.channelName)))
  const dates = Array.from(new Set(data.map((d) => d.dateISO))).sort()

  const chartData = dates.map((dateISO) => {
    const result: any = {
      date: format(new Date(dateISO), "dd/MM", { locale: ptBR }),
      dateISO,
    }

    channelNames.forEach((channelName) => {
      const metric = data.find(
        (d) => d.dateISO === dateISO && d.channelName === channelName
      )
      result[channelName] = metric?.totalConversations || 0
    })

    return result
  })

  return (
    <ChartCard
      title="Conversas por Dia"
      description="Evolução diária de conversas por canal no período"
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
                  dataKey="date"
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
                    return [`${v} conversas`, name]
                  }}
                  labelFormatter={(value) => {
                    const item = chartData.find((d) => d.date === value)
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
                {channelNames.map((channelName, index) => (
                  <Line
                    key={channelName}
                    type="monotone"
                    dataKey={channelName}
                    stroke={COLORS[index % COLORS.length]}
                    strokeWidth={2}
                    name={channelName}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ChartCard>
  )
}

