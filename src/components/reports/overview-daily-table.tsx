"use client"

import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Download } from "lucide-react"
import type { OverviewDailyRow } from "@/modules/reports/overview"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

interface OverviewDailyTableProps {
  data: OverviewDailyRow[]
  isLoading?: boolean
}

export function OverviewDailyTable({
  data,
  isLoading = false,
}: OverviewDailyTableProps) {
  const handleExportCSV = () => {
    // Cabeçalho do CSV
    const headers = [
      "Data",
      "Conversas",
      "Mensagens",
      "Mensagens IA",
      "Mensagens Humanas",
      "Pedidos de Humano",
    ]

    // Linhas do CSV
    const rows = data.map((row) => [
      format(new Date(row.dateISO), "dd/MM/yyyy", { locale: ptBR }),
      row.conversations.toString(),
      row.messagesTotal.toString(),
      row.messagesAI.toString(),
      row.messagesHuman.toString(),
      row.humanRequests.toString(),
    ])

    // Combinar cabeçalho e linhas
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n")

    // Criar blob e fazer download
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `relatorio-overview-${format(new Date(), "yyyy-MM-dd")}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="border rounded-lg">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-semibold">Detalhamento Diário</h3>
          <div className="h-9 w-32 bg-muted animate-pulse rounded" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <TableHead key={i}>
                  <div className="h-4 bg-muted animate-pulse rounded" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {[1, 2, 3].map((i) => (
              <TableRow key={i}>
                {[1, 2, 3, 4, 5, 6].map((j) => (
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
          Sem dados para o período selecionado.
        </p>
      </div>
    )
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="p-4 border-b flex justify-between items-center bg-card">
        <h3 className="font-semibold">Detalhamento Diário</h3>
        <Button onClick={handleExportCSV} size="sm" variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Data</TableHead>
            <TableHead className="text-right">Conversas</TableHead>
            <TableHead className="text-right">Mensagens</TableHead>
            <TableHead className="text-right">Mensagens IA</TableHead>
            <TableHead className="text-right">Mensagens Humanas</TableHead>
            <TableHead className="text-right">Pedidos de Humano</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow key={row.dateISO}>
              <TableCell className="font-medium">
                {format(new Date(row.dateISO), "dd/MM/yyyy", { locale: ptBR })}
              </TableCell>
              <TableCell className="text-right">{row.conversations}</TableCell>
              <TableCell className="text-right">{row.messagesTotal}</TableCell>
              <TableCell className="text-right">{row.messagesAI}</TableCell>
              <TableCell className="text-right">{row.messagesHuman}</TableCell>
              <TableCell className="text-right">{row.humanRequests}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

