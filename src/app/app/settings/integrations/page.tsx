import { redirect } from "next/navigation"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewSettings } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { ExternalLink } from "lucide-react"

export default async function IntegrationsPage() {
  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewSettings(current.role)) {
    return (
      <AccessDeniedCard
        title="Integrações"
        description="Apenas proprietários e administradores podem acessar as integrações."
      />
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Integrações</h1>
        <p className="text-muted-foreground">
          Conecte o ChatBrain com outros sistemas e plataformas
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/app/settings/integrations/deals-intake"
          className="flex flex-col justify-between rounded-xl border bg-white p-4 shadow-sm hover:border-gray-400 transition"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">
              Entrada de negócios via API
            </h2>
            <p className="text-xs text-gray-500">
              Webhook para criar e atualizar leads, negócios e produtos a partir de outros sistemas.
            </p>
          </div>
          <span className="mt-4 text-xs font-medium text-blue-600">
            Configurar &rarr;
          </span>
        </Link>

        <Link
          href="/app/settings/integrations/lead-forms"
          className="flex flex-col justify-between rounded-xl border bg-white p-4 shadow-sm hover:border-gray-400 transition"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">
              Formulários de Lead
            </h2>
            <p className="text-xs text-gray-500">
              Crie formulários públicos para capturar leads em landing pages e integrar com o CRM.
            </p>
          </div>
          <span className="mt-4 text-xs font-medium text-blue-600">
            Gerenciar &rarr;
          </span>
        </Link>

        <Link
          href="/app/settings/integrations/whatsapp"
          className="flex flex-col justify-between rounded-xl border bg-white p-4 shadow-sm hover:border-gray-400 transition"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">
              WhatsApp (Evolution)
            </h2>
            <p className="text-xs text-gray-500">
              Conecte o WhatsApp via Evolution API e gerencie a integração com o CRM.
            </p>
          </div>
          <span className="mt-4 text-xs font-medium text-blue-600">
            Configurar &rarr;
          </span>
        </Link>

        <Link
          href="/app/settings/integrations/whatsapp-crm"
          className="flex flex-col justify-between rounded-xl border bg-white p-4 shadow-sm hover:border-gray-400 transition"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">
              Integração WhatsApp → CRM
            </h2>
            <p className="text-xs text-gray-500">
              Configure a criação automática de negócios a partir de conversas do WhatsApp.
            </p>
          </div>
          <span className="mt-4 text-xs font-medium text-blue-600">
            Configurar &rarr;
          </span>
        </Link>
      </div>
    </div>
  )
}

