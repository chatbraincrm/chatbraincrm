"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Search } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

interface CrmDeal {
  id: string
  title: string
  value: number | null
  currency: string | null
  status: string
  pipeline: string | null
  stage: string | null
  createdAt: Date
  lead: {
    id: string
    name: string
  }
}

interface CrmDealsResponse {
  success: boolean
  items: CrmDeal[]
  page: number
  pageSize: number
  total: number
}

interface CrmDealsViewProps {
  initialSearch?: string
  initialPage?: number
  initialPageSize?: number
}

const DEAL_STATUS_LABELS: Record<string, string> = {
  OPEN: "Aberto",
  WON: "Ganho",
  LOST: "Perdido",
}

const DEAL_STATUS_COLORS: Record<string, string> = {
  OPEN: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  WON: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  LOST: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
}

function formatCurrency(value: number | null, currency: string | null): string {
  if (value === null) return "-"
  
  const currencyCode = currency || "BRL"
  const formatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: currencyCode,
  })

  return formatter.format(value)
}

export function CrmDealsView({
  initialSearch = "",
  initialPage = 1,
  initialPageSize = 20,
}: CrmDealsViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(initialSearch)
  const [page, setPage] = useState(initialPage)
  const [pageSize] = useState(initialPageSize)
  const [data, setData] = useState<CrmDealsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)

  const fetchDeals = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (search) params.set("search", search)
      params.set("page", page.toString())
      params.set("pageSize", pageSize.toString())

      const response = await fetch(`/api/crm/deals?${params.toString()}`)
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Erro ao buscar deals")
      }

      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao buscar deals")
      console.error("[CrmDealsView] Erro:", err)
    } finally {
      setIsLoading(false)
    }
  }

  // Obter workspaceId atual
  useEffect(() => {
    const fetchWorkspaceId = async () => {
      try {
        const response = await fetch("/api/workspace/current")
        const result = await response.json()
        if (result.success && result.workspaceId) {
          setWorkspaceId(result.workspaceId)
        }
      } catch (err) {
        console.error("[CrmDealsView] Erro ao obter workspaceId:", err)
      }
    }
    fetchWorkspaceId()
  }, [])

  useEffect(() => {
    fetchDeals()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, pageSize])

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
    // Atualizar URL sem recarregar
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set("search", value)
    } else {
      params.delete("search")
    }
    params.set("page", "1")
    router.push(`/app/crm/deals?${params.toString()}`, { scroll: false })
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    const params = new URLSearchParams(searchParams.toString())
    if (search) params.set("search", search)
    params.set("page", newPage.toString())
    router.push(`/app/crm/deals?${params.toString()}`, { scroll: false })
  }

  const totalPages = data ? Math.ceil(data.total / pageSize) : 0

  return (
    <div className="space-y-4">
      {/* Busca */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por título, nome do lead, pipeline, estágio..."
              className="pl-10"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <CardContent className="pt-6">
          {isLoading && !data ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Carregando negócios...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-destructive">{error}</p>
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {search ? "Nenhum negócio encontrado para a busca." : "Nenhum negócio cadastrado ainda."}
              </p>
            </div>
          ) : (
            <>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Lead</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Pipeline</TableHead>
                      <TableHead>Estágio</TableHead>
                      <TableHead>Criado em</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.items.map((deal) => (
                      <TableRow key={deal.id} className="hover:bg-muted/50">
                        <TableCell className="font-medium">
                          {workspaceId ? (
                            <Link
                              href={`/app/crm/deals/${deal.id}?workspaceId=${workspaceId}`}
                              className="text-primary hover:underline"
                            >
                              {deal.title}
                            </Link>
                          ) : (
                            deal.title
                          )}
                        </TableCell>
                        <TableCell>{deal.lead?.name || "-"}</TableCell>
                        <TableCell>
                          {formatCurrency(deal.value, deal.currency)}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              DEAL_STATUS_COLORS[deal.status] ||
                              DEAL_STATUS_COLORS.OPEN
                            }`}
                          >
                            {DEAL_STATUS_LABELS[deal.status] || deal.status}
                          </span>
                        </TableCell>
                        <TableCell>{deal.pipeline || "-"}</TableCell>
                        <TableCell>{deal.stage || "-"}</TableCell>
                        <TableCell>
                          {format(new Date(deal.createdAt), "dd/MM/yyyy", {
                            locale: ptBR,
                          })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paginação */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Mostrando {((page - 1) * pageSize) + 1} a{" "}
                    {Math.min(page * pageSize, data.total)} de {data.total} negócios
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page === 1 || isLoading}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page >= totalPages || isLoading}
                    >
                      Próximo
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

