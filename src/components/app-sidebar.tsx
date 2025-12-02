"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Inbox,
  Briefcase,
  Calendar,
  Bot,
  Settings,
  FileText,
  ChevronDown,
  ChevronRight,
  Users,
  Hash,
  Building2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { canViewSettings, canViewInbox } from "@/lib/workspace-permissions"
import type { WorkspaceRole } from "@prisma/client"

const navigation = [
  { name: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard },
  { name: "Inbox", href: "/app/inbox", icon: Inbox },
  { name: "CRM", href: "/app/crm", icon: Briefcase },
  { name: "Calendário", href: "/app/calendar", icon: Calendar },
  { name: "IA", href: "/app/ai", icon: Bot },
  { name: "Configurações", href: "/app/settings/workspace", icon: Settings },
]

const reportsNavigation = [
  { name: "Overview", href: "/app/reports/overview", icon: FileText },
  { name: "Atendentes", href: "/app/reports/agents", icon: Users },
  { name: "Canais", href: "/app/reports/channels", icon: Hash },
  { name: "Departamentos", href: "/app/reports/departments", icon: Building2 },
]

// Submenu de configurações (pode ser expandido depois)
export const settingsNavigation = [
  { name: "Workspace", href: "/app/settings/workspace" },
  { name: "Membros", href: "/app/settings/members" },
  { name: "Canais", href: "/app/settings/channels" },
  { name: "Horário Comercial", href: "/app/settings/business-hours" },
  { name: "Departamentos", href: "/app/settings/departments" },
  { name: "Integrações", href: "/app/settings/integrations" },
]

interface AppSidebarProps {
  userRole?: WorkspaceRole | null
}

export function AppSidebar({ userRole }: AppSidebarProps) {
  const pathname = usePathname()
  const isReportsActive = pathname?.startsWith("/app/reports")
  const [isReportsOpen, setIsReportsOpen] = useState(isReportsActive)
  const [isSettingsOpen, setIsSettingsOpen] = useState(pathname?.startsWith("/app/settings"))

  // Filtrar navegação baseado em permissões
  const filteredNavigation = navigation.filter((item) => {
    if (item.name === "Inbox" && !canViewInbox(userRole)) {
      return false
    }
    if (item.name === "Configurações" && !canViewSettings(userRole)) {
      return false
    }
    return true
  })

  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-card">
      <div className="flex h-16 items-center border-b border-border px-6">
        <h1 className="text-xl font-bold text-primary">ChatBrain</h1>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {filteredNavigation.map((item) => {
          const isActive = pathname === item.href || (item.name === "Configurações" && pathname?.startsWith("/app/settings"))
          const Icon = item.icon
          
          // Se for Configurações, renderizar com submenu
          if (item.name === "Configurações" && canViewSettings(userRole)) {
            return (
              <div key={item.name} className="space-y-1">
                <button
                  onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isSettingsOpen
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5" />
                    <span>{item.name}</span>
                  </div>
                  {isSettingsOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                {isSettingsOpen && (
                  <div className="ml-6 space-y-1">
                    {settingsNavigation.map((subItem) => {
                      const isSubActive = pathname === subItem.href
                      return (
                        <Link
                          key={subItem.name}
                          href={subItem.href}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                            isSubActive
                              ? "bg-primary/80 text-primary-foreground"
                              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                          )}
                        >
                          {subItem.name}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          }
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.name}
            </Link>
          )
        })}

        {/* Relatórios com submenu */}
        <div className="space-y-1">
          <button
            onClick={() => setIsReportsOpen(!isReportsOpen)}
            className={cn(
              "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isReportsActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5" />
              <span>Relatórios</span>
            </div>
            {isReportsOpen ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>

          {isReportsOpen && (
            <div className="ml-6 space-y-1">
              {reportsNavigation.map((item) => {
                const isActive = pathname === item.href
                const Icon = item.icon
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary/80 text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </nav>
    </div>
  )
}

