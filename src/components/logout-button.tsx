"use client"

import { signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"

interface LogoutButtonProps {
  redirectTo?: string
  variant?: "default" | "outline" | "ghost"
  className?: string
  children?: React.ReactNode
}

export function LogoutButton({
  redirectTo,
  variant = "outline",
  className = "w-full",
  children,
}: LogoutButtonProps) {
  const router = useRouter()

  const handleLogout = async () => {
    await signOut({ redirect: false })
    if (redirectTo) {
      router.push(redirectTo)
    } else {
      router.push("/login")
    }
    router.refresh()
  }

  return (
    <Button
      onClick={handleLogout}
      variant={variant}
      className={className}
    >
      {children || (
        <>
          <LogOut className="mr-2 h-4 w-4" />
          Trocar de conta
        </>
      )}
    </Button>
  )
}

