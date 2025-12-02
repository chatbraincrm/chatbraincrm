import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/get-session"

export async function getUserWorkspaces() {
  const session = await getSession()
  if (!session?.user?.id) {
    return []
  }

  const workspaceUsers = await prisma.workspaceUser.findMany({
    where: {
      userId: session.user.id,
    },
    include: {
      workspace: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  })

  return workspaceUsers.map((wu) => wu.workspace)
}

