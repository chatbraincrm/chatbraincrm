import { redirect } from "next/navigation"
import { unstable_noStore as noStore } from "next/cache"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewSettings } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { prisma } from "@/lib/prisma"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { CopyButton } from "@/components/copy-button"
import { getDealsIntakeConfig } from "@/modules/crm/deals-intake-config-actions"
import { DealsIntakeSecurityConfig } from "@/components/deals-intake-security-config"

export const dynamic = "force-dynamic"

export type DealsIntakeStats = {
  totalRequests: number
  last24hRequests: number
  todayRequests: number
  last24hErrors: number
  lastRequestAt: Date | null
}

async function getDealsIntakeStats(
  workspaceId: string
): Promise<DealsIntakeStats> {
  const now = new Date()
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  const todayStart = new Date(now)
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date(now)
  todayEnd.setHours(23, 59, 59, 999)

  // Usar o MESMO modelo e filtros do histórico: CrmDealsIntakeLog
  const whereBase = {
    workspaceId,
  }

  const [
    totalRequestsRaw,
    last24hRequestsRaw,
    todayRequestsRaw,
    last24hErrorsRaw,
    lastRequest,
  ] = await Promise.all([
    prisma.crmDealsIntakeLog.count({
      where: whereBase,
    }),
    prisma.crmDealsIntakeLog.count({
      where: {
        ...whereBase,
        createdAt: { gte: last24h },
      },
    }),
    prisma.crmDealsIntakeLog.count({
      where: {
        ...whereBase,
        createdAt: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    }),
    prisma.crmDealsIntakeLog.count({
      where: {
        ...whereBase,
        createdAt: { gte: last24h },
        success: false, // erros são quando success = false
      },
    }),
    prisma.crmDealsIntakeLog.findFirst({
      where: whereBase,
      orderBy: { createdAt: "desc" },
    }),
  ])

  return {
    totalRequests: totalRequestsRaw ?? 0,
    last24hRequests: last24hRequestsRaw ?? 0,
    todayRequests: todayRequestsRaw ?? 0,
    last24hErrors: last24hErrorsRaw ?? 0,
    lastRequestAt: lastRequest?.createdAt ?? null,
  }
}

function getBaseUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")
  }

  // Fallback para dev
  return "http://localhost:3000"
}

type StatusCardProps = {
  label: string
  value: string | number
  helper?: string
}

function StatusCard({ label, value, helper }: StatusCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-gray-900">{value}</p>
      {helper ? (
        <p className="mt-1 text-xs text-gray-500">{helper}</p>
      ) : null}
    </div>
  )
}

type DealsIntakeStatusSectionProps = {
  totalCount: number
  last24hCount: number
  todayCount: number
  last24hErrorsCount: number
}

function DealsIntakeStatusSection({
  totalCount,
  last24hCount,
  todayCount,
  last24hErrorsCount,
}: DealsIntakeStatusSectionProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-gray-900">
        Status das requisições
      </h2>
      <p className="text-xs text-gray-500">
        Visão rápida de uso deste webhook. Dados atualizados em tempo real.
      </p>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          label="Total de requisições"
          value={totalCount}
          helper="Desde a ativação deste webhook"
        />
        <StatusCard
          label="Últimas 24 horas"
          value={last24hCount}
          helper="Requisições recebidas nas últimas 24h"
        />
        <StatusCard
          label="Hoje"
          value={todayCount}
          helper="Requisições recebidas na data de hoje"
        />
        <StatusCard
          label="Falhas nas últimas 24h"
          value={last24hErrorsCount}
          helper="Requisições que retornaram erro"
        />
      </div>
    </section>
  )
}

type ExampleCardProps = {
  title: string
  description?: string
  code: string
  language?: "json" | "bash"
}

function ExampleCard({
  title,
  description,
  code,
  language,
}: ExampleCardProps) {
  return (
    <div className="flex flex-col rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3">
        <h3 className="text-sm font-medium text-gray-900">{title}</h3>
        {description ? (
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        ) : null}
      </div>

      <div className="relative max-h-80 overflow-auto bg-slate-950 px-4 py-3">
        <pre className="text-[11px] leading-relaxed text-slate-50 whitespace-pre">
          {code}
        </pre>
      </div>
    </div>
  )
}

export default async function DealsIntakeIntegrationPage() {
  noStore()

  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewSettings(current.role)) {
    return (
      <AccessDeniedCard
        title="Entrada de negócios via API"
        description="Apenas proprietários e administradores podem acessar as integrações."
      />
    )
  }

  const workspaceId = await getCurrentWorkspace()
    .then((w) => w.id)
    .catch(() => null)

  if (!workspaceId) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-semibold">Entrada de negócios via API</h1>
        <p className="mt-2 text-sm text-gray-500">
          Nenhum workspace selecionado.
        </p>
      </div>
    )
  }

  // Buscar workspace (dealsIntakeSecret é opcional, mas incluímos no select)
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: {
      id: true,
      name: true,
      dealsIntakeSecret: true,
    },
  })

  if (!workspace) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-semibold">Entrada de negócios via API</h1>
        <p className="mt-2 text-sm text-gray-500">
          Workspace não encontrado.
        </p>
      </div>
    )
  }

  const baseUrl = getBaseUrl()
  const webhookUrl = `${baseUrl}/api/crm/deals/intake`

  // Buscar configuração de segurança
  const securityConfig = await getDealsIntakeConfig()

  // Buscar estatísticas usando o MESMO modelo do histórico
  const stats = await getDealsIntakeStats(workspace.id)

  // Buscar logs de histórico (usando o mesmo modelo)
  const logs = await prisma.crmDealsIntakeLog.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
    take: 20, // últimos 20 logs
  })

  // Valores seguros com defaults
  const totalRequests = stats?.totalRequests ?? 0
  const last24hRequests = stats?.last24hRequests ?? 0
  const todayRequests = stats?.todayRequests ?? 0
  const last24hErrors = stats?.last24hErrors ?? 0

  const lastRequestLabel = stats?.lastRequestAt
    ? stats.lastRequestAt.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—"

  // Constantes para os exemplos
  const EXAMPLE_PAYLOAD_JSON = `{
  "workspaceId": "${workspace.id}",
  "lead": {
    "externalId": "lead_id_do_seu_sistema",
    "name": "Nome do Lead",
    "email": "lead@example.com",
    "phone": "21999999999",
    "ddi": "55",
    "origin": "Indicação"
  },
  "deal": {
    "externalId": "deal_id_do_seu_sistema",
    "title": "Negócio Exemplo"
  },
  "products": [
    {
      "externalId": "product_id_1",
      "name": "Produto A",
      "unitPrice": 199.9,
      "quantity": 2
    },
    {
      "name": "Serviço sem externalId",
      "unitPrice": 49.9,
      "quantity": 1
    }
  ]
}`

  const EXAMPLE_CURL = `curl -X POST '${webhookUrl}' \\
  -H 'Content-Type: application/json' \\
  -H 'X-ChatBrain-Token: ${workspace.dealsIntakeSecret ?? "SEU_TOKEN_AQUI"}' \\
  -d '{
    "workspaceId": "${workspace.id}",
    "lead": {
      "externalId": "lead_id_do_seu_sistema",
      "name": "Nome do Lead",
      "email": "lead@example.com",
      "phone": "21999999999",
      "ddi": "55",
      "origin": "Indicação"
    },
    "deal": {
      "externalId": "deal_id_do_seu_sistema",
      "title": "Negócio Exemplo"
    },
    "products": [
      {
        "externalId": "product_id_1",
        "name": "Produto A",
        "unitPrice": 199.9,
        "quantity": 2
      },
      {
        "name": "Serviço sem externalId",
        "unitPrice": 49.9,
        "quantity": 1
      }
    ]
  }'`

  const EXAMPLE_HMAC_NODEJS = `import crypto from "crypto";

const secret = "${workspace.dealsIntakeSecret ?? "SEU_SECRET_AQUI"}"; // mesmo valor de X-ChatBrain-Token
const body = JSON.stringify(payload); // o mesmo JSON enviado no POST

const signature = crypto
  .createHmac("sha256", secret)
  .update(body, "utf8")
  .digest("hex");

// Envie no header: X-ChatBrain-Signature: \${signature}`

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-gray-900">
          Entrada de negócios via API
        </h1>
        <p className="text-sm text-gray-500">
          Conecte formulários, automações e outras plataformas ao CRM do
          ChatBrain usando este webhook. Cada requisição cria ou atualiza
          leads, negócios e itens de produtos de forma idempotente.
        </p>
      </header>

      {/* Conteúdo + Sidebar */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Conteúdo principal */}
        <div className="flex-1 space-y-6">
          {/* Card da URL do webhook */}
          <section className="space-y-2">
            <h2 className="text-sm font-medium text-gray-900">
              URL do webhook
            </h2>
            <p className="text-xs text-gray-500">
              Use esta URL para enviar requisições HTTP POST com JSON.
            </p>

            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
              <code className="flex-1 truncate text-xs text-gray-800">
                {webhookUrl}
              </code>
              <CopyButton value={webhookUrl} />
            </div>
          </section>

          {/* Status das requisições */}
          <DealsIntakeStatusSection
            totalCount={totalRequests}
            last24hCount={last24hRequests}
            todayCount={todayRequests}
            last24hErrorsCount={last24hErrors}
          />

          {/* Exemplos em grid 2 colunas */}
          <section className="space-y-3">
            <h2 className="text-sm font-medium text-gray-900">
              Exemplos de uso
            </h2>
            <p className="text-xs text-gray-500">
              Use estes exemplos como referência para montar suas integrações.
            </p>

            <div className="grid gap-4 lg:grid-cols-2">
              <ExampleCard
                title="Exemplo de payload"
                description="Envie os dados neste formato para criar/atualizar lead, negócio e produtos."
                language="json"
                code={EXAMPLE_PAYLOAD_JSON}
              />

              <ExampleCard
                title="Exemplo em cURL"
                description="Teste rapidamente pelo terminal usando este comando com o header de autenticação."
                language="bash"
                code={EXAMPLE_CURL}
              />
            </div>

            <div className="mt-4">
              <ExampleCard
                title="Gerando assinatura HMAC em Node.js"
                description="Para máxima segurança, use HMAC-SHA256 para assinar o corpo da requisição."
                language="ts"
                code={EXAMPLE_HMAC_NODEJS}
              />
            </div>
          </section>

          {/* Histórico de requisições */}
          <section className="mt-8 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Histórico de requisições
            </h2>

            <div className="mt-2 rounded-xl border border-slate-200 bg-white">
              <table className="min-w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium text-slate-600">
                      Data
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-slate-600">
                      Status
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-slate-600">
                      Resultado
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-slate-600">
                      Mensagem
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 && (
                    <tr>
                      <td
                        className="px-4 py-4 text-slate-500 text-sm"
                        colSpan={4}
                      >
                        Nenhuma requisição registrada ainda. Envie uma chamada
                        para o webhook para ver os logs aqui.
                      </td>
                    </tr>
                  )}
                  {logs.map((log) => (
                    <tr key={log.id} className="border-t border-slate-100">
                      <td className="px-4 py-2 text-slate-700">
                        {new Date(log.createdAt).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-2 text-slate-700">
                        {log.statusCode ?? "-"}
                      </td>
                      <td className="px-4 py-2">
                        {log.success == null ? (
                          "-"
                        ) : log.success ? (
                          <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            Sucesso
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                            Erro
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-slate-600 truncate max-w-xs">
                        {log.errorMessage ?? "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="w-full lg:w-80 space-y-4">
          {/* Status da integração */}
          <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm">
            <h2 className="text-xs font-semibold uppercase text-gray-500 tracking-wide">
              Status da integração
            </h2>
            <dl className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <dt className="text-xs text-gray-500">Workspace</dt>
                <dd className="text-sm font-medium text-gray-900">
                  {workspace.name ?? "Workspace atual"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-gray-500">Requisições recebidas</dt>
                <dd className="text-sm font-semibold text-gray-900">
                  {totalRequests}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-gray-500">Última requisição</dt>
                <dd className="text-sm text-gray-900">{lastRequestLabel}</dd>
              </div>
            </dl>
          </div>

          {/* Dicas rápidas */}
          <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
            <h2 className="text-xs font-semibold uppercase text-gray-500 tracking-wide">
              Dicas rápidas
            </h2>
            <ul className="mt-3 space-y-1.5 text-xs text-gray-500">
              <li>
                Envie sempre o <span className="font-mono">workspaceId</span> no
                corpo da requisição.
              </li>
              <li>
                Se a segurança estiver ativada, envie o header{" "}
                <span className="font-mono">X-ChatBrain-Token</span> (modo
                Token) ou os headers{" "}
                <span className="font-mono">X-ChatBrain-Timestamp</span> e{" "}
                <span className="font-mono">X-ChatBrain-Signature</span> (modo
                HMAC).
              </li>
              <li>
                Se enviar{" "}
                <span className="font-mono">lead.externalId</span> e{" "}
                <span className="font-mono">deal.externalId</span>, a operação é{" "}
                <strong>idempotente</strong> (não duplica registros).
              </li>
              <li>
                Produtos com{" "}
                <span className="font-mono">externalId</span> são
                identificados/atualizados; sem{" "}
                <span className="font-mono">externalId</span>, são sempre
                criados como novos.
              </li>
              <li>
                Ideal para integrações com n8n, formulários e outras
                plataformas de automação.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}

