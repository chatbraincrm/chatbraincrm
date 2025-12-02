import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canManageDepartments } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { DepartmentsView } from "@/components/settings/departments-view"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getWorkspaceDepartments } from "@/modules/departments/departments"

export default async function DepartmentsSettingsPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canManageDepartments(current.role)) {
    return (
      <AccessDeniedCard
        title="Departamentos"
        description="Apenas proprietários e administradores podem gerenciar departamentos."
      />
    )
  }

  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Departamentos</h1>
          <p className="text-muted-foreground">
            Gerencie os departamentos do seu workspace
          </p>
        </div>
        <div className="border rounded-lg p-8 text-center">
          <p className="text-muted-foreground">
            Nenhum workspace encontrado.
          </p>
        </div>
      </div>
    )
  }

  const departments = await getWorkspaceDepartments(workspaceId)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Departamentos</h1>
        <p className="text-muted-foreground">
          Gerencie os departamentos (setores) do seu workspace. Os departamentos
          ajudam a organizar conversas e atendentes.
        </p>
      </div>

      <DepartmentsView workspaceId={workspaceId} initialDepartments={departments} />
    </div>
  )
}

