import { redirect } from "next/navigation"
import { unstable_noStore as noStore } from "next/cache"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewSettings } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { prisma } from "@/lib/prisma"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { WhatsappIntegrationView } from "@/components/whatsapp-integration-view"

export const dynamic = "force-dynamic"

export default async function WhatsappIntegrationPage() {
  noStore()

  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewSettings(current.role)) {
    return (
      <AccessDeniedCard
        title="Integração WhatsApp"
        description="Apenas proprietários e administradores podem acessar as integrações."
      />
    )
  }

  const workspaceId = await getCurrentWorkspace()
    .then((w) => w.id)
    .catch(() => null)

  if (!workspaceId) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-semibold">Integração WhatsApp</h1>
        <p className="mt-2 text-sm text-gray-500">
          Nenhum workspace selecionado.
        </p>
      </div>
    )
  }

  // Buscar instância Evolution do workspace
  const whatsappInstance = await prisma.whatsappInstance.findUnique({
    where: { workspaceId },
  })

  // Buscar configurações de CRM
  const whatsappCrmSettings = await prisma.whatsappCrmSettings.findUnique({
    where: { workspaceId },
  })

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-gray-900">
          Integração WhatsApp (Evolution)
        </h1>
        <p className="text-sm text-gray-500">
          Conecte o ChatBrain ao WhatsApp usando Evolution API self-hosted.
        </p>
      </header>

      <WhatsappIntegrationView
        initialInstance={whatsappInstance}
        crmSettings={whatsappCrmSettings}
      />
    </div>
  )
}

