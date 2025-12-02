/**
 * Configuração do NextAuth com Credentials Provider
 * 
 * Este arquivo gerencia a autenticação por email/senha do ChatBrain.
 * 
 * Última atualização: Correção de login após migrações SaaS/Stripe
 * - Melhorado tratamento de erros
 * - Logs detalhados para debug
 * - Validação robusta de credenciais
 */

import NextAuth, { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"
import { verifyPassword } from "@/lib/auth"

const isDevelopment = process.env.NODE_ENV === "development"

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        // Validação inicial das credenciais
        if (!credentials?.email || !credentials?.password) {
          if (isDevelopment) {
            console.warn("[AUTH] Credenciais incompletas recebidas")
          }
          return null
        }

        const email = credentials.email.trim().toLowerCase()
        const password = credentials.password

        if (isDevelopment) {
          console.log("[AUTH] Tentativa de login para:", email)
        }

        try {
          // Buscar usuário pelo email (case-insensitive)
          // IMPORTANTE: Para PgBouncer, o Prisma automaticamente desabilita prepared statements quando pgbouncer=true
          let user
          try {
            user = await prisma.user.findUnique({
              where: {
                email: email,
              },
            })
          } catch (prismaError: any) {
            // Se houver erro de prepared statement, tentar novamente
            if (
              prismaError?.message?.includes("prepared statement") ||
              prismaError?.code === "42P05"
            ) {
              console.warn("[AUTH] Erro de prepared statement detectado, tentando novamente...")
              await new Promise(resolve => setTimeout(resolve, 100))
              user = await prisma.user.findUnique({
                where: { email: email },
              })
            } else {
              throw prismaError
            }
          }

          if (!user) {
            if (isDevelopment) {
              console.error("[AUTH] ❌ Usuário não encontrado:", email)
            }
            return null
          }

          if (!user.passwordHash) {
            if (isDevelopment) {
              console.error("[AUTH] ❌ Usuário sem senha configurada:", email)
            }
            return null
          }

          // Comparar senha usando bcrypt
          if (isDevelopment) {
            console.log("[AUTH] Comparando senha para usuário:", email)
            console.log("[AUTH] Hash armazenado (primeiros 20 chars):", user.passwordHash.substring(0, 20))
          }
          
          const isValid = await verifyPassword(password, user.passwordHash)

          if (isDevelopment) {
            console.log("[AUTH] Resultado da comparação de senha:", isValid)
          }

          if (!isValid) {
            if (isDevelopment) {
              console.error("[AUTH] ❌ Senha inválida para:", email)
            }
            return null
          }

          if (isDevelopment) {
            console.log("[AUTH] ✅ Login bem-sucedido para:", email, "ID:", user.id)
          }

          // Retornar objeto de usuário para o NextAuth
          // IMPORTANTE: O objeto deve ter id, email e name para o NextAuth reconhecer
          const userObject = {
            id: user.id,
            email: user.email,
            name: user.name || user.email.split("@")[0], // Garantir que name não seja null
            isPlatformAdmin: user.isPlatformAdmin || false,
          }

          if (isDevelopment) {
            console.log("[AUTH] Retornando objeto de usuário:", userObject)
          }

          return userObject
        } catch (error) {
          // Log detalhado de erros para debug
          console.error("[AUTH] ❌ Erro ao autenticar:", error)
          
          if (error instanceof Error) {
            const errorMessage = error.message.toLowerCase()
            const errorCode = (error as any).code || ""
            
            // Erros específicos de Prisma com PgBouncer
            if (
              errorMessage.includes("prepared statement") ||
              errorCode === "42P05" || // prepared statement already exists
              errorCode === "26000"   // prepared statement does not exist
            ) {
              console.error("[AUTH] ⚠️ Erro de prepared statement com PgBouncer")
              console.error("[AUTH] Código do erro:", errorCode)
              console.error("[AUTH] Mensagem:", error.message)
              console.error("[AUTH] DATABASE_URL atual:", process.env.DATABASE_URL?.substring(0, 50) + "...")
              console.error("[AUTH] Verifique se DATABASE_URL tem pgbouncer=true&connection_limit=1")
              console.error("[AUTH] E se DIRECT_URL está configurado corretamente")
              // Tentar novamente após um pequeno delay pode ajudar em alguns casos
              // Mas por enquanto, apenas logamos o erro e retornamos null
            }
            // Erros de conexão com banco
            else if (
              errorMessage.includes("can't reach database") ||
              errorMessage.includes("connection") ||
              errorMessage.includes("timeout") ||
              errorMessage.includes("connect econnrefused")
            ) {
              console.error("[AUTH] ⚠️ Erro de conexão com banco de dados")
              console.error("[AUTH] Verifique DATABASE_URL e se o banco está acessível")
            }
            // Outros erros do Prisma
            else if (errorMessage.includes("prisma") || errorMessage.includes("query")) {
              console.error("[AUTH] ⚠️ Erro do Prisma ao executar query")
              console.error("[AUTH] Código do erro:", errorCode)
              console.error("[AUTH] Mensagem:", error.message)
            }
            
            // Log do stack trace em desenvolvimento
            if (isDevelopment) {
              console.error("[AUTH] Stack trace:", error.stack)
            }
          } else {
            // Erro desconhecido
            console.error("[AUTH] ⚠️ Erro desconhecido:", JSON.stringify(error, null, 2))
          }
          
          // Retornar null para que o NextAuth trate como credenciais inválidas
          // Mas o erro já foi logado acima para debugging
          return null
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 dias
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Logs de debug temporários
      if (isDevelopment) {
        console.log("[AUTH][JWT] Callback jwt chamado", {
          hasUser: !!user,
          hasToken: !!token,
          trigger,
          userId: user?.id || token?.id,
        })
      }

      // Quando o usuário faz login, adicionar dados ao token
      if (user) {
        if (isDevelopment) {
          console.log("[AUTH][JWT] Adicionando dados do usuário ao token:", {
            id: user.id,
            email: user.email,
            name: user.name,
            isPlatformAdmin: user.isPlatformAdmin,
          })
        }
        token.id = user.id
        token.email = user.email
        token.name = user.name
        token.isPlatformAdmin = user.isPlatformAdmin || false
      }

      if (isDevelopment) {
        console.log("[AUTH][JWT] Token final:", {
          id: token.id,
          email: token.email,
          name: token.name,
          isPlatformAdmin: token.isPlatformAdmin,
        })
      }

      return token
    },
    async session({ session, token }) {
      // Logs de debug temporários
      if (isDevelopment) {
        console.log("[AUTH][SESSION] Callback session chamado", {
          hasSession: !!session,
          hasToken: !!token,
          tokenId: token?.id,
          sessionUserEmail: session?.user?.email,
        })
      }

      // Adicionar dados do token à sessão
      if (session.user && token) {
        session.user.id = token.id as string
        session.user.email = (token.email as string) || session.user.email || ""
        session.user.name = (token.name as string) || session.user.name || null
        session.user.isPlatformAdmin = (token.isPlatformAdmin as boolean) || false

        if (isDevelopment) {
          console.log("[AUTH][SESSION] Session final:", {
            id: session.user.id,
            email: session.user.email,
            name: session.user.name,
            isPlatformAdmin: session.user.isPlatformAdmin,
          })
        }
      }

      return session
    },
  },
  pages: {
    signIn: "/login",
  },
  // Suportar tanto AUTH_SECRET (novo padrão) quanto NEXTAUTH_SECRET (legado)
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  debug: isDevelopment, // Habilitar debug apenas em desenvolvimento
  // Garantir que o NextAuth reconheça corretamente o objeto retornado
  trustHost: true, // Importante para Next.js 14+
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }

