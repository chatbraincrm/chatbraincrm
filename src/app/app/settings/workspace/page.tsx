import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewSettings } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { getWorkspaceSubscription } from "@/lib/workspace-subscription"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ExternalLink } from "lucide-react"

interface WorkspaceSettingsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function WorkspaceSettingsPage({
  searchParams,
}: WorkspaceSettingsPageProps) {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewSettings(current.role)) {
    return (
      <AccessDeniedCard
        title="Configurações do Workspace"
        description="Apenas proprietários e administradores podem acessar as configurações do workspace."
      />
    )
  }

  const workspace = await getCurrentWorkspace()
  const subscription = getWorkspaceSubscription(workspace)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configurações do Workspace</h1>
        <p className="text-muted-foreground">
          Gerencie as configurações gerais do seu workspace
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Navegação Rápida</CardTitle>
          <CardDescription>
            Acesse outras configurações
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Link href="/app/settings/channels">
            <Button variant="outline" className="w-full justify-between">
              <span>Canais de Comunicação</span>
              <ExternalLink className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/app/settings/business-hours">
            <Button variant="outline" className="w-full justify-between">
              <span>Horário Comercial e Feriados</span>
              <ExternalLink className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/app/settings/departments">
            <Button variant="outline" className="w-full justify-between">
              <span>Departamentos</span>
              <ExternalLink className="h-4 w-4" />
            </Button>
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informações Básicas</CardTitle>
          <CardDescription>
            Dados principais do workspace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="workspace-name">Nome do Workspace</Label>
            <Input
              id="workspace-name"
              placeholder="Nome da empresa"
              value={workspace.name}
              disabled
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="workspace-slug">Slug</Label>
            <Input
              id="workspace-slug"
              placeholder="nome-da-empresa"
              value={workspace.slug}
              disabled
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Status e Plano</CardTitle>
          <CardDescription>
            Informações do plano atual deste workspace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Plano</span>
              <div className="flex items-center gap-2">
                <span className="font-medium">
                  {subscription.plan === "PRO" ? "Pro" : "Free"}
                </span>
                {subscription.isPro && (
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800">
                    Ativo
                  </Badge>
                )}
                {subscription.isExpired && (
                  <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
                    Expirado
                  </Badge>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Status</span>
              <span className="font-medium block">
                {subscription.isExpired
                  ? "Expirado"
                  : subscription.isTrial
                  ? "Em período de teste"
                  : subscription.planStatus === "ACTIVE"
                  ? "Ativo"
                  : subscription.planStatus}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Trial até</span>
              <span className="font-medium block">
                {subscription.trialEndsAt
                  ? subscription.trialEndsAt.toLocaleDateString("pt-BR")
                  : "-"}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Expira em</span>
              <span className="font-medium block">
                {subscription.expiresAt
                  ? subscription.expiresAt.toLocaleDateString("pt-BR")
                  : "Sem data de expiração"}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              O plano do workspace é gerenciado internamente. Para alterar o plano, entre em contato com o administrador do sistema.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

