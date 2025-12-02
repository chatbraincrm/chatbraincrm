import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Página não encontrada</CardTitle>
          <CardDescription>
            A página que você está procurando não existe
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/app/dashboard">
            <Button className="w-full">Voltar para o Dashboard</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}

