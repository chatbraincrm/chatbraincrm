import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewReports } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { ProFeatureCard } from "@/components/pro-feature-card"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { canUseAdvancedReports } from "@/lib/feature-flags"
import { DepartmentsReportView } from "@/components/reports/departments-report-view"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import {
  getWorkspaceChannels,
} from "@/modules/reports/agent-performance"
import { getActiveWorkspaceDepartments } from "@/modules/departments/departments"

export default async function DepartmentsReportPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewReports(current.role)) {
    return (
      <AccessDeniedCard
        title="Relatório por Departamento"
        description="Você não tem permissão para visualizar relatórios."
        redirectTo="/app/dashboard"
      />
    )
  }

  const workspace = await getCurrentWorkspace()

  // Verificar se pode usar relatórios avançados (apenas Pro)
  if (!canUseAdvancedReports(workspace)) {
    return (
      <ProFeatureCard
        title="Relatório por Departamento"
        description="Desempenho detalhado por departamento no período selecionado"
      />
    )
  }

  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  const [channels, departments] = await Promise.all([
    getWorkspaceChannels(workspaceId),
    getActiveWorkspaceDepartments(workspaceId),
  ])

  // Garantir que os dados são serializáveis
  const simpleChannels = channels.map((ch) => ({
    id: ch.id,
    name: ch.name,
    type: ch.type,
  }))

  const simpleDepartments = departments.map((dept) => ({
    id: dept.id,
    name: dept.name,
    color: dept.color,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Relatório por Departamento</h1>
        <p className="text-muted-foreground">
          Desempenho detalhado por departamento no período selecionado
        </p>
      </div>

      <DepartmentsReportView
        workspaceId={workspaceId}
        channels={simpleChannels}
        departments={simpleDepartments}
      />
    </div>
  )
}

