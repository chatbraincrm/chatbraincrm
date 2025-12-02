import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles } from "lucide-react"
import Link from "next/link"

interface ProFeatureCardProps {
  title?: string
  description?: string
}

export function ProFeatureCard({
  title = "Recurso disponível no plano Pro",
  description = "Este recurso está disponível apenas para workspaces no plano Pro. Em breve você poderá gerenciar sua assinatura diretamente por aqui.",
}: ProFeatureCardProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Recurso disponível no plano Pro</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Os relatórios avançados estão disponíveis apenas para workspaces no plano Pro.
            </p>
            <Link href="/app/settings/workspace">
              <Button variant="outline" size="sm">
                Ver detalhes do plano
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

