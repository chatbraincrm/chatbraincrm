import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { CrmDealsView } from "@/components/crm-deals-view"

export default async function CrmDealsPage({
  searchParams,
}: {
  searchParams: { search?: string; page?: string; pageSize?: string }
}) {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  // Qualquer membro do workspace pode ver deals
  // (sem verificação de permissão específica por enquanto)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Negócios</h1>
        <p className="text-muted-foreground">
          Gerencie seus negócios e oportunidades de venda
        </p>
      </div>
      <CrmDealsView
        initialSearch={searchParams.search}
        initialPage={searchParams.page ? parseInt(searchParams.page, 10) : 1}
        initialPageSize={searchParams.pageSize ? parseInt(searchParams.pageSize, 10) : 20}
      />
    </div>
  )
}

