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
import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { AgentPerformanceRow } from "@/modules/reports/agent-performance"

interface AgentTableProps {
  rows: AgentPerformanceRow[]
  isLoading?: boolean
}

function formatTime(ms: number | null): string {
  if (ms === null || ms === 0) return "N/A"
  
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  
  if (hours > 0) {
    const remainingMinutes = minutes % 60
    const remainingSeconds = seconds % 60
    return `${hours}:${String(remainingMinutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`
  } else if (minutes > 0) {
    const remainingSeconds = seconds % 60
    return `${minutes}min ${remainingSeconds}s`
  } else {
    return `${seconds}s`
  }
}

function formatTimeSeconds(ms: number | null): string {
  if (ms === null || ms === 0) return "0"
  return Math.round(ms / 1000).toString()
}

function exportToCSV(rows: AgentPerformanceRow[]) {
  const headers = [
    "Atendente",
    "Conversas",
    "Mensagens",
    "Pedidos de Humano",
    "Tempo médio primeira resposta (s)",
    "Tempo médio resolução (s)",
    "Última conversa",
  ]

  const csvRows = [
    headers.join(","),
    ...rows.map((row) => {
      const percentage =
        row.totalConversations > 0
          ? ((row.totalHumanRequests / row.totalConversations) * 100).toFixed(1)
          : "0"
      return [
        `"${row.agentName}"`,
        row.totalConversations,
        row.totalMessages,
        row.totalHumanRequests,
        formatTimeSeconds(row.avgFirstResponseTimeMs),
        formatTimeSeconds(row.avgResolutionTimeMs),
        row.lastConversationAt
          ? format(row.lastConversationAt, "dd/MM/yyyy HH:mm", { locale: ptBR })
          : "N/A",
      ].join(",")
    }),
  ]

  const csvContent = csvRows.join("\n")
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)
  
  link.setAttribute("href", url)
  link.setAttribute(
    "download",
    `relatorio-atendentes-${format(new Date(), "yyyy-MM-dd")}.csv`
  )
  link.style.visibility = "hidden"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function AgentTable({ rows, isLoading = false }: AgentTableProps) {
  const [sortBy, setSortBy] = useState<keyof AgentPerformanceRow>("totalConversations")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  const handleSort = (column: keyof AgentPerformanceRow) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(column)
      setSortOrder("desc")
    }
  }

  const sortedRows = [...rows].sort((a, b) => {
    const aVal = a[sortBy]
    const bVal = b[sortBy]

    if (aVal === null || aVal === undefined) return 1
    if (bVal === null || bVal === undefined) return -1

    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortOrder === "asc" ? aVal - bVal : bVal - aVal
    }

    if (aVal instanceof Date && bVal instanceof Date) {
      return sortOrder === "asc"
        ? aVal.getTime() - bVal.getTime()
        : bVal.getTime() - aVal.getTime()
    }

    return 0
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button disabled>
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <TableHead key={i}>
                    <div className="h-4 bg-muted animate-pulse rounded" />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1, 2, 3].map((i) => (
                <TableRow key={i}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((j) => (
                    <TableCell key={j}>
                      <div className="h-4 bg-muted animate-pulse rounded" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button disabled>
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
        <div className="border rounded-lg p-8 text-center">
          <p className="text-muted-foreground">
            Nenhum atendimento encontrado para os filtros selecionados.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => exportToCSV(rows)}>
          <Download className="mr-2 h-4 w-4" />
          Exportar CSV
        </Button>
      </div>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort("agentName")}
              >
                Atendente
                {sortBy === "agentName" && (
                  <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                )}
              </TableHead>
              <TableHead
                className="cursor-pointer hover:bg-muted/50 text-right"
                onClick={() => handleSort("totalConversations")}
              >
                Conversas
                {sortBy === "totalConversations" && (
                  <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                )}
              </TableHead>
              <TableHead
                className="cursor-pointer hover:bg-muted/50 text-right"
                onClick={() => handleSort("totalMessages")}
              >
                Mensagens
                {sortBy === "totalMessages" && (
                  <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                )}
              </TableHead>
              <TableHead className="text-right">Pedidos de Humano</TableHead>
              <TableHead
                className="cursor-pointer hover:bg-muted/50 text-right"
                onClick={() => handleSort("avgFirstResponseTimeMs")}
              >
                Tempo Médio 1ª Resposta
                {sortBy === "avgFirstResponseTimeMs" && (
                  <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                )}
              </TableHead>
              <TableHead
                className="cursor-pointer hover:bg-muted/50 text-right"
                onClick={() => handleSort("avgResolutionTimeMs")}
              >
                Tempo Médio Resolução
                {sortBy === "avgResolutionTimeMs" && (
                  <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                )}
              </TableHead>
              <TableHead className="text-right">% Pedidos Humano</TableHead>
              <TableHead
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort("lastConversationAt")}
              >
                Última Conversa
                {sortBy === "lastConversationAt" && (
                  <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                )}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedRows.map((row) => {
              const percentage =
                row.totalConversations > 0
                  ? ((row.totalHumanRequests / row.totalConversations) * 100).toFixed(1)
                  : "0"
              return (
                <TableRow key={row.agentId}>
                  <TableCell className="font-medium">{row.agentName}</TableCell>
                  <TableCell className="text-right">{row.totalConversations}</TableCell>
                  <TableCell className="text-right">{row.totalMessages}</TableCell>
                  <TableCell className="text-right">{row.totalHumanRequests}</TableCell>
                  <TableCell className="text-right">
                    {formatTime(row.avgFirstResponseTimeMs)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatTime(row.avgResolutionTimeMs)}
                  </TableCell>
                  <TableCell className="text-right">{percentage}%</TableCell>
                  <TableCell>
                    {row.lastConversationAt
                      ? format(row.lastConversationAt, "dd/MM/yyyy HH:mm", {
                          locale: ptBR,
                        })
                      : "N/A"}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

