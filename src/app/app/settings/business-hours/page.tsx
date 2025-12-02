import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canManageBusinessHours } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { BusinessHoursView } from "@/components/business-hours-view"

export default async function BusinessHoursPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canManageBusinessHours(current.role)) {
    return (
      <AccessDeniedCard
        title="Horário Comercial e Feriados"
        description="Apenas proprietários e administradores podem gerenciar horário comercial."
      />
    )
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Horário Comercial e Feriados</h1>
        <p className="text-muted-foreground">
          Configure os horários de funcionamento e feriados do seu workspace
        </p>
      </div>
      <BusinessHoursView />
    </div>
  )
}

