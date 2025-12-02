"use client"

import { useState, useEffect } from "react"
import { CalendarSidebar } from "@/components/calendar-sidebar"
import { CalendarAgenda } from "@/components/calendar-agenda"
import type { CalendarListItem, AppointmentListItem } from "@/modules/calendar/actions"
import { listCalendars, listAppointments } from "@/modules/calendar/actions"

export function CalendarView() {
  const [calendars, setCalendars] = useState<CalendarListItem[]>([])
  const [selectedCalendarIds, setSelectedCalendarIds] = useState<string[]>([])
  const [appointments, setAppointments] = useState<AppointmentListItem[]>([])
  const [currentDate, setCurrentDate] = useState(new Date())
  const [viewMode, setViewMode] = useState<"day" | "week">("week")
  const [isLoading, setIsLoading] = useState(true)

  const loadCalendars = async () => {
    try {
      const data = await listCalendars()
      setCalendars(data)
      // Por padrão, selecionar todos os calendários
      setSelectedCalendarIds(data.map((cal) => cal.id))
    } catch (error) {
      console.error("Erro ao carregar calendários:", error)
    }
  }

  const loadAppointments = async () => {
    if (selectedCalendarIds.length === 0) {
      setAppointments([])
      return
    }

    try {
      const startDate = new Date(currentDate)
      startDate.setHours(0, 0, 0, 0)
      
      const endDate = new Date(currentDate)
      if (viewMode === "week") {
        endDate.setDate(endDate.getDate() + 6)
      }
      endDate.setHours(23, 59, 59, 999)

      const data = await listAppointments(
        selectedCalendarIds,
        startDate,
        endDate
      )
      setAppointments(data)
    } catch (error) {
      console.error("Erro ao carregar appointments:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadCalendars().catch((error) => {
      console.error("Erro ao carregar calendários:", error)
    })
  }, [])

  useEffect(() => {
    loadAppointments().catch((error) => {
      console.error("Erro ao carregar appointments:", error)
    })
  }, [selectedCalendarIds, currentDate, viewMode])

  const handleCalendarToggle = (calendarId: string) => {
    setSelectedCalendarIds((prev) =>
      prev.includes(calendarId)
        ? prev.filter((id) => id !== calendarId)
        : [...prev, calendarId]
    )
  }

  const handleRefresh = () => {
    loadAppointments()
  }

  return (
    <div className="grid grid-cols-12 gap-4" style={{ minHeight: 'calc(100vh - 12rem)' }}>
      {/* Coluna Esquerda: Lista de Calendários */}
      <div className="col-span-12 lg:col-span-3">
        <CalendarSidebar
          calendars={calendars}
          selectedCalendarIds={selectedCalendarIds}
          onCalendarToggle={handleCalendarToggle}
        />
      </div>

      {/* Coluna Direita: Visão da Agenda */}
      <div className="col-span-12 lg:col-span-9">
        <CalendarAgenda
          appointments={appointments}
          currentDate={currentDate}
          viewMode={viewMode}
          isLoading={isLoading}
          onDateChange={setCurrentDate}
          onViewModeChange={setViewMode}
          onRefresh={handleRefresh}
        />
      </div>
    </div>
  )
}

