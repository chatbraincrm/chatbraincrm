import { redirect } from "next/navigation"
import { unstable_noStore as noStore } from "next/cache"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewSettings } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import {
  listLeadForms,
  getWorkspacePipelines,
  getWorkspaceUsers,
} from "@/modules/crm/lead-form-actions"
import { LeadFormsView } from "@/components/lead-forms-view"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"

export const dynamic = "force-dynamic"

function getBaseUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")
  }
  return "http://localhost:3000"
}

export default async function LeadFormsPage() {
  noStore()

  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewSettings(current.role)) {
    return (
      <AccessDeniedCard
        title="Formulários de Lead"
        description="Apenas proprietários e administradores podem acessar as integrações."
      />
    )
  }

  const workspace = await getCurrentWorkspace()
  const forms = await listLeadForms()
  const pipelines = await getWorkspacePipelines()
  const users = await getWorkspaceUsers()
  const baseUrl = getBaseUrl()

  return (
    <LeadFormsView
      forms={forms}
      pipelines={pipelines}
      users={users}
      baseUrl={baseUrl}
      workspaceName={workspace.name}
    />
  )
}

