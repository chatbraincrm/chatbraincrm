"use client"

import { useState, useEffect } from "react"
import { Plus, Copy, ExternalLink, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  listLeadForms,
  deleteLeadForm,
  type CreateLeadFormInput,
} from "@/modules/crm/lead-form-actions"
import { LeadFormModal } from "@/components/lead-form-modal"

type LeadFormsViewProps = {
  forms: any[]
  pipelines: any[]
  users: any[]
  baseUrl: string
  workspaceName: string
}

export function LeadFormsView({
  forms: initialForms,
  pipelines,
  users,
  baseUrl,
  workspaceName,
}: LeadFormsViewProps) {
  const [forms, setForms] = useState(initialForms)
  const [isLoading, setIsLoading] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingForm, setEditingForm] = useState<any | null>(null)

  const loadForms = async () => {
    setIsLoading(true)
    try {
      const data = await listLeadForms()
      setForms(data)
    } catch (error) {
      console.error("Erro ao carregar formulários:", error)
      alert("Erro ao carregar formulários")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (formId: string) => {
    if (!confirm("Tem certeza que deseja excluir este formulário?")) {
      return
    }

    try {
      await deleteLeadForm(formId)
      await loadForms()
      alert("Formulário excluído com sucesso")
    } catch (error: any) {
      console.error("Erro ao excluir formulário:", error)
      alert(error.message || "Erro ao excluir formulário")
    }
  }

  const handleCopyUrl = (slug: string) => {
    const url = `${baseUrl}/forms/${slug}`
    navigator.clipboard.writeText(url)
    alert("URL copiada para a área de transferência")
  }

  const getPipelineName = (pipelineId: string | null) => {
    if (!pipelineId) return "-"
    const pipeline = pipelines.find((p) => p.id === pipelineId)
    return pipeline?.name || "-"
  }

  const getUserName = (userId: string | null) => {
    if (!userId) return "-"
    const user = users.find((u) => u.id === userId)
    return user?.name || "-"
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Formulários de Lead</h1>
          <p className="text-muted-foreground">
            Crie formulários públicos para capturar leads em landing pages
          </p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Criar formulário
        </Button>
      </div>

      {forms.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">
              Nenhum formulário criado ainda
            </p>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar primeiro formulário
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Formulários</CardTitle>
            <CardDescription>
              Gerencie seus formulários de captura de leads
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pipeline</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>URL Pública</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {forms.map((form) => (
                  <TableRow key={form.id}>
                    <TableCell className="font-medium">{form.name}</TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">
                        {form.slug}
                      </code>
                    </TableCell>
                    <TableCell>
                      <Badge variant={form.active ? "default" : "secondary"}>
                        {form.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell>{getPipelineName(form.pipelineId)}</TableCell>
                    <TableCell>{getUserName(form.assignUserId)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-muted px-2 py-1 rounded truncate max-w-xs">
                          {baseUrl}/forms/{form.slug}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyUrl(form.slug)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            window.open(`${baseUrl}/forms/${form.slug}`, "_blank")
                          }
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingForm(form)}
                        >
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(form.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {isCreateModalOpen && (
        <LeadFormModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => {
            setIsCreateModalOpen(false)
            loadForms()
          }}
          pipelines={pipelines}
          users={users}
        />
      )}

      {editingForm && (
        <LeadFormModal
          isOpen={!!editingForm}
          onClose={() => setEditingForm(null)}
          onSuccess={() => {
            setEditingForm(null)
            loadForms()
          }}
          form={editingForm}
          pipelines={pipelines}
          users={users}
        />
      )}
    </div>
  )
}

