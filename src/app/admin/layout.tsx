import { redirect } from "next/navigation"
import { getSession } from "@/lib/get-session"
import Link from "next/link"
import { Settings, Building2, CreditCard } from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminTopbar } from "@/components/admin-topbar"
import { SessionProvider } from "@/components/session-provider"

const adminNavigation = [
  { name: "Workspaces", href: "/admin/workspaces", icon: Building2 },
  { name: "Planos", href: "/admin/plans", icon: CreditCard },
  { name: "Configurações", href: "/admin/settings", icon: Settings },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (!session.user.isPlatformAdmin) {
    redirect("/app/dashboard")
  }

  return (
    <SessionProvider>
      <div className="flex h-screen overflow-hidden">
        <div className="flex w-64 flex-col border-r border-border bg-card">
          <div className="flex h-16 items-center border-b border-border px-6">
            <h1 className="text-xl font-bold text-primary">Admin</h1>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {adminNavigation.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>
        <div className="flex flex-1 flex-col overflow-hidden">
          <AdminTopbar />
          <main className="flex-1 overflow-y-auto bg-background p-6">
            {children}
          </main>
        </div>
      </div>
    </SessionProvider>
  )
}
