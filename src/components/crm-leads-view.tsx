"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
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

interface CrmLead {
  id: string
  name: string
  email: string | null
  phone: string | null
  companyName: string | null
  origin: string | null
  status: string
  createdAt: Date
}

interface CrmLeadsResponse {
  success: boolean
  items: CrmLead[]
  page: number
  pageSize: number
  total: number
}

interface CrmLeadsViewProps {
  initialSearch?: string
  initialPage?: number
  initialPageSize?: number
}

const LEAD_STATUS_LABELS: Record<string, string> = {
  NEW: "Novo",
  ACTIVE: "Ativo",
  WON: "Ganho",
  LOST: "Perdido",
  INACTIVE: "Inativo",
}

const LEAD_STATUS_COLORS: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  ACTIVE: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  WON: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
  LOST: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  INACTIVE: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300",
}

export function CrmLeadsView({
  initialSearch = "",
  initialPage = 1,
  initialPageSize = 20,
}: CrmLeadsViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(initialSearch)
  const [page, setPage] = useState(initialPage)
  const [pageSize] = useState(initialPageSize)
  const [data, setData] = useState<CrmLeadsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchLeads = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (search) params.set("search", search)
      params.set("page", page.toString())
      params.set("pageSize", pageSize.toString())

      const response = await fetch(`/api/crm/leads?${params.toString()}`)
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Erro ao buscar leads")
      }

      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao buscar leads")
      console.error("[CrmLeadsView] Erro:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchLeads()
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
    router.push(`/app/crm/leads?${params.toString()}`, { scroll: false })
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    const params = new URLSearchParams(searchParams.toString())
    if (search) params.set("search", search)
    params.set("page", newPage.toString())
    router.push(`/app/crm/leads?${params.toString()}`, { scroll: false })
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
              placeholder="Buscar por nome, email, telefone, empresa..."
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
              <p className="text-muted-foreground">Carregando leads...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-destructive">{error}</p>
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {search ? "Nenhum lead encontrado para a busca." : "Nenhum lead cadastrado ainda."}
              </p>
            </div>
          ) : (
            <>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>Empresa</TableHead>
                      <TableHead>Origem</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Criado em</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.items.map((lead) => (
                      <TableRow key={lead.id}>
                        <TableCell className="font-medium">{lead.name}</TableCell>
                        <TableCell>{lead.email || "-"}</TableCell>
                        <TableCell>{lead.phone || "-"}</TableCell>
                        <TableCell>{lead.companyName || "-"}</TableCell>
                        <TableCell>{lead.origin || "-"}</TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              LEAD_STATUS_COLORS[lead.status] ||
                              LEAD_STATUS_COLORS.INACTIVE
                            }`}
                          >
                            {LEAD_STATUS_LABELS[lead.status] || lead.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          {format(new Date(lead.createdAt), "dd/MM/yyyy", {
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
                    {Math.min(page * pageSize, data.total)} de {data.total} leads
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

