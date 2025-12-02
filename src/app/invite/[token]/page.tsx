import { redirect } from "next/navigation"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import {
  getWorkspaceInviteByToken,
  acceptWorkspaceInvite,
  InviteError,
} from "@/modules/workspaces/invites"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Mail,
  Building2,
  User,
  LogIn,
} from "lucide-react"
import Link from "next/link"
import { AcceptInviteButton } from "@/components/accept-invite-button"
import { LogoutButton } from "@/components/logout-button"

interface InvitePageProps {
  params: {
    token: string
  }
}

const ROLE_LABELS: Record<string, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MEMBER: "Membro",
  VIEWER: "Visualizador",
}

export default async function InvitePage({ params }: InvitePageProps) {
  const session = await getServerSession(authOptions)
  const inviteResult = await getWorkspaceInviteByToken(params.token)

  // Se convite não existe ou está inválido
  if (!inviteResult.ok || !inviteResult.invite) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <XCircle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>Convite inválido</CardTitle>
            <CardDescription>{inviteResult.message}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {inviteResult.error === InviteError.EXPIRED &&
                "Peça um novo convite ao administrador do workspace."}
              {inviteResult.error === InviteError.ALREADY_ACCEPTED &&
                "Este convite já foi utilizado anteriormente."}
              {inviteResult.error === InviteError.ALREADY_CANCELLED &&
                "Entre em contato com o administrador do workspace para solicitar um novo convite."}
              {inviteResult.error === InviteError.NOT_FOUND &&
                "Verifique se o link está correto ou peça um novo convite."}
            </p>
            <Link href="/login" className="block">
              <Button variant="outline" className="w-full">
                Ir para login
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const invite = inviteResult.invite

  // Se usuário não está logado
  if (!session?.user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-6 w-6 text-primary" />
            </div>
            <CardTitle>Convite para entrar em um workspace</CardTitle>
            <CardDescription>
              Você precisa fazer login para aceitar este convite
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 rounded-lg bg-muted p-4">
              <div className="flex items-center gap-3">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Workspace</p>
                  <p className="text-lg font-semibold">{invite.workspace.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">E-mail convidado</p>
                  <p className="text-sm">{invite.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Papel</p>
                  <p className="text-sm">{ROLE_LABELS[invite.role] || invite.role}</p>
                </div>
              </div>
            </div>
            <Link href={`/login?redirect=/invite/${params.token}`} className="block">
              <Button className="w-full">
                <LogIn className="mr-2 h-4 w-4" />
                Fazer login para aceitar
              </Button>
            </Link>
            <Link href="/login" className="block">
              <Button variant="outline" className="w-full">
                Voltar para login
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Se email não bate
  if (invite.email.toLowerCase() !== session.user.email?.toLowerCase()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900">
              <AlertCircle className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <CardTitle>E-mail diferente</CardTitle>
            <CardDescription>
              Este convite foi enviado para outro e-mail
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 rounded-lg bg-muted p-4">
              <p className="text-sm">
                <span className="font-medium">Convite enviado para:</span>{" "}
                {invite.email}
              </p>
              <p className="text-sm">
                <span className="font-medium">Você está logado como:</span>{" "}
                {session.user.email}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Saia e entre com o e-mail {invite.email} para aceitar este convite.
            </p>
            <div className="space-y-2">
              <LogoutButton redirectTo={`/login?redirect=/invite/${params.token}`} />
              <Link href="/app/dashboard" className="block">
                <Button variant="ghost" className="w-full">
                  Continuar sem aceitar
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Convite válido e usuário pode aceitar
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Mail className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Convite para entrar em um workspace</CardTitle>
          <CardDescription>
            Você foi convidado para participar de um workspace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3 rounded-lg bg-muted p-4">
            <div className="flex items-center gap-3">
              <Building2 className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Workspace</p>
                <p className="text-lg font-semibold">{invite.workspace.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Papel</p>
                <p className="text-sm">{ROLE_LABELS[invite.role] || invite.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">E-mail</p>
                <p className="text-sm">{invite.email}</p>
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground text-center">
            Você foi convidado para participar do workspace{" "}
            <span className="font-semibold">{invite.workspace.name}</span> como{" "}
            <span className="font-semibold">{ROLE_LABELS[invite.role] || invite.role}</span>{" "}
            usando o e-mail <span className="font-semibold">{invite.email}</span>.
          </p>
          <AcceptInviteButton token={params.token} />
          <Link href="/app/dashboard" className="block">
            <Button variant="outline" className="w-full">
              Recusar / Voltar
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
