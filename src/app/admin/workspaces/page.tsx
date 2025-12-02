import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function AdminWorkspacesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Workspaces</h1>
        <p className="text-muted-foreground">
          Gerencie todos os workspaces da plataforma
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lista de Workspaces</CardTitle>
          <CardDescription>
            Visualização e gerenciamento de workspaces será implementado em breve
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64 border-2 border-dashed border-border rounded-lg">
            <p className="text-muted-foreground">
              A tabela de workspaces aparecerá aqui
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

