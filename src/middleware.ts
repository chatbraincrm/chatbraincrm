import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const pathname = req.nextUrl.pathname

    // Se usuário autenticado tentar acessar /login, redirecionar para dashboard
    // IMPORTANTE: Sempre redirecionar se autenticado, independente de callbackUrl
    // A página server-side de login já cuida de verificar a sessão antes de renderizar
    if (pathname === "/login" && token) {
      const url = req.nextUrl.clone()
      url.pathname = "/app/dashboard"
      url.search = "" // Limpar query params para evitar loops
      return NextResponse.redirect(url)
    }

    // Proteger rotas /admin - requer isPlatformAdmin
    if (pathname.startsWith("/admin")) {
      if (!token?.isPlatformAdmin) {
        const url = req.nextUrl.clone()
        url.pathname = "/app/dashboard"
        return NextResponse.redirect(url)
      }
    }

    return NextResponse.next()
  },
  {
    pages: {
      signIn: "/login",
    },
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname

        // Rotas que requerem autenticação
        if (pathname.startsWith("/app") || pathname.startsWith("/admin")) {
          return !!token
        }

        // Permitir acesso a /login sempre (o middleware acima cuida do redirecionamento se autenticado)
        return true
      },
    },
  }
)

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/login"],
}

