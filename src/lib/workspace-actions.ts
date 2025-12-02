"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

/**
 * Define o workspace atual do usuário
 */
export async function setCurrentWorkspace(workspaceId: string) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Validar se o usuário tem acesso a este workspace
  const workspaceUser = await prisma.workspaceUser.findFirst({
    where: {
      userId: session.user.id,
      workspaceId,
    },
  })

  if (!workspaceUser) {
    throw new Error("Acesso negado a este workspace")
  }

  // Salvar no cookie
  const cookieStore = await cookies()
  cookieStore.set("currentWorkspaceId", workspaceId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 dias
    path: "/",
  })
}

/**
 * Cria um novo workspace e associa o usuário como OWNER
 */
export async function createWorkspace(data: { name: string; slug?: string }) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  // Gerar slug se não fornecido
  let slug = data.slug
  if (!slug) {
    slug = data.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Remove acentos
      .replace(/[^a-z0-9]+/g, "-") // Substitui caracteres especiais por hífen
      .replace(/^-+|-+$/g, "") // Remove hífens no início e fim
      .substring(0, 50) // Limita tamanho
  }

  // Verificar se slug já existe
  const existingWorkspace = await prisma.workspace.findUnique({
    where: { slug },
  })

  if (existingWorkspace) {
    // Adicionar sufixo numérico se slug já existe
    let counter = 1
    let uniqueSlug = `${slug}-${counter}`
    while (
      await prisma.workspace.findUnique({
        where: { slug: uniqueSlug },
      })
    ) {
      counter++
      uniqueSlug = `${slug}-${counter}`
    }
    slug = uniqueSlug
  }

  // Criar workspace com o usuário como OWNER
  const workspace = await prisma.workspace.create({
    data: {
      name: data.name.trim(),
      slug,
      workspaceUsers: {
        create: {
          userId: session.user.id,
          role: "OWNER",
        },
      },
    },
  })

  // Definir como workspace atual
  await setCurrentWorkspace(workspace.id)

  revalidatePath("/app")
  return workspace
}

