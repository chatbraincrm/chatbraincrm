import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { CrmLeadsView } from "@/components/crm-leads-view"

export default async function CrmLeadsPage({
  searchParams,
}: {
  searchParams: { search?: string; page?: string; pageSize?: string }
}) {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  // Qualquer membro do workspace pode ver leads
  // (sem verificação de permissão específica por enquanto)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Leads</h1>
        <p className="text-muted-foreground">
          Gerencie seus leads e oportunidades de negócio
        </p>
      </div>
      <CrmLeadsView
        initialSearch={searchParams.search}
        initialPage={searchParams.page ? parseInt(searchParams.page, 10) : 1}
        initialPageSize={searchParams.pageSize ? parseInt(searchParams.pageSize, 10) : 20}
      />
    </div>
  )
}

