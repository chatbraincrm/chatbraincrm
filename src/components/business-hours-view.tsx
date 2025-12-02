"use client"

import { useState, useEffect } from "react"
import { Plus, Trash2, Edit } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  getBusinessHours,
  updateBusinessHours,
  listHolidays,
  createHoliday,
  updateHoliday,
  deleteHoliday,
  type BusinessHoursInput,
} from "@/modules/settings/business-hours-actions"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"

const DAYS = [
  { key: "monday", label: "Segunda-feira" },
  { key: "tuesday", label: "Terça-feira" },
  { key: "wednesday", label: "Quarta-feira" },
  { key: "thursday", label: "Quinta-feira" },
  { key: "friday", label: "Sexta-feira" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
] as const

export function BusinessHoursView() {
  const [businessHours, setBusinessHours] = useState<any>(null)
  const [holidays, setHolidays] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false)
  const [editingHoliday, setEditingHoliday] = useState<any | null>(null)
  const [deletingHolidayId, setDeletingHolidayId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Form state
  const [formData, setFormData] = useState<BusinessHoursInput>({
    timezone: "America/Sao_Paulo",
    enabled: true,
    allowAiOutsideHours: true,
  })

  const [holidayForm, setHolidayForm] = useState({
    name: "",
    date: "",
    isFullDay: true,
  })

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [hours, holidaysList] = await Promise.all([
        getBusinessHours(),
        listHolidays(),
      ])

      if (hours) {
        setBusinessHours(hours)
        setFormData({
          timezone: hours.timezone || "America/Sao_Paulo",
          mondayOpen: hours.mondayOpen,
          mondayClose: hours.mondayClose,
          tuesdayOpen: hours.tuesdayOpen,
          tuesdayClose: hours.tuesdayClose,
          wednesdayOpen: hours.wednesdayOpen,
          wednesdayClose: hours.wednesdayClose,
          thursdayOpen: hours.thursdayOpen,
          thursdayClose: hours.thursdayClose,
          fridayOpen: hours.fridayOpen,
          fridayClose: hours.fridayClose,
          saturdayOpen: hours.saturdayOpen,
          saturdayClose: hours.saturdayClose,
          sundayOpen: hours.sundayOpen,
          sundayClose: hours.sundayClose,
          enabled: hours.enabled,
          allowAiOutsideHours: hours.allowAiOutsideHours,
        })
      }

      setHolidays(holidaysList)
    } catch (error) {
      console.error("Erro ao carregar dados:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSaveBusinessHours = async () => {
    setIsSaving(true)
    try {
      await updateBusinessHours(formData)
      await loadData()
      alert("Horário comercial salvo com sucesso!")
    } catch (error) {
      console.error("Erro ao salvar:", error)
      alert("Erro ao salvar horário comercial. Tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleOpenHolidayModal = (holiday?: any) => {
    if (holiday) {
      setEditingHoliday(holiday)
      setHolidayForm({
        name: holiday.name,
        date: format(new Date(holiday.date), "yyyy-MM-dd"),
        isFullDay: holiday.isFullDay,
      })
    } else {
      setEditingHoliday(null)
      setHolidayForm({
        name: "",
        date: "",
        isFullDay: true,
      })
    }
    setIsHolidayModalOpen(true)
  }

  const handleSaveHoliday = async () => {
    if (!holidayForm.name || !holidayForm.date) {
      alert("Preencha nome e data do feriado")
      return
    }

    try {
      const date = new Date(holidayForm.date)
      date.setHours(0, 0, 0, 0)

      if (editingHoliday) {
        await updateHoliday(editingHoliday.id, {
          name: holidayForm.name,
          date,
          isFullDay: holidayForm.isFullDay,
        })
      } else {
        await createHoliday({
          name: holidayForm.name,
          date,
          isFullDay: holidayForm.isFullDay,
        })
      }

      setIsHolidayModalOpen(false)
      await loadData()
      alert("Feriado salvo com sucesso!")
    } catch (error) {
      console.error("Erro ao salvar feriado:", error)
      alert("Erro ao salvar feriado. Tente novamente.")
    }
  }

  const handleDeleteHoliday = async () => {
    if (!deletingHolidayId) return

    try {
      await deleteHoliday(deletingHolidayId)
      setDeletingHolidayId(null)
      await loadData()
      alert("Feriado excluído com sucesso!")
    } catch (error) {
      console.error("Erro ao excluir feriado:", error)
      alert("Erro ao excluir feriado. Tente novamente.")
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Horário Comercial */}
      <Card>
        <CardHeader>
          <CardTitle>Horário Comercial</CardTitle>
          <CardDescription>
            Configure os horários de funcionamento do seu workspace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Input
              id="timezone"
              value={formData.timezone}
              onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
              placeholder="America/Sao_Paulo"
            />
            <p className="text-xs text-muted-foreground">
              Use o formato IANA (ex: America/Sao_Paulo, America/New_York)
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Dias da Semana</Label>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dia</TableHead>
                  <TableHead>Atende?</TableHead>
                  <TableHead>Abre às</TableHead>
                  <TableHead>Fecha às</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {DAYS.map((day) => {
                  const openKey = `${day.key}Open` as keyof BusinessHoursInput
                  const closeKey = `${day.key}Close` as keyof BusinessHoursInput
                  const isOpen = !!(formData[openKey] && formData[closeKey])

                  return (
                    <TableRow key={day.key}>
                      <TableCell className="font-medium">{day.label}</TableCell>
                      <TableCell>
                        <Switch
                          checked={isOpen}
                          onCheckedChange={(checked) => {
                            setFormData({
                              ...formData,
                              [openKey]: checked ? "09:00" : null,
                              [closeKey]: checked ? "18:00" : null,
                            })
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        {isOpen && (
                          <Input
                            type="time"
                            value={formData[openKey] || ""}
                            onChange={(e) =>
                              setFormData({ ...formData, [openKey]: e.target.value })
                            }
                            className="w-32"
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {isOpen && (
                          <Input
                            type="time"
                            value={formData[closeKey] || ""}
                            onChange={(e) =>
                              setFormData({ ...formData, [closeKey]: e.target.value })
                            }
                            className="w-32"
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Ativar regras de horário comercial</Label>
                <p className="text-xs text-muted-foreground">
                  Quando desativado, o workspace funciona 24 horas
                </p>
              </div>
              <Switch
                checked={formData.enabled}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, enabled: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>IA pode responder fora do horário</Label>
                <p className="text-xs text-muted-foreground">
                  Quando ativado, a IA responde mesmo fora do horário, mas com tom de "fora de horário"
                </p>
              </div>
              <Switch
                checked={formData.allowAiOutsideHours}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, allowAiOutsideHours: checked })
                }
              />
            </div>
          </div>

          <Button onClick={handleSaveBusinessHours} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Salvar Horário Comercial"}
          </Button>
        </CardContent>
      </Card>

      {/* Feriados */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Feriados</CardTitle>
              <CardDescription>
                Configure os feriados e datas especiais do seu workspace
              </CardDescription>
            </div>
            <Button onClick={() => handleOpenHolidayModal()}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Feriado
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {holidays.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhum feriado cadastrado
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Dia Inteiro</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holidays.map((holiday) => (
                  <TableRow key={holiday.id}>
                    <TableCell>
                      {format(new Date(holiday.date), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell className="font-medium">{holiday.name}</TableCell>
                    <TableCell>{holiday.isFullDay ? "Sim" : "Não"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenHolidayModal(holiday)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingHolidayId(holiday.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modal de Feriado */}
      <Dialog open={isHolidayModalOpen} onOpenChange={setIsHolidayModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingHoliday ? "Editar Feriado" : "Adicionar Feriado"}
            </DialogTitle>
            <DialogDescription>
              Configure o feriado ou data especial
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="holiday-name">Nome</Label>
              <Input
                id="holiday-name"
                value={holidayForm.name}
                onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
                placeholder="Ex: Natal, Ano Novo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="holiday-date">Data</Label>
              <Input
                id="holiday-date"
                type="date"
                value={holidayForm.date}
                onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="holiday-full-day">Dia Inteiro</Label>
              <Switch
                id="holiday-full-day"
                checked={holidayForm.isFullDay}
                onCheckedChange={(checked) =>
                  setHolidayForm({ ...holidayForm, isFullDay: checked })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsHolidayModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveHoliday}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alert Dialog de Exclusão */}
      <AlertDialog
        open={deletingHolidayId !== null}
        onOpenChange={(open) => !open && setDeletingHolidayId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Feriado</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este feriado? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteHoliday} className="bg-destructive">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

