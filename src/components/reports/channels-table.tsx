"use client"

import { useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ChannelSummaryMetric } from "@/modules/reports/channel-metrics"

const channelTypeLabels: Record<string, string> = {
  WHATSAPP_OFFICIAL: "WhatsApp Oficial",
  WHATSAPP_UNOFFICIAL: "WhatsApp",
  INSTAGRAM_DM: "Instagram",
  FACEBOOK_MESSENGER: "Facebook Messenger",
  INTERNAL_WEBCHAT: "Webchat",
}

interface ChannelsTableProps {
  data: ChannelSummaryMetric[]
  isLoading?: boolean
}

export function ChannelsTable({ data, isLoading = false }: ChannelsTableProps) {
  const [sortBy, setSortBy] = useState<keyof ChannelSummaryMetric>("conversations")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  const handleSort = (column: keyof ChannelSummaryMetric) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(column)
      setSortOrder("desc")
    }
  }

  const sortedData = [...data].sort((a, b) => {
    const aVal = a[sortBy]
    const bVal = b[sortBy]

    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortOrder === "asc" ? aVal - bVal : bVal - aVal
    }

    return 0
  })

  if (isLoading) {
    return (
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <TableHead key={i}>
                  <div className="h-4 bg-muted animate-pulse rounded" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {[1, 2, 3].map((i) => (
              <TableRow key={i}>
                {[1, 2, 3, 4, 5, 6, 7].map((j) => (
                  <TableCell key={j}>
                    <div className="h-4 bg-muted animate-pulse rounded" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="border rounded-lg p-8 text-center">
        <p className="text-muted-foreground">
          Nenhum dado encontrado para o período selecionado.
        </p>
      </div>
    )
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Canal</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead
              className="cursor-pointer hover:bg-muted/50 text-right"
              onClick={() => handleSort("conversations")}
            >
              Conversas
              {sortBy === "conversations" && (
                <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
              )}
            </TableHead>
            <TableHead
              className="cursor-pointer hover:bg-muted/50 text-right"
              onClick={() => handleSort("messages")}
            >
              Mensagens
              {sortBy === "messages" && (
                <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
              )}
            </TableHead>
            <TableHead className="text-right">Mensagens da IA</TableHead>
            <TableHead className="text-right">Mensagens Humanas</TableHead>
            <TableHead className="text-right">Pedidos de Humano</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedData.map((metric) => (
            <TableRow key={metric.channelId}>
              <TableCell className="font-medium">
                {metric.channelName}
              </TableCell>
              <TableCell>
                {channelTypeLabels[metric.channelType] || metric.channelType}
              </TableCell>
              <TableCell className="text-right">
                {metric.conversations}
              </TableCell>
              <TableCell className="text-right">{metric.messages}</TableCell>
              <TableCell className="text-right">{metric.iaMessages}</TableCell>
              <TableCell className="text-right">
                {metric.humanMessages}
              </TableCell>
              <TableCell className="text-right">
                {metric.humanRequests}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

