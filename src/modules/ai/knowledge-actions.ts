"use server"

import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"
import { getCurrentWorkspaceId } from "@/lib/get-current-workspace"
import { revalidatePath } from "next/cache"

export interface KnowledgeDocument {
  id: string
  title: string
  content: string
  tags: string | null
  sourceType: string | null
  createdAt: Date
  updatedAt: Date
}

export interface CreateKnowledgeDocumentInput {
  title: string
  content: string
  tags?: string
  sourceType?: string
}

export interface UpdateKnowledgeDocumentInput {
  title?: string
  content?: string
  tags?: string
  sourceType?: string
}

export async function listKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  const documents = await prisma.aiKnowledgeDocument.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
  })

  return documents.map((doc) => ({
    id: doc.id,
    title: doc.title,
    content: doc.content,
    tags: doc.tags,
    sourceType: doc.sourceType,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }))
}

export async function createKnowledgeDocument(
  input: CreateKnowledgeDocumentInput
): Promise<string> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  if (!input.title.trim()) {
    throw new Error("Título é obrigatório")
  }

  if (!input.content.trim()) {
    throw new Error("Conteúdo é obrigatório")
  }

  const document = await prisma.aiKnowledgeDocument.create({
    data: {
      workspaceId,
      title: input.title.trim(),
      content: input.content.trim(),
      tags: input.tags?.trim() || null,
      sourceType: input.sourceType || "manual",
    },
  })

  revalidatePath("/app/ai")
  return document.id
}

export async function updateKnowledgeDocument(
  id: string,
  input: UpdateKnowledgeDocumentInput
): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar se o documento pertence ao workspace
  const existing = await prisma.aiKnowledgeDocument.findFirst({
    where: {
      id,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Documento não encontrado")
  }

  const updateData: any = {}
  if (input.title !== undefined) {
    updateData.title = input.title.trim()
  }
  if (input.content !== undefined) {
    updateData.content = input.content.trim()
  }
  if (input.tags !== undefined) {
    updateData.tags = input.tags.trim() || null
  }
  if (input.sourceType !== undefined) {
    updateData.sourceType = input.sourceType
  }

  await prisma.aiKnowledgeDocument.update({
    where: { id },
    data: updateData,
  })

  revalidatePath("/app/ai")
}

export async function deleteKnowledgeDocument(id: string): Promise<void> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error("Não autenticado")
  }

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error("Workspace não encontrado")
  }

  // Validar se o documento pertence ao workspace
  const existing = await prisma.aiKnowledgeDocument.findFirst({
    where: {
      id,
      workspaceId,
    },
  })

  if (!existing) {
    throw new Error("Documento não encontrado")
  }

  await prisma.aiKnowledgeDocument.delete({
    where: { id },
  })

  revalidatePath("/app/ai")
}

