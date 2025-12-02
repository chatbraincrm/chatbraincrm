import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface AccessDeniedCardProps {
  title?: string
  description?: string
  redirectTo?: string
  redirectLabel?: string
}

export function AccessDeniedCard({
  title = "Acesso Negado",
  description = "Você não tem permissão para acessar esta página.",
  redirectTo = "/app/dashboard",
  redirectLabel = "Voltar ao Dashboard",
}: AccessDeniedCardProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Link href={redirectTo}>
            <Button variant="outline">{redirectLabel}</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}

