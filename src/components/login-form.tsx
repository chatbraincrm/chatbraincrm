"use client"

import { useState, useEffect } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface LoginFormProps {
  error?: string
}

/**
 * Componente cliente do formulário de login
 * 
 * Este componente gerencia o estado do formulário e a submissão do login.
 * O redirecionamento após login bem-sucedido é feito usando router.push.
 */
export function LoginForm({ error: initialError }: LoginFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(initialError || null)
  const [loading, setLoading] = useState(false)

  // Função para obter callbackUrl da query string
  const getCallbackUrl = (): string => {
    const rawCallbackUrl = searchParams.get("callbackUrl") || searchParams.get("redirect")
    
    if (!rawCallbackUrl) {
      return "/app/dashboard"
    }
    
    try {
      // Decodificar URL se estiver encoded
      const decoded = decodeURIComponent(rawCallbackUrl)
      // Validar que é uma URL relativa (segurança)
      if (decoded.startsWith("/")) {
        return decoded
      }
      // Se for URL absoluta do mesmo domínio, extrair o path
      if (decoded.startsWith("http://localhost:3000") || decoded.startsWith("https://")) {
        try {
          const url = new URL(decoded)
          return url.pathname + url.search
        } catch {
          // Se falhar ao parsear, usar padrão
        }
      }
    } catch {
      // Se falhar ao decodificar, usar o padrão
    }
    
    return "/app/dashboard"
  }

  // Verificar se há erro inicial (passado como prop da página server-side)
  useEffect(() => {
    if (initialError) {
      setError(initialError)
    }
  }, [initialError])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    setError(null)
    setLoading(true)

    const callbackUrl = getCallbackUrl()

    try {
      // Usar redirect: false para controlar o redirecionamento manualmente
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
        callbackUrl: callbackUrl,
      })

      // Verificar se o login foi bem-sucedido
      if (result?.ok) {
        // Redirecionar usando router.push com a URL retornada pelo NextAuth ou callbackUrl calculado
        const redirectUrl = result.url || callbackUrl
        router.push(redirectUrl)
      } else if (result?.error) {
        // Tratar erros específicos
        if (result.error === "CredentialsSignin") {
          setError("Email ou senha inválidos")
        } else if (result.error.includes("database") || result.error.includes("connection")) {
          setError("Erro de conexão com o banco de dados. Verifique se o servidor está acessível.")
        } else {
          setError("Email ou senha inválidos")
        }
        setLoading(false)
      } else {
        // Caso inesperado - tratar como erro
        setError("Ocorreu um erro ao fazer login. Tente novamente.")
        setLoading(false)
      }
    } catch (error) {
      console.error("[LOGIN] Erro ao fazer login:", error)
      setError("Ocorreu um erro ao fazer login. Tente novamente.")
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">Bem-vindo ao ChatBrain</CardTitle>
        <CardDescription>
          Entre com suas credenciais para acessar a plataforma
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}


