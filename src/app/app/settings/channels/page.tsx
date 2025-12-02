import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canManageChannels } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { ChannelsView } from "@/components/channels-view"

export default async function ChannelsPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canManageChannels(current.role)) {
    return (
      <AccessDeniedCard
        title="Canais de Comunicação"
        description="Apenas proprietários e administradores podem gerenciar canais de comunicação."
      />
    )
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Canais de Comunicação</h1>
        <p className="text-muted-foreground">
          Conecte e gerencie os canais que o ChatBrain utiliza para atender seus clientes
        </p>
      </div>
      <ChannelsView />
    </div>
  )
}

