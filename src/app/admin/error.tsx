"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Erro no painel admin:", error)
  }, [error])

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Erro no painel administrativo</CardTitle>
          <CardDescription>
            Ocorreu um erro ao carregar esta página
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {error.message || "Erro desconhecido"}
          </p>
          <div className="flex gap-2">
            <Button onClick={reset} variant="outline" className="flex-1">
              Tentar novamente
            </Button>
            <Button asChild variant="default" className="flex-1">
              <a href="/app/dashboard">Voltar</a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

