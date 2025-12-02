"use client"

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts"
import type { ChannelSummaryMetric } from "@/modules/reports/channel-metrics"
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

interface ChannelsDonutChartProps {
  data: ChannelSummaryMetric[]
  isLoading?: boolean
}

export function ChannelsDonutChart({
  data,
  isLoading = false,
}: ChannelsDonutChartProps) {
  const chartData = data.map((item) => ({
    id: item.channelId,
    label: item.channelName,
    value: item.conversations,
  }))

  const total = chartData.reduce((sum, item) => sum + item.value, 0)

  return (
    <ChartCard
      title="Conversas por Canal"
      description="Distribuição de conversas por canal no período"
      isLoading={isLoading}
      isEmpty={!isLoading && chartData.length === 0}
      emptyMessage="Ainda não há dados para este período."
    >
      {chartData.length > 0 && (
        <div className="h-[280px] flex flex-col">
          <div className="flex-1 flex gap-4">
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={entry.id}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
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
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="w-40 space-y-2 text-sm overflow-y-auto">
              {chartData.map((item, index) => {
                const percent = total
                  ? ((item.value / total) * 100).toFixed(1)
                  : "0"
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span
                        className="inline-block h-3 w-3 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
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
      )}
    </ChartCard>
  )
}

