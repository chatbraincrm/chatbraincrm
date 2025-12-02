"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { MoreHorizontal, UserX } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { updateMemberRole, removeWorkspaceMember } from "@/lib/workspace-invites"
import type { WorkspaceMember } from "@/lib/workspace-members"
import type { WorkspaceRole } from "@prisma/client"

interface MembersTableProps {
  members: WorkspaceMember[]
  currentUserRole: WorkspaceRole
}

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MEMBER: "Membro",
  VIEWER: "Visualizador",
}

const ROLE_COLORS: Record<WorkspaceRole, string> = {
  OWNER: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
  ADMIN: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  MEMBER: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  VIEWER: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300",
}

export function MembersTable({ members, currentUserRole }: MembersTableProps) {
  const router = useRouter()
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null)
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleRoleChange = async (memberId: string, newRole: WorkspaceRole) => {
    setUpdatingMemberId(memberId)
    setError(null)
    setSuccess(null)
    try {
      await updateMemberRole(memberId, newRole)
      setSuccess("Role atualizado com sucesso")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar role")
    } finally {
      setUpdatingMemberId(null)
    }
  }

  const handleRemove = async () => {
    if (!removingMemberId) return

    setError(null)
    setSuccess(null)
    try {
      await removeWorkspaceMember(removingMemberId)
      setSuccess("Membro removido com sucesso")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover membro")
    } finally {
      setRemovingMemberId(null)
    }
  }

  if (members.length === 0) {
    return (
      <div className="border rounded-lg p-8 text-center">
        <p className="text-muted-foreground">
          Nenhum membro encontrado neste workspace.
        </p>
      </div>
    )
  }

  return (
    <>
      {error && (
        <div className="bg-destructive/15 text-destructive px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-500/15 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg mb-4">
          {success}
        </div>
      )}

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Papel</TableHead>
              <TableHead>Data de entrada</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.id}>
                <TableCell className="font-medium">{member.name}</TableCell>
                <TableCell>{member.email}</TableCell>
                <TableCell>
                  <Select
                    value={member.role}
                    onValueChange={(value) =>
                      handleRoleChange(member.id, value as WorkspaceRole)
                    }
                    disabled={
                      updatingMemberId === member.id ||
                      // Desabilitar se membro é OWNER e usuário atual não é OWNER
                      (member.role === "OWNER" && currentUserRole !== "OWNER")
                    }
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[member.role]}`}
                        >
                          {ROLE_LABELS[member.role]}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {/* OWNER só pode ser selecionado por OWNER */}
                      {currentUserRole === "OWNER" && (
                        <SelectItem value="OWNER">
                          <span className={ROLE_COLORS.OWNER}>
                            {ROLE_LABELS.OWNER}
                          </span>
                        </SelectItem>
                      )}
                      <SelectItem value="ADMIN">
                        <span className={ROLE_COLORS.ADMIN}>
                          {ROLE_LABELS.ADMIN}
                        </span>
                      </SelectItem>
                      <SelectItem value="MEMBER">
                        <span className={ROLE_COLORS.MEMBER}>
                          {ROLE_LABELS.MEMBER}
                        </span>
                      </SelectItem>
                      <SelectItem value="VIEWER">
                        <span className={ROLE_COLORS.VIEWER}>
                          {ROLE_LABELS.VIEWER}
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  {new Date(member.createdAt).toLocaleDateString("pt-BR")}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Ações</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setRemovingMemberId(member.id)}
                        className="text-destructive"
                        disabled={member.role === "OWNER"}
                      >
                        <UserX className="mr-2 h-4 w-4" />
                        Remover membro
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={removingMemberId !== null}
        onOpenChange={(open) => !open && setRemovingMemberId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover membro</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover este membro do workspace? Esta
              ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemove} className="bg-destructive">
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

