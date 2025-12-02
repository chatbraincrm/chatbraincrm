"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { requireWorkspaceRole } from "@/lib/workspace-permissions"
import crypto from "crypto"

export type DealsIntakeConfigData = {
  id: string
  workspaceId: string
  securityEnabled: boolean
  securityMode: "TOKEN" | "HMAC_SHA256"
  securityToken: string | null
  securitySecret: string | null
  securityToleranceSeconds: number
  createdAt: Date
  updatedAt: Date
}

/**
 * Gera um token seguro aleatório
 */
function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString("hex")
}

/**
 * Busca a configuração atual da integração de entrada de negócios
 */
export async function getDealsIntakeConfig(): Promise<DealsIntakeConfigData | null> {
  const workspaceId = await getCurrentWorkspaceId()

  const config = await prisma.crmDealsIntakeConfig.findUnique({
    where: { workspaceId },
  })

  if (!config) {
    return null
  }

  return {
    id: config.id,
    workspaceId: config.workspaceId,
    securityEnabled: config.securityEnabled,
    securityMode: config.securityMode as "TOKEN" | "HMAC_SHA256",
    securityToken: config.securityToken,
    securitySecret: config.securitySecret,
    securityToleranceSeconds: config.securityToleranceSeconds,
    createdAt: config.createdAt,
    updatedAt: config.updatedAt,
  }
}

/**
 * Atualiza a configuração de segurança
 */
export async function updateDealsIntakeConfig(input: {
  securityEnabled?: boolean
  securityMode?: "TOKEN" | "HMAC_SHA256"
  securityToleranceSeconds?: number
}): Promise<void> {
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()

  const existing = await prisma.crmDealsIntakeConfig.findUnique({
    where: { workspaceId },
  })

  const updateData: any = {}
  if (input.securityEnabled !== undefined) {
    updateData.securityEnabled = input.securityEnabled
  }
  if (input.securityMode !== undefined) {
    updateData.securityMode = input.securityMode
  }
  if (input.securityToleranceSeconds !== undefined) {
    updateData.securityToleranceSeconds = input.securityToleranceSeconds
  }

  if (existing) {
    await prisma.crmDealsIntakeConfig.update({
      where: { workspaceId },
      data: updateData,
    })
  } else {
    await prisma.crmDealsIntakeConfig.create({
      data: {
        workspaceId,
        securityEnabled: input.securityEnabled ?? false,
        securityMode: input.securityMode ?? "TOKEN",
        securityToleranceSeconds: input.securityToleranceSeconds ?? 300,
        ...updateData,
      },
    })
  }

  revalidatePath("/app/settings/integrations/deals-intake")
}

/**
 * Gera um novo token de segurança
 */
export async function regenerateSecurityToken(): Promise<string> {
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  const newToken = generateSecureToken(32)

  const existing = await prisma.crmDealsIntakeConfig.findUnique({
    where: { workspaceId },
  })

  if (existing) {
    await prisma.crmDealsIntakeConfig.update({
      where: { workspaceId },
      data: { securityToken: newToken },
    })
  } else {
    await prisma.crmDealsIntakeConfig.create({
      data: {
        workspaceId,
        securityEnabled: true,
        securityMode: "TOKEN",
        securityToken: newToken,
        securityToleranceSeconds: 300,
      },
    })
  }

  revalidatePath("/app/settings/integrations/deals-intake")
  return newToken
}

/**
 * Gera um novo segredo HMAC
 */
export async function regenerateSecuritySecret(): Promise<string> {
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  const newSecret = generateSecureToken(64) // Segredo maior para HMAC

  const existing = await prisma.crmDealsIntakeConfig.findUnique({
    where: { workspaceId },
  })

  if (existing) {
    await prisma.crmDealsIntakeConfig.update({
      where: { workspaceId },
      data: { securitySecret: newSecret },
    })
  } else {
    await prisma.crmDealsIntakeConfig.create({
      data: {
        workspaceId,
        securityEnabled: true,
        securityMode: "HMAC_SHA256",
        securitySecret: newSecret,
        securityToleranceSeconds: 300,
      },
    })
  }

  revalidatePath("/app/settings/integrations/deals-intake")
  return newSecret
}

