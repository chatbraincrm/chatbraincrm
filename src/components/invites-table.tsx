"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { MoreHorizontal, X, Mail, Copy, Check } from "lucide-react"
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { revokeWorkspaceInvite } from "@/lib/workspace-invites"
import type { WorkspaceInviteItem } from "@/lib/workspace-members"
import type { WorkspaceRole } from "@prisma/client"

interface InvitesTableProps {
  invites: WorkspaceInviteItem[]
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

export function InvitesTable({ invites }: InvitesTableProps) {
  const router = useRouter()
  const [revokingInviteId, setRevokingInviteId] = useState<string | null>(null)
  const [copiedToken, setCopiedToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleRevoke = async () => {
    if (!revokingInviteId) return

    try {
      await revokeWorkspaceInvite(revokingInviteId)
      setSuccess("Convite cancelado com sucesso")
      setError(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao revogar convite")
      setSuccess(null)
    } finally {
      setRevokingInviteId(null)
    }
  }

  const formatExpiresAt = (date: Date | null) => {
    if (!date) return "Sem expiração"
    const now = new Date()
    const expires = new Date(date)
    const diffDays = Math.ceil(
      (expires.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )

    if (diffDays < 0) return "Expirado"
    if (diffDays === 0) return "Expira hoje"
    if (diffDays === 1) return "Expira amanhã"
    return `Expira em ${diffDays} dias`
  }

  const handleCopyLink = async (token: string) => {
    const baseUrl = window.location.origin
    const inviteUrl = `${baseUrl}/invite/${token}`
    
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopiedToken(token)
      setTimeout(() => setCopiedToken(null), 2000)
    } catch (err) {
      console.error("Erro ao copiar link:", err)
    }
  }

  if (invites.length === 0) {
    return (
      <div className="border rounded-lg p-8 text-center">
        <Mail className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">
          Nenhum convite pendente.
        </p>
      </div>
    )
  }

  return (
    <>
      {error && (
        <div className="bg-destructive/15 text-destructive px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-500/15 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>E-mail</TableHead>
              <TableHead>Papel</TableHead>
              <TableHead>Enviado em</TableHead>
              <TableHead>Expira em</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invites.map((invite) => (
              <TableRow key={invite.id}>
                <TableCell className="font-medium">{invite.email}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[invite.role]}`}
                  >
                    {ROLE_LABELS[invite.role]}
                  </span>
                </TableCell>
                <TableCell>
                  {new Date(invite.createdAt).toLocaleDateString("pt-BR")}
                </TableCell>
                <TableCell>{formatExpiresAt(invite.expiresAt)}</TableCell>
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
                        onClick={() => handleCopyLink(invite.token)}
                      >
                        {copiedToken === invite.token ? (
                          <>
                            <Check className="mr-2 h-4 w-4" />
                            Link copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="mr-2 h-4 w-4" />
                            Copiar link
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setRevokingInviteId(invite.id)}
                        className="text-destructive"
                      >
                        <X className="mr-2 h-4 w-4" />
                        Cancelar convite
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
        open={revokingInviteId !== null}
        onOpenChange={(open) => !open && setRevokingInviteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar convite</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja cancelar este convite? O usuário não poderá
              mais aceitá-lo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRevoke} className="bg-destructive">
              Cancelar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

