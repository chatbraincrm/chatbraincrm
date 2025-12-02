"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Building2, ChevronDown, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CreateWorkspaceDialog } from "@/components/create-workspace-dialog"

interface Workspace {
  id: string
  name: string
  slug: string
}

interface WorkspaceSwitcherProps {
  currentWorkspace: Workspace | null
  workspaces: Workspace[]
}

export function WorkspaceSwitcher({
  currentWorkspace,
  workspaces,
}: WorkspaceSwitcherProps) {
  const router = useRouter()
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(
    currentWorkspace?.id || null
  )
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  useEffect(() => {
    setSelectedWorkspaceId(currentWorkspace?.id || null)
  }, [currentWorkspace])

  const handleWorkspaceChange = async (workspaceId: string) => {
    if (workspaceId === selectedWorkspaceId) return

    // Salvar no cookie
    await fetch("/api/workspace/switch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ workspaceId }),
    })

    setSelectedWorkspaceId(workspaceId)
    router.refresh()
  }

  const handleWorkspaceCreated = () => {
    setIsCreateDialogOpen(false)
    router.refresh()
  }

  if (workspaces.length === 0) {
    return (
      <>
        <Button
          variant="ghost"
          className="flex items-center gap-2"
          onClick={() => setIsCreateDialogOpen(true)}
        >
          <Building2 className="h-4 w-4" />
          <span>Criar workspace</span>
          <Plus className="h-4 w-4" />
        </Button>
        <CreateWorkspaceDialog
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
          onWorkspaceCreated={handleWorkspaceCreated}
        />
      </>
    )
  }

  if (workspaces.length === 1) {
    return (
      <>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Building2 className="h-4 w-4" />
          <span>{currentWorkspace?.name || workspaces[0].name}</span>
        </div>
        <CreateWorkspaceDialog
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
          onWorkspaceCreated={handleWorkspaceCreated}
        />
      </>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            <span className="max-w-[200px] truncate">
              {currentWorkspace?.name || "Selecione um workspace"}
            </span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[250px]">
          {workspaces.map((workspace) => (
            <DropdownMenuItem
              key={workspace.id}
              onClick={() => handleWorkspaceChange(workspace.id)}
              className={selectedWorkspaceId === workspace.id ? "bg-accent" : ""}
            >
              {workspace.name}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Criar novo workspace
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CreateWorkspaceDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onWorkspaceCreated={handleWorkspaceCreated}
      />
    </>
  )
}

