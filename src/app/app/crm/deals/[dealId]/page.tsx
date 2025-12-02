import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

type DealDetailResponse = {
  success: boolean
  deal: {
    id: string
    title: string
    value: number | null
    status: string | null
    pipeline?: string | null
    stage?: string | null
    createdAt: string
  }
  lead: {
    id: string
    name: string | null
    email: string | null
    phone: string | null
    ddi: string | null
    origin: string | null
  } | null
  products: {
    id: string
    productId: string
    name: string
    quantity: number
    unitPrice: number
    total: number
  }[]
  totals: {
    items: number
    amount: number
  }
}

function formatPhone(phone: string | null, ddi: string | null): string | null {
  if (!phone) return null

  // Se tiver DDI, formatar como +55 21 97027-1717
  if (ddi) {
    // Remove caracteres não numéricos
    const cleanPhone = phone.replace(/\D/g, "")
    
    // Formatação básica: +DDI (XX) XXXXX-XXXX
    if (cleanPhone.length >= 10) {
      const areaCode = cleanPhone.slice(0, 2)
      const firstPart = cleanPhone.slice(2, cleanPhone.length - 4)
      const lastPart = cleanPhone.slice(cleanPhone.length - 4)
      
      return `+${ddi} (${areaCode}) ${firstPart}-${lastPart}`
    }
    
    return `+${ddi} ${phone}`
  }

  return phone
}

export default async function DealDetailPage({
  params,
}: {
  params: { dealId: string }
}) {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  const dealId = params.dealId
  const workspaceId = await getCurrentWorkspaceId()

  // Buscar dados do negócio
  // Em server components, usamos URL absoluta baseada nas variáveis de ambiente
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    process.env.NEXTAUTH_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000")

  let data: DealDetailResponse | null = null

  try {
    const res = await fetch(
      `${baseUrl}/api/crm/deals/${dealId}?workspaceId=${workspaceId}`,
      { cache: "no-store" }
    )

    if (!res.ok) {
      throw new Error("Erro ao buscar detalhes do negócio")
    }

    const json = await res.json()
    if (!json.success) {
      throw new Error(json.error || "Erro ao buscar detalhes do negócio")
    }

    data = json as DealDetailResponse
  } catch (error) {
    console.error("[Deal Detail Page] Erro ao buscar dados:", error)
  }

  // Se não conseguiu carregar os dados
  if (!data || !data.success) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">
              Não foi possível carregar os detalhes do negócio.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const amountFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  })

  const formattedDate = format(new Date(data.deal.createdAt), "dd 'de' MMMM 'de' yyyy", {
    locale: ptBR,
  })

  const statusBadgeVariant =
    data.deal.status === "OPEN"
      ? "default"
      : data.deal.status === "WON"
        ? "default"
        : "destructive"

  const statusLabel =
    data.deal.status === "OPEN"
      ? "Aberto"
      : data.deal.status === "WON"
        ? "Ganho"
        : data.deal.status === "LOST"
          ? "Perdido"
          : data.deal.status

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-6">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{data.deal.title}</h1>
            <Badge variant={statusBadgeVariant}>{statusLabel}</Badge>
          </div>
          {data.deal.stage && (
            <p className="text-sm text-muted-foreground">
              Stage: {data.deal.stage}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Criado em {formattedDate}
          </p>
        </div>
        <Card className="min-w-[200px]">
          <CardContent className="p-6">
            <span className="text-2xl font-semibold">
              {amountFormatter.format(data.totals.amount ?? 0)}
            </span>
            <p className="text-xs text-muted-foreground mt-1">
              Valor total dos produtos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grid principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna esquerda: Lead */}
        <div className="space-y-4 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Lead</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.lead ? (
                <>
                  <div>
                    <p className="text-sm font-medium">{data.lead.name || "Sem nome"}</p>
                  </div>
                  {data.lead.email && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Email</p>
                      <a
                        href={`mailto:${data.lead.email}`}
                        className="text-sm text-primary hover:underline"
                      >
                        {data.lead.email}
                      </a>
                    </div>
                  )}
                  {data.lead.phone && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Telefone</p>
                      <p className="text-sm">
                        {formatPhone(data.lead.phone, data.lead.ddi) || data.lead.phone}
                      </p>
                    </div>
                  )}
                  {data.lead.origin && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Origem</p>
                      <p className="text-sm">{data.lead.origin}</p>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Lead não encontrado</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Coluna direita: Produtos */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Produtos</CardTitle>
            </CardHeader>
            <CardContent>
              {data.products.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead className="text-right">Quantidade</TableHead>
                      <TableHead className="text-right">Valor unitário</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="text-right">{product.quantity}</TableCell>
                        <TableCell className="text-right">
                          {amountFormatter.format(product.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {amountFormatter.format(product.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={2} className="font-medium">
                        Total
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {data.totals.items} {data.totals.items === 1 ? "item" : "itens"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {amountFormatter.format(data.totals.amount)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground py-4">
                  Nenhum produto vinculado a este negócio.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

