import { getCurrentWorkspace } from "@/lib/get-current-workspace"
import { getDashboardMetrics, getDashboardSummaryCards } from "@/modules/dashboard/metrics"
import { DashboardMetrics } from "@/components/dashboard-metrics"
import { DashboardProCharts } from "@/components/dashboard/dashboard-pro-charts"

export default async function DashboardPage() {
  // getCurrentWorkspace() agora lança erro se não houver workspace
  const workspace = await getCurrentWorkspace()
  const metrics = await getDashboardMetrics()
  const summary = await getDashboardSummaryCards("30d")

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Dashboard – {workspace.name}
        </h1>
        <p className="text-muted-foreground">
          Visão geral do seu workspace
        </p>
      </div>

      {/* Cards de métricas principais */}
      <DashboardMetrics metrics={metrics} summary={summary} />

      {/* Seção de gráficos analíticos */}
      <section className="mt-8">
        <DashboardProCharts workspaceId={workspace.id} initialRange="30d" />
      </section>
    </div>
  )
}
