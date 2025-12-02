"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

export interface HorizontalBarData {
  label: string
  total: number
  percentage?: number
}

interface HorizontalBarChartProps {
  data: HorizontalBarData[]
  loading: boolean
  dataKey?: string
  color?: string
}

export function HorizontalBarChart({
  data,
  loading,
  dataKey = "total",
  color = "#5B8DEF",
}: HorizontalBarChartProps) {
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

  // Ordenar por total (maior para menor)
  const sortedData = [...data].sort((a, b) => b.total - a.total)

  return (
    <div className="h-[280px] flex flex-col">
      <div className="flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sortedData}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis type="number" className="text-xs" tick={{ fill: "currentColor", fontSize: 11 }} />
            <YAxis
              type="category"
              dataKey="label"
              width={120}
              className="text-xs"
              tick={{ fill: "currentColor", fontSize: 11 }}
            />
            <Tooltip
              formatter={(value, _name, props) => {
                const v = value as number
                const percentage = props.payload?.percentage
                  ? `${props.payload.percentage}%`
                  : ""
                return [`${v}${percentage ? ` (${percentage})` : ""}`, props.payload?.label || ""]
              }}
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey={dataKey} fill={color} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

