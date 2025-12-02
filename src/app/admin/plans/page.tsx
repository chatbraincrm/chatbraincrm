import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function AdminPlansPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Planos</h1>
        <p className="text-muted-foreground">
          Gerencie os planos de assinatura disponíveis
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lista de Planos</CardTitle>
          <CardDescription>
            Criação e edição de planos será implementado em breve
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64 border-2 border-dashed border-border rounded-lg">
            <p className="text-muted-foreground">
              A lista de planos aparecerá aqui
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

