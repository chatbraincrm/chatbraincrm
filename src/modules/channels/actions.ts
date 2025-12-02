"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { requireWorkspaceRole } from "@/lib/workspace-permissions"
import { revalidatePath } from "next/cache"

export interface ChannelListItem {
  id: string
  name: string
  type: string
  status: string
  createdAt: Date
  webhookUrl?: string
}

export interface CreateChannelInput {
  name: string
  type: string
  status?: string
  // WhatsApp
  whatsappPhoneNumber?: string
  whatsappBusinessId?: string
  whatsappCloudApiToken?: string
  whatsappApiKey?: string
  // Instagram
  instagramPageId?: string
  instagramAppId?: string
  instagramAppSecret?: string
  // Facebook
  facebookPageId?: string
  facebookAppId?: string
  facebookAppSecret?: string
  // Webhook
  webhookSecret?: string
}

export interface UpdateChannelInput {
  name?: string
  status?: string
  whatsappPhoneNumber?: string
  whatsappBusinessId?: string
  whatsappCloudApiToken?: string
  whatsappApiKey?: string
  instagramPageId?: string
  instagramAppId?: string
  instagramAppSecret?: string
  facebookPageId?: string
  facebookAppId?: string
  facebookAppSecret?: string
  webhookSecret?: string
}

/**
 * Lista todos os canais do workspace atual
 */
export async function listChannels(): Promise<ChannelListItem[]> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const channels = await prisma.channel.findMany({
    where: {
      workspaceId,
    },
    orderBy: {
      createdAt: "desc",
    },
  })

  return channels.map((channel) => ({
    id: channel.id,
    name: channel.name,
    type: channel.type,
    status: channel.status,
    createdAt: channel.createdAt,
  }))
}

/**
 * Busca um canal por ID
 */
export async function getChannel(channelId: string) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const channel = await prisma.channel.findFirst({
    where: {
      id: channelId,
      workspaceId,
    },
  })

  if (!channel) {
    throw new Error("Canal não encontrado")
  }

  return channel
}

/**
 * Cria um novo canal
 */
export async function createChannel(input: CreateChannelInput): Promise<string> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const channel = await prisma.channel.create({
    data: {
      workspaceId,
      name: input.name.trim(),
      type: input.type,
      status: input.status || "ACTIVE",
      whatsappPhoneNumber: input.whatsappPhoneNumber,
      whatsappBusinessId: input.whatsappBusinessId,
      whatsappCloudApiToken: input.whatsappCloudApiToken,
      whatsappApiKey: input.whatsappApiKey,
      instagramPageId: input.instagramPageId,
      instagramAppId: input.instagramAppId,
      instagramAppSecret: input.instagramAppSecret,
      facebookPageId: input.facebookPageId,
      facebookAppId: input.facebookAppId,
      facebookAppSecret: input.facebookAppSecret,
      webhookSecret: input.webhookSecret,
    },
  })

  revalidatePath("/app/settings/channels")
  return channel.id
}

/**
 * Atualiza um canal
 */
export async function updateChannel(
  channelId: string,
  input: UpdateChannelInput
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const existing = await prisma.channel.findFirst({
    where: {
      id: channelId,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Canal não encontrado")
  }

  const updateData: any = {}
  if (input.name !== undefined) {
    updateData.name = input.name.trim()
  }
  if (input.status !== undefined) {
    updateData.status = input.status
  }
  if (input.whatsappPhoneNumber !== undefined) {
    updateData.whatsappPhoneNumber = input.whatsappPhoneNumber
  }
  if (input.whatsappBusinessId !== undefined) {
    updateData.whatsappBusinessId = input.whatsappBusinessId
  }
  if (input.whatsappCloudApiToken !== undefined) {
    updateData.whatsappCloudApiToken = input.whatsappCloudApiToken
  }
  if (input.whatsappApiKey !== undefined) {
    updateData.whatsappApiKey = input.whatsappApiKey
  }
  if (input.instagramPageId !== undefined) {
    updateData.instagramPageId = input.instagramPageId
  }
  if (input.instagramAppId !== undefined) {
    updateData.instagramAppId = input.instagramAppId
  }
  if (input.instagramAppSecret !== undefined) {
    updateData.instagramAppSecret = input.instagramAppSecret
  }
  if (input.facebookPageId !== undefined) {
    updateData.facebookPageId = input.facebookPageId
  }
  if (input.facebookAppId !== undefined) {
    updateData.facebookAppId = input.facebookAppId
  }
  if (input.facebookAppSecret !== undefined) {
    updateData.facebookAppSecret = input.facebookAppSecret
  }
  if (input.webhookSecret !== undefined) {
    updateData.webhookSecret = input.webhookSecret
  }

  await prisma.channel.update({
    where: {
      id: channelId,
    },
    data: updateData,
  })

  revalidatePath("/app/settings/channels")
}

/**
 * Deleta um canal
 */
export async function deleteChannel(channelId: string): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Verificar permissão (apenas ADMIN ou OWNER)
  await requireWorkspaceRole("ADMIN")

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const existing = await prisma.channel.findFirst({
    where: {
      id: channelId,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Canal não encontrado")
  }

  await prisma.channel.delete({
    where: {
      id: channelId,
    },
  })

  revalidatePath("/app/settings/channels")
}

