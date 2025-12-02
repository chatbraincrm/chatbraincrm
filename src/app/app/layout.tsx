import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { getUserWorkspaces } from "@/lib/get-user-workspaces"
import { getCurrentUserWorkspaceRole } from "@/lib/workspace-members"
import { AppSidebar } from "@/components/app-sidebar"
import { AppTopbar } from "@/components/app-topbar"
import { SessionProvider } from "@/components/session-provider"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // O middleware já protege essas rotas, então não precisamos verificar sessão aqui
  // Isso evita loops de redirecionamento
  // Se chegou aqui, significa que o middleware já validou o token
  // As funções abaixo (getUserWorkspaces, etc) já tratam o caso de sessão null
  
  // Verificar se usuário tem workspaces
  const workspaceList = await getUserWorkspaces()
  const workspaces = workspaceList.map((w) => ({
    id: w.id,
    name: w.name,
    slug: w.slug,
  }))

  // Se não tem workspace e não está na página de onboarding, redirecionar
  if (workspaces.length === 0) {
    // Permitir acesso à página de onboarding se existir
    // Por enquanto, vamos permitir que o WorkspaceSwitcher mostre o botão de criar
  }

  let currentWorkspace = null
  let userRole: string | null = null
  try {
    currentWorkspace = await getCurrentWorkspace()
    userRole = await getCurrentUserWorkspaceRole()
  } catch (error) {
    // Se não conseguiu obter workspace atual, mas tem workspaces, usar o primeiro
    if (workspaces.length > 0) {
      // O getCurrentWorkspaceId() já tenta usar o primeiro workspace automaticamente
      // Mas se falhar, vamos deixar o WorkspaceSwitcher lidar com isso
      console.error("Erro ao carregar workspace atual:", error)
    }
  }

  return (
    <SessionProvider>
      <div className="flex h-screen overflow-hidden">
        <AppSidebar userRole={userRole} />
        <div className="flex flex-1 flex-col overflow-hidden">
          <AppTopbar
            currentWorkspace={currentWorkspace ? {
              id: currentWorkspace.id,
              name: currentWorkspace.name,
              slug: currentWorkspace.slug,
            } : null}
            workspaces={workspaces}
            userRole={userRole}
          />
          <main className="flex-1 overflow-y-auto bg-background p-6">
            {children}
          </main>
        </div>
      </div>
    </SessionProvider>
  )
}
