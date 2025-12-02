"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { AppointmentModal } from "@/components/appointment-modal"
import type { AppointmentListItem } from "@/modules/calendar/actions"
import { format, startOfWeek, addDays, addWeeks, subWeeks, isSameDay, isToday } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"

interface CalendarAgendaProps {
  appointments: AppointmentListItem[]
  currentDate: Date
  viewMode: "day" | "week"
  isLoading: boolean
  onDateChange: (date: Date) => void
  onViewModeChange: (mode: "day" | "week") => void
  onRefresh: () => void
}

export function CalendarAgenda({
  appointments,
  currentDate,
  viewMode,
  isLoading,
  onDateChange,
  onViewModeChange,
  onRefresh,
}: CalendarAgendaProps) {
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentListItem | null>(null)
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false)
  const [newAppointmentSlot, setNewAppointmentSlot] = useState<{ date: Date; hour: number } | null>(null)

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 })
  const days = Array.from({ length: viewMode === "week" ? 7 : 1 }, (_, i) =>
    addDays(weekStart, i)
  )
  const hours = Array.from({ length: 24 }, (_, i) => i)

  const getAppointmentsForSlot = (day: Date, hour: number) => {
    return appointments.filter((apt) => {
      const aptDate = apt.startDate instanceof Date ? apt.startDate : new Date(apt.startDate)
      const aptHour = aptDate.getHours()
      return isSameDay(aptDate, day) && aptHour === hour
    })
  }

  const handlePreviousWeek = () => {
    onDateChange(subWeeks(currentDate, 1))
  }

  const handleNextWeek = () => {
    onDateChange(addWeeks(currentDate, 1))
  }

  const handleToday = () => {
    onDateChange(new Date())
  }

  const handleSlotClick = (day: Date, hour: number) => {
    const slotDate = new Date(day)
    slotDate.setHours(hour, 0, 0, 0)
    setNewAppointmentSlot({ date: slotDate, hour })
    setIsAppointmentModalOpen(true)
  }

  const handleAppointmentClick = (appointment: AppointmentListItem) => {
    setSelectedAppointment(appointment)
    setIsAppointmentModalOpen(true)
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={handlePreviousWeek}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={handleToday}>
              Hoje
            </Button>
            <Button variant="outline" size="icon" onClick={handleNextWeek}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <h2 className="text-lg font-semibold">
              {format(currentDate, "MMMM yyyy", { locale: ptBR })}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Select value={viewMode} onValueChange={(v) => onViewModeChange(v as "day" | "week")}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="day">Dia</SelectItem>
                <SelectItem value="week">Semana</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={format(currentDate, "yyyy-MM-dd")}
              onChange={(e) => {
                if (e.target.value) {
                  onDateChange(new Date(e.target.value))
                }
              }}
              className="w-40"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-auto">
        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <TooltipProvider>
            <div className="relative">
            {/* Cabeçalho com dias */}
            <div className="sticky top-0 z-10 bg-background border-b">
              <div className="grid grid-cols-8">
                <div className="p-2 border-r border-border"></div>
                {days.map((day) => (
                  <div
                    key={day.toISOString()}
                    className={`p-2 text-center border-r border-border ${
                      isToday(day) ? "bg-primary/10" : ""
                    }`}
                  >
                    <p className="text-xs text-muted-foreground">
                      {format(day, "EEE", { locale: ptBR })}
                    </p>
                    <p
                      className={`text-lg font-semibold ${
                        isToday(day) ? "text-primary" : ""
                      }`}
                    >
                      {format(day, "d")}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Grid de horários */}
            {hours.map((hour) => (
                <div key={hour} className="grid grid-cols-8 border-b border-border min-h-[60px]">
                  {/* Coluna de horário */}
                  <div className="p-2 border-r border-border text-right">
                    <span className="text-xs text-muted-foreground">
                      {hour.toString().padStart(2, "0")}:00
                    </span>
                  </div>

                  {/* Colunas dos dias */}
                  {days.map((day) => {
                    const slotAppointments = getAppointmentsForSlot(day, hour)
                    return (
                      <div
                        key={`${day.toISOString()}-${hour}`}
                        className="border-r border-border p-1 cursor-pointer hover:bg-accent/50 transition-colors"
                        onClick={() => handleSlotClick(day, hour)}
                      >
                        {slotAppointments.map((apt) => {
                          const startDate = apt.startDate instanceof Date ? apt.startDate : new Date(apt.startDate)
                          const endDate = apt.endDate instanceof Date ? apt.endDate : new Date(apt.endDate)
                          const startMinutes = startDate.getMinutes()
                          const duration = (endDate.getTime() - startDate.getTime()) / (1000 * 60)
                          
                          return (
                            <Tooltip key={apt.id}>
                              <TooltipTrigger asChild>
                                <div
                                  className="rounded p-1 text-xs mb-1 cursor-pointer"
                                  style={{
                                    backgroundColor: apt.calendarColor || "#3B82F6",
                                    color: "white",
                                    minHeight: `${Math.max(20, duration / 2)}px`,
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleAppointmentClick(apt)
                                  }}
                                >
                                  <p className="font-medium truncate">{apt.title}</p>
                                  {apt.contactName && (
                                    <p className="text-xs opacity-90 truncate">
                                      {apt.contactName}
                                    </p>
                                  )}
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="space-y-1">
                                  <p className="font-semibold">{apt.title}</p>
                                  {apt.description && <p className="text-xs">{apt.description}</p>}
                                  <p className="text-xs">
                                    {format(startDate, "HH:mm", { locale: ptBR })} -{" "}
                                    {format(endDate, "HH:mm", { locale: ptBR })}
                                  </p>
                                  <div className="flex gap-1 mt-1">
                                    <Badge variant="outline" className="text-xs">
                                      {apt.status}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                      {apt.source}
                                    </Badge>
                                  </div>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </TooltipProvider>
        )}
      </CardContent>

      {/* Modal de Appointment */}
      {isAppointmentModalOpen && (
        <AppointmentModal
          appointment={selectedAppointment}
          initialSlot={newAppointmentSlot}
          isOpen={isAppointmentModalOpen}
          onClose={() => {
            setIsAppointmentModalOpen(false)
            setSelectedAppointment(null)
            setNewAppointmentSlot(null)
          }}
          onSuccess={() => {
            setIsAppointmentModalOpen(false)
            setSelectedAppointment(null)
            setNewAppointmentSlot(null)
            onRefresh()
          }}
        />
      )}
    </Card>
  )
}

