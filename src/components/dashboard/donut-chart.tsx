"use client"

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"
import type { DonutMetric } from "@/modules/dashboard/analytics"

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

interface DonutChartProps {
  data: DonutMetric[]
  loading: boolean
  title: string
  emptyMessage: string
}

export function DonutChart({
  data,
  loading,
  title,
  emptyMessage,
}: DonutChartProps) {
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
        {emptyMessage}
      </div>
    )
  }

  const total = data.reduce((acc, item) => acc + item.total, 0)

  return (
    <div className="h-[280px] flex flex-col">
      <div className="mb-3 font-medium text-sm">{title}</div>
      <div className="flex-1 flex gap-4">
        <div className="flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="total"
                nameKey="label"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
              >
                {data.map((entry, index) => (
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
                    `${v} atendimentos (${percent})`,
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
          {data.map((item, index) => {
            const percent = total
              ? ((item.total / total) * 100).toFixed(1)
              : "0"
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span
                    className="inline-block h-3 w-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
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
  )
}

