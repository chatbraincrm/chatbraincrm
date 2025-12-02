import { AIConfigView } from "@/components/ai-config-view"

export default async function AIPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configurações de IA</h1>
        <p className="text-muted-foreground">
          Configure o comportamento da inteligência artificial
        </p>
      </div>
      <AIConfigView />
    </div>
  )
}
