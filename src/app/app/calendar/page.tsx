import { CalendarView } from "@/components/calendar-view"

export default async function CalendarPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Calendário</h1>
        <p className="text-muted-foreground">
          Gerencie sua agenda e compromissos
        </p>
      </div>
      <CalendarView />
    </div>
  )
}
