"use client"

import { useState } from "react"
import { Plus, Calendar as CalendarIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { CalendarListItem } from "@/modules/calendar/actions"

interface CalendarSidebarProps {
  calendars: CalendarListItem[]
  selectedCalendarIds: string[]
  onCalendarToggle: (calendarId: string) => void
}

export function CalendarSidebar({
  calendars,
  selectedCalendarIds,
  onCalendarToggle,
}: CalendarSidebarProps) {
  const [isNewCalendarOpen, setIsNewCalendarOpen] = useState(false)
  const [newCalendarName, setNewCalendarName] = useState("")

  const handleCreateCalendar = () => {
    // Por enquanto, apenas fechar o modal
    // A criação de calendário será implementada depois
    setIsNewCalendarOpen(false)
    setNewCalendarName("")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Calendários</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Lista de Calendários */}
        <div className="space-y-3">
          {calendars.map((calendar) => (
            <div
              key={calendar.id}
              className="flex items-center justify-between p-2 rounded-lg border border-border hover:bg-accent"
            >
              <div className="flex items-center gap-2 flex-1">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: calendar.color || "#3B82F6" }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {calendar.name}
                  </p>
                  <Badge variant="outline" className="text-xs">
                    {calendar.type}
                  </Badge>
                </div>
              </div>
              <Switch
                checked={selectedCalendarIds.includes(calendar.id)}
                onCheckedChange={() => onCalendarToggle(calendar.id)}
              />
            </div>
          ))}
        </div>

        {/* Botão Novo Calendário */}
        <Dialog open={isNewCalendarOpen} onOpenChange={setIsNewCalendarOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Novo calendário
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Calendário</DialogTitle>
              <DialogDescription>
                Crie um novo calendário interno para organizar seus compromissos
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="calendar-name">Nome do Calendário</Label>
                <Input
                  id="calendar-name"
                  placeholder="Ex: Reuniões"
                  value={newCalendarName}
                  onChange={(e) => setNewCalendarName(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsNewCalendarOpen(false)}
              >
                Cancelar
              </Button>
              <Button onClick={handleCreateCalendar} disabled={!newCalendarName.trim()}>
                Criar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Botão Conectar Google Calendar */}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full">
              <CalendarIcon className="h-4 w-4 mr-2" />
              Conectar Google Calendar
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Conectar Google Calendar</DialogTitle>
              <DialogDescription>
                A integração com Google Calendar será configurada em uma etapa futura.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" asChild>
                <DialogTrigger>Fechar</DialogTrigger>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}

