import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { CrmProductsView } from "@/components/crm-products-view"

export default async function CrmProductsPage({
  searchParams,
}: {
  searchParams: { search?: string; page?: string; pageSize?: string }
}) {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  // Qualquer membro do workspace pode ver produtos
  // (sem verificação de permissão específica por enquanto)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Produtos</h1>
        <p className="text-muted-foreground">
          Gerencie os produtos e serviços oferecidos no seu CRM
        </p>
      </div>
      <CrmProductsView
        initialSearch={searchParams.search}
        initialPage={searchParams.page ? parseInt(searchParams.page, 10) : 1}
        initialPageSize={searchParams.pageSize ? parseInt(searchParams.pageSize, 10) : 20}
      />
    </div>
  )
}

