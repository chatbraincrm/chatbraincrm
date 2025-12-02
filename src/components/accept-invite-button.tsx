"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { acceptWorkspaceInvite } from "@/modules/workspaces/invites"
import { Loader2, CheckCircle2 } from "lucide-react"

interface AcceptInviteButtonProps {
  token: string
}

export function AcceptInviteButton({ token }: AcceptInviteButtonProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleAccept = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await acceptWorkspaceInvite(token)

      if (result.ok) {
        setSuccess(true)
        setTimeout(() => {
          router.push("/app/dashboard")
          router.refresh()
        }, 1500)
      } else {
        setError(result.message || "Erro ao aceitar convite")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao aceitar convite")
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-lg bg-green-500/15 p-3 text-green-700 dark:text-green-400">
        <CheckCircle2 className="h-5 w-5" />
        <span className="text-sm font-medium">Convite aceito! Redirecionando...</span>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {error && (
        <div className="rounded-lg bg-destructive/15 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      <Button
        onClick={handleAccept}
        disabled={isLoading}
        className="w-full"
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Aceitando...
          </>
        ) : (
          "Aceitar convite"
        )}
      </Button>
    </div>
  )
}

