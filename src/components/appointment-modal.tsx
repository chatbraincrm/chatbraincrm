"use client"

import { useState, useEffect } from "react"
import { X } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { AppointmentListItem, CalendarListItem } from "@/modules/calendar/actions"
import {
  createAppointment,
  updateAppointment,
  cancelAppointment,
  listCalendars,
} from "@/modules/calendar/actions"
import { format } from "date-fns"

interface AppointmentModalProps {
  appointment: AppointmentListItem | null
  initialSlot: { date: Date; hour: number } | null
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function AppointmentModal({
  appointment,
  initialSlot,
  isOpen,
  onClose,
  onSuccess,
}: AppointmentModalProps) {
  const [calendars, setCalendars] = useState<CalendarListItem[]>([])
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [selectedCalendarId, setSelectedCalendarId] = useState("")
  const [contactName, setContactName] = useState("")
  const [startDate, setStartDate] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endDate, setEndDate] = useState("")
  const [endTime, setEndTime] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isCanceling, setIsCanceling] = useState(false)

  const isEditMode = !!appointment

  useEffect(() => {
    if (isOpen) {
      loadCalendars()
      if (appointment) {
        // Modo edição
        setTitle(appointment.title)
        setDescription(appointment.description || "")
        setSelectedCalendarId(appointment.calendarId)
        setContactName(appointment.contactName || "")
        const start = new Date(appointment.startDate)
        const end = new Date(appointment.endDate)
        setStartDate(format(start, "yyyy-MM-dd"))
        setStartTime(format(start, "HH:mm"))
        setEndDate(format(end, "yyyy-MM-dd"))
        setEndTime(format(end, "HH:mm"))
      } else if (initialSlot) {
        // Modo criação com slot pré-selecionado
        const slotDate = new Date(initialSlot.date)
        const endDate = new Date(slotDate)
        endDate.setHours(slotDate.getHours() + 1)
        setStartDate(format(slotDate, "yyyy-MM-dd"))
        setStartTime(format(slotDate, "HH:mm"))
        setEndDate(format(endDate, "yyyy-MM-dd"))
        setEndTime(format(endDate, "HH:mm"))
        if (calendars.length > 0) {
          setSelectedCalendarId(calendars[0].id)
        }
      } else {
        // Modo criação sem slot
        const now = new Date()
        const end = new Date(now)
        end.setHours(now.getHours() + 1)
        setStartDate(format(now, "yyyy-MM-dd"))
        setStartTime(format(now, "HH:mm"))
        setEndDate(format(end, "yyyy-MM-dd"))
        setEndTime(format(end, "HH:mm"))
        if (calendars.length > 0) {
          setSelectedCalendarId(calendars[0].id)
        }
      }
    }
  }, [isOpen, appointment, initialSlot])

  const loadCalendars = async () => {
    try {
      const data = await listCalendars()
      setCalendars(data)
      if (data.length > 0 && !selectedCalendarId) {
        setSelectedCalendarId(data[0].id)
      }
    } catch (error) {
      console.error("Erro ao carregar calendários:", error)
    }
  }

  const handleSubmit = async () => {
    if (!title.trim() || !selectedCalendarId || !startDate || !startTime || !endDate || !endTime) {
      return
    }

    setIsLoading(true)
    try {
      const startDateTime = new Date(`${startDate}T${startTime}`)
      const endDateTime = new Date(`${endDate}T${endTime}`)

      if (isEditMode && appointment) {
        await updateAppointment(appointment.id, {
          calendarId: selectedCalendarId,
          title,
          description: description || undefined,
          startDate: startDateTime,
          endDate: endDateTime,
        })
      } else {
        await createAppointment({
          calendarId: selectedCalendarId,
          title,
          description: description || undefined,
          startDate: startDateTime,
          endDate: endDateTime,
          source: "AGENT_HUMAN",
        })
      }
      onSuccess()
    } catch (error) {
      console.error("Erro ao salvar compromisso:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = async () => {
    if (!appointment) return

    const reason = prompt("Motivo do cancelamento (opcional):")
    setIsCanceling(true)
    try {
      await cancelAppointment(appointment.id, reason || undefined)
      onSuccess()
    } catch (error) {
      console.error("Erro ao cancelar compromisso:", error)
    } finally {
      setIsCanceling(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Editar Compromisso" : "Novo Compromisso"}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Edite os detalhes do compromisso"
              : "Preencha os dados para criar um novo compromisso"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="calendar">Calendário *</Label>
            <Select
              value={selectedCalendarId}
              onValueChange={setSelectedCalendarId}
            >
              <SelectTrigger id="calendar">
                <SelectValue placeholder="Selecione um calendário" />
              </SelectTrigger>
              <SelectContent>
                {calendars.map((cal) => (
                  <SelectItem key={cal.id} value={cal.id}>
                    {cal.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              placeholder="Ex: Reunião com cliente"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Detalhes do compromisso..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-date">Data de Início *</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="start-time">Hora de Início *</Label>
              <Input
                id="start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="end-date">Data de Término *</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-time">Hora de Término *</Label>
              <Input
                id="end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact">Contato (opcional)</Label>
            <Input
              id="contact"
              placeholder="Nome do contato"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              A associação com contato será implementada em breve
            </p>
          </div>
        </div>

        <DialogFooter className="flex justify-between">
          <div>
            {isEditMode && (
              <Button
                variant="destructive"
                onClick={handleCancel}
                disabled={isCanceling}
              >
                {isCanceling ? "Cancelando..." : "Cancelar Compromisso"}
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
            <Button onClick={handleSubmit} disabled={isLoading}>
              {isLoading ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

