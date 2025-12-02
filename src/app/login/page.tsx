import { redirect } from "next/navigation"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { LoginForm } from "@/components/login-form"

interface LoginPageProps {
  searchParams: { callbackUrl?: string; error?: string }
}

/**
 * Página server-side de login
 * 
 * Verifica se o usuário já está autenticado e redireciona para o dashboard.
 * Se não estiver autenticado, renderiza o formulário de login.
 */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  // Verificar se já existe sessão
  const session = await getServerSession(authOptions)

  // Se já estiver autenticado, redirecionar para o dashboard ou callbackUrl
  if (session) {
    let callbackUrl = searchParams.callbackUrl || "/app/dashboard"
    
    // Decodificar URL se estiver encoded
    try {
      if (callbackUrl && callbackUrl !== "/app/dashboard") {
        callbackUrl = decodeURIComponent(callbackUrl)
      }
    } catch {
      // Se falhar ao decodificar, usar padrão
      callbackUrl = "/app/dashboard"
    }
    
    // Garantir que callbackUrl seja uma rota relativa válida (segurança)
    const redirectUrl = callbackUrl.startsWith("/") 
      ? callbackUrl 
      : "/app/dashboard"
    redirect(redirectUrl)
  }

  // Se não estiver autenticado, renderizar o formulário
  // Passar error da query string se existir (do NextAuth)
  const error = searchParams.error === "CredentialsSignin" 
    ? "Email ou senha inválidos" 
    : undefined

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <LoginForm error={error} />
    </div>
  )
}
