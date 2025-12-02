"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Plus, Pencil, Trash2 } from "lucide-react"
import type { Department } from "@/modules/departments/departments"
import {
  getWorkspaceDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentConversationsCount,
} from "@/modules/departments/departments"
// Sistema de toast simples usando window.alert (pode ser substituído por sonner ou outro sistema)
const toast = {
  success: (message: string) => {
    // eslint-disable-next-line no-alert
    alert(`✅ ${message}`)
  },
  error: (message: string) => {
    // eslint-disable-next-line no-alert
    alert(`❌ ${message}`)
  },
}

interface DepartmentsViewProps {
  workspaceId: string
  initialDepartments: Department[]
}

export function DepartmentsView({
  workspaceId,
  initialDepartments,
}: DepartmentsViewProps) {
  const [departments, setDepartments] = useState<Department[]>(initialDepartments)
  const [isLoading, setIsLoading] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(
    null
  )
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    color: "",
    isActive: true,
  })
  const [conversationsCounts, setConversationsCounts] = useState<
    Record<string, number>
  >({})

  useEffect(() => {
    // Carregar contagens de conversas
    async function loadCounts() {
      const counts: Record<string, number> = {}
      for (const dept of departments) {
        try {
          const count = await getDepartmentConversationsCount(dept.id)
          counts[dept.id] = count
        } catch (error) {
          counts[dept.id] = 0
        }
      }
      setConversationsCounts(counts)
    }

    loadCounts()
  }, [departments])

  const handleOpenDialog = (department?: Department) => {
    if (department) {
      setEditingDepartment(department)
      setFormData({
        name: department.name,
        slug: department.slug,
        color: department.color || "",
        isActive: department.isActive,
      })
    } else {
      setEditingDepartment(null)
      setFormData({
        name: "",
        slug: "",
        color: "",
        isActive: true,
      })
    }
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setEditingDepartment(null)
    setFormData({
      name: "",
      slug: "",
      color: "",
      isActive: true,
    })
  }

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
  }

  const handleNameChange = (name: string) => {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: editingDepartment ? prev.slug : generateSlug(name),
    }))
  }

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error("O nome é obrigatório")
      return
    }

    setIsLoading(true)
    try {
      if (editingDepartment) {
        // Atualizar
        const updated = await updateDepartment({
          id: editingDepartment.id,
          name: formData.name,
          slug: formData.slug,
          color: formData.color || null,
          isActive: formData.isActive,
        })
        setDepartments((prev) =>
          prev.map((d) => (d.id === updated.id ? updated : d))
        )
        toast.success("Departamento atualizado com sucesso")
      } else {
        // Criar
        const created = await createDepartment({
          workspaceId,
          name: formData.name,
          slug: formData.slug || generateSlug(formData.name),
          color: formData.color || null,
          isActive: formData.isActive,
        })
        setDepartments((prev) => [...prev, created])
        toast.success("Departamento criado com sucesso")
      }
      handleCloseDialog()
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar departamento")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (department: Department) => {
    if (
      !confirm(
        `Tem certeza que deseja deletar o departamento "${department.name}"?`
      )
    ) {
      return
    }

    setIsLoading(true)
    try {
      await deleteDepartment(department.id)
      setDepartments((prev) => prev.filter((d) => d.id !== department.id))
      toast.success("Departamento deletado com sucesso")
    } catch (error: any) {
      toast.error(error.message || "Erro ao deletar departamento")
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleActive = async (department: Department) => {
    setIsLoading(true)
    try {
      const updated = await updateDepartment({
        id: department.id,
        isActive: !department.isActive,
      })
      setDepartments((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d))
      )
      toast.success(
        `Departamento ${updated.isActive ? "ativado" : "desativado"} com sucesso`
      )
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar departamento")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold">Lista de Departamentos</h2>
          <p className="text-sm text-muted-foreground">
            {departments.length} departamento(s) cadastrado(s)
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Departamento
        </Button>
      </div>

      {departments.length === 0 ? (
        <div className="border rounded-lg p-8 text-center">
          <p className="text-muted-foreground mb-4">
            Nenhum departamento cadastrado ainda.
          </p>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Criar Primeiro Departamento
          </Button>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Cor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Conversas</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map((department) => (
                <TableRow key={department.id}>
                  <TableCell className="font-medium">
                    {department.name}
                  </TableCell>
                  <TableCell>
                    {department.color ? (
                      <div className="flex items-center gap-2">
                        <div
                          className="h-4 w-4 rounded border"
                          style={{ backgroundColor: department.color }}
                        />
                        <span className="text-xs text-muted-foreground">
                          {department.color}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Sem cor
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={department.isActive}
                      onCheckedChange={() => handleToggleActive(department)}
                      disabled={isLoading}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    {conversationsCounts[department.id] ?? "..."}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDialog(department)}
                        disabled={isLoading}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(department)}
                        disabled={
                          isLoading ||
                          (conversationsCounts[department.id] ?? 0) > 0
                        }
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingDepartment ? "Editar Departamento" : "Novo Departamento"}
            </DialogTitle>
            <DialogDescription>
              {editingDepartment
                ? "Atualize as informações do departamento"
                : "Preencha os dados para criar um novo departamento"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ex: Comercial, Suporte Técnico"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug</Label>
              <Input
                id="slug"
                value={formData.slug}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, slug: e.target.value }))
                }
                placeholder="comercial, suporte-tecnico"
              />
              <p className="text-xs text-muted-foreground">
                Identificador único (gerado automaticamente a partir do nome)
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Cor (opcional)</Label>
              <Input
                id="color"
                value={formData.color}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, color: e.target.value }))
                }
                placeholder="#4F46E5"
              />
              <p className="text-xs text-muted-foreground">
                Cor em formato hexadecimal para badges (ex: #4F46E5)
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, isActive: checked }))
                }
              />
              <Label htmlFor="isActive">Ativo</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={isLoading}>
              {editingDepartment ? "Atualizar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

