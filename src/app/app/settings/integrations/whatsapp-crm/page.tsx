import { redirect } from "next/navigation"
import { unstable_noStore as noStore } from "next/cache"
import { getCurrentWorkspaceWithRole } from "@/lib/get-current-workspace-with-role"
import { canViewSettings } from "@/lib/workspace-permissions"
import { AccessDeniedCard } from "@/components/access-denied-card"
import { prisma } from "@/lib/prisma"
import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { WhatsappCrmSettingsForm } from "@/components/whatsapp-crm-settings-form"

export const dynamic = "force-dynamic"

export default async function WhatsappCrmSettingsPage() {
  noStore()

  const current = await getCurrentWorkspaceWithRole()

  if (!current) {
    redirect("/login")
  }

  if (!canViewSettings(current.role)) {
    return (
      <AccessDeniedCard
        title="Integração WhatsApp → CRM"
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
        <h1 className="text-2xl font-semibold">Integração WhatsApp → CRM</h1>
        <p className="mt-2 text-sm text-gray-500">
          Nenhum workspace selecionado.
        </p>
      </div>
    )
  }

  // Buscar configurações atuais
  const settings = await prisma.whatsappCrmSettings.findUnique({
    where: { workspaceId },
  })

  // Buscar pipelines e stages
  const pipelines = await prisma.pipeline.findMany({
    where: {
      workspaceId,
      isActive: true,
    },
    include: {
      stages: {
        orderBy: {
          order: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  })

  // Buscar usuários do workspace
  const workspaceUsers = await prisma.workspaceUser.findMany({
    where: {
      workspaceId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  })

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-gray-900">
          Integração WhatsApp → CRM
        </h1>
        <p className="text-sm text-gray-500">
          Configure como as conversas do WhatsApp devem ser conectadas ao CRM.
          Quando ativado, um negócio será criado automaticamente para cada novo
          contato que enviar mensagem via WhatsApp.
        </p>
      </header>

      {/* Formulário */}
      <WhatsappCrmSettingsForm
        initialSettings={settings}
        pipelines={pipelines.map((p) => ({
          id: p.id,
          name: p.name,
          isDefault: p.isDefault,
          stages: p.stages.map((s) => ({
            id: s.id,
            name: s.name,
            order: s.order,
          })),
        }))}
        users={workspaceUsers.map((wu) => ({
          id: wu.user.id,
          name: wu.user.name || wu.user.email,
          email: wu.user.email,
        }))}
      />
    </div>
  )
}

