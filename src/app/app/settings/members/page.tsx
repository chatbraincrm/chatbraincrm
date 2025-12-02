import { redirect } from "next/navigation"
import { getWorkspaceMembers, getWorkspaceInvites } from "@/lib/workspace-members"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canManageMembers } from "@/lib/workspace-permissions"
import { MembersTable } from "@/components/members-table"
import { InvitesTable } from "@/components/invites-table"
import { InviteMemberButton } from "@/components/invite-member-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function MembersPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  // Verificar se pode gerenciar membros (OWNER/ADMIN)
  if (!canManageMembers(current.role)) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Membros do Workspace</h1>
          <p className="text-muted-foreground">
            Gerencie usuários e convites do workspace atual
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Acesso Negado</CardTitle>
            <CardDescription>
              Você não tem permissão para gerenciar membros deste workspace.
              Apenas proprietários e administradores podem acessar esta página.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const [members, invites] = await Promise.all([
    getWorkspaceMembers(),
    getWorkspaceInvites(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Membros do Workspace</h1>
        <p className="text-muted-foreground">
          Gerencie usuários e convites do workspace atual
        </p>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Membros Ativos</h2>
        <InviteMemberButton />
      </div>

      <MembersTable members={members} currentUserRole={current.role} />

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Convites Pendentes</h2>
      </div>

      <InvitesTable invites={invites} />
    </div>
  )
}

