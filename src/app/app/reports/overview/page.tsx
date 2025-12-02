import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewReports } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { isPro } from "@/lib/workspace-plan"
import { OverviewReportView } from "@/components/reports/overview-report-view"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import {
  getWorkspaceAgents,
  getWorkspaceChannels,
} from "@/modules/reports/agent-performance"
import { getActiveWorkspaceDepartments } from "@/modules/departments/departments"

export default async function OverviewReportPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewReports(current.role)) {
    return (
      <AccessDeniedCard
        title="Relatório Geral"
        description="Você não tem permissão para visualizar relatórios."
        redirectTo="/app/dashboard"
      />
    )
  }

  const workspace = await getCurrentWorkspace()

  // Relatório Overview é básico e disponível para todos
  // Mas podemos adicionar features Pro aqui no futuro

  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  const [channels, agents, departments] = await Promise.all([
    getWorkspaceChannels(workspaceId),
    getWorkspaceAgents(workspaceId),
    getActiveWorkspaceDepartments(workspaceId),
  ])

  // Garantir que os dados são serializáveis
  const simpleChannels = channels.map((ch) => ({
    id: ch.id,
    name: ch.name,
    type: ch.type,
  }))

  const simpleAgents = agents.map((agent) => ({
    id: agent.id,
    name: agent.name || "Sem nome",
    email: agent.email ?? null,
  }))

  const simpleDepartments = departments.map((dept) => ({
    id: dept.id,
    name: dept.name,
    color: dept.color,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Relatório Geral</h1>
        <p className="text-muted-foreground">
          Resumo consolidado de atendimentos no período selecionado
        </p>
      </div>

      <OverviewReportView
        workspaceId={workspaceId}
        channels={simpleChannels}
        agents={simpleAgents}
        departments={simpleDepartments}
      />
    </div>
  )
}

