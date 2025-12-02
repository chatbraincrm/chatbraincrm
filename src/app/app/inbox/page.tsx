import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewInbox } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { InboxView } from "@/components/inbox-view"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { getWorkspaceChannels } from "@/modules/reports/agent-performance"
import { getActiveWorkspaceDepartments } from "@/modules/departments/departments"

export default async function InboxPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewInbox(current.role)) {
    return (
      <AccessDeniedCard
        title="Inbox"
        description="Apenas proprietários, administradores e membros podem acessar a inbox."
        redirectTo="/app/dashboard"
      />
    )
  }

  // getCurrentWorkspaceId() agora lança erro se não houver workspace
  const workspaceId = await getCurrentWorkspaceId()

  const [channels, departments] = await Promise.all([
    getWorkspaceChannels(workspaceId),
    getActiveWorkspaceDepartments(workspaceId),
  ])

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
    <div className="flex flex-col h-full">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Inbox</h1>
        <p className="text-muted-foreground">
          Gerencie suas conversas e atendimentos
        </p>
      </div>
      <div className="flex-1 min-h-0">
        <InboxView
          workspaceId={workspaceId}
          channels={simpleChannels}
          departments={simpleDepartments}
        />
      </div>
    </div>
  )
}
