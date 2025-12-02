"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Briefcase,
  Plus,
  Zap,
  CheckSquare,
  MessageSquare,
  ArrowRight,
  Phone,
  Mail,
  Tag,
  Calendar,
  Clock,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { getInboxLeadDetails, type InboxLeadDetails } from "@/modules/inbox/inbox-lead-loader"
import { getDefaultPipelineWithStages } from "@/modules/crm/actions"
import { CreateDealModal } from "@/components/create-deal-modal"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale/pt-BR"

interface InboxLeadPanelProps {
  conversationId: string | null
  contactId?: string | null
  contactName?: string
  channelType?: string
  channelName?: string
}

export function InboxLeadPanel({
  conversationId,
  contactId,
  contactName,
  channelType,
  channelName,
}: InboxLeadPanelProps) {
  const [leadDetails, setLeadDetails] = useState<InboxLeadDetails | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isCreateDealModalOpen, setIsCreateDealModalOpen] = useState(false)
  const [pipelineData, setPipelineData] = useState<any>(null)

  const loadLeadDetails = async () => {
    if (!conversationId) {
      setLeadDetails(null)
      return
    }

    setIsLoading(true)
    try {
      const data = await getInboxLeadDetails(conversationId)
      setLeadDetails(data)
    } catch (error) {
      console.error("Erro ao carregar detalhes do lead:", error)
      setLeadDetails(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadLeadDetails()
  }, [conversationId])

  const handleCreateDeal = async () => {
    try {
      const pipeline = await getDefaultPipelineWithStages()
      if (pipeline) {
        setPipelineData(pipeline)
        setIsCreateDealModalOpen(true)
      } else {
        alert("Nenhum pipeline encontrado. Configure um pipeline primeiro.")
      }
    } catch (error) {
      console.error("Erro ao carregar pipeline:", error)
      alert("Erro ao carregar pipeline. Tente novamente.")
    }
  }

  const getChannelBadge = (type?: string) => {
    const labels: Record<string, string> = {
      WHATSAPP_OFFICIAL: "WhatsApp Oficial",
      WHATSAPP_UNOFFICIAL: "WhatsApp",
      INSTAGRAM_DM: "Instagram",
      FACEBOOK_MESSENGER: "Messenger",
      INTERNAL_WEBCHAT: "Webchat",
    }

    return labels[type || ""] || channelName || type || "Canal"
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "DEAL_MOVED":
      case "DEAL_CREATED":
        return <Briefcase className="h-4 w-4" />
      case "AUTOMATION":
        return <Zap className="h-4 w-4" />
      case "TASK":
        return <CheckSquare className="h-4 w-4" />
      case "MESSAGE":
        return <MessageSquare className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const formatCurrency = (cents: number | null, currency: string | null) => {
    if (!cents) return "Não informado"
    const value = cents / 100
    const symbol = currency === "BRL" ? "R$" : currency || "R$"
    return `${symbol} ${value.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  if (!conversationId) {
    return (
      <Card className="h-full flex flex-col">
        <CardContent className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-lg font-medium">Selecione uma conversa</p>
            <p className="text-sm text-muted-foreground">
              Escolha uma conversa para ver os detalhes do lead
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isLoading) {
    return (
      <Card className="h-full flex flex-col">
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (!leadDetails) {
    return (
      <Card className="h-full flex flex-col">
        <CardContent className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Erro ao carregar detalhes do lead
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className="h-full flex flex-col bg-card border border-border rounded-xl shadow-sm">
        {/* Header */}
        <CardHeader className="space-y-3 border-b border-border bg-muted/60">
          <div>
            <h3 className="font-semibold text-lg">
              {leadDetails.profile.name || contactName || "Sem nome"}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <Badge className="text-xs bg-accent/10 text-accent border border-accent/20">
                {getChannelBadge(channelType)}
              </Badge>
              <Badge className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100">
                Lead ativo
              </Badge>
            </div>
          </div>

          {/* Botões de ação */}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCreateDeal}
              className="text-xs"
            >
              <Plus className="h-3 w-3 mr-1" />
              Adicionar negócio
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              disabled
              title="Em breve"
            >
              <Zap className="h-3 w-3 mr-1" />
              Executar automação
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              disabled
              title="Em breve"
            >
              <CheckSquare className="h-3 w-3 mr-1" />
              Adicionar tarefa
            </Button>
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-4 space-y-6">
              {/* Seção Perfil */}
              <div>
                <h4 className="font-semibold text-sm mb-3">Perfil</h4>
                <div className="space-y-2 text-sm">
                  {leadDetails.profile.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Telefone:</span>
                      <span>{leadDetails.profile.phone}</span>
                    </div>
                  )}
                  {leadDetails.profile.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">E-mail:</span>
                      <span>{leadDetails.profile.email}</span>
                    </div>
                  )}
                  {leadDetails.profile.source && (
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Origem:</span>
                      <span>{leadDetails.profile.source}</span>
                    </div>
                  )}
                  {leadDetails.profile.tags.length > 0 && (
                    <div className="flex items-start gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <span className="text-muted-foreground">Tags: </span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {leadDetails.profile.tags.map((tag) => (
                            <Badge
                              key={tag.id}
                              className="text-xs"
                              style={{
                                backgroundColor: `${tag.color}20`,
                                color: tag.color,
                                borderColor: `${tag.color}40`,
                              }}
                            >
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Seção Negócio */}
              <div>
                <h4 className="font-semibold text-sm mb-3">Negócio</h4>
                {leadDetails.deal ? (
                  <div className="space-y-3">
                    <div>
                      <p className="font-medium text-sm">{leadDetails.deal.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {leadDetails.deal.pipelineName} → {leadDetails.deal.stageName}
                      </p>
                    </div>
                    <div className="space-y-1 text-sm">
                      <div>
                        <span className="text-muted-foreground">Valor: </span>
                        <span className="font-medium">
                          {formatCurrency(
                            leadDetails.deal.valueCents,
                            leadDetails.deal.currency
                          )}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Status: </span>
                        <Badge
                          variant={
                            leadDetails.deal.status === "WON"
                              ? "default"
                              : leadDetails.deal.status === "LOST"
                              ? "destructive"
                              : "secondary"
                          }
                          className="text-xs"
                        >
                          {leadDetails.deal.status === "WON"
                            ? "Ganhou"
                            : leadDetails.deal.status === "LOST"
                            ? "Perdido"
                            : "Aberto"}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Link href="/app/crm">
                        <Button size="sm" variant="outline" className="text-xs">
                          <Briefcase className="h-3 w-3 mr-1" />
                          Ver no CRM
                        </Button>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Nenhum negócio associado
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCreateDeal}
                      className="text-xs"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Criar novo negócio
                    </Button>
                  </div>
                )}
              </div>

              <Separator />

              {/* Seção Histórico */}
              <div>
                <h4 className="font-semibold text-sm mb-3">Histórico</h4>
                {leadDetails.activities.length > 0 ? (
                  <div className="space-y-4">
                    {leadDetails.activities.map((activity, index) => (
                      <div key={activity.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted">
                            {getActivityIcon(activity.type)}
                          </div>
                          {index < leadDetails.activities.length - 1 && (
                            <div className="w-0.5 h-full bg-border mt-2" />
                          )}
                        </div>
                        <div className="flex-1 pb-4">
                          <p className="font-medium text-sm">{activity.title}</p>
                          {activity.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {activity.description}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDistanceToNow(activity.createdAt, {
                              addSuffix: true,
                              locale: ptBR,
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma atividade registrada
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Modal de Criar Deal */}
      {isCreateDealModalOpen && pipelineData && conversationId && (
        <CreateDealModal
          pipelineId={pipelineData.id}
          stages={pipelineData.stages}
          isOpen={isCreateDealModalOpen}
          onClose={() => {
            setIsCreateDealModalOpen(false)
            setPipelineData(null)
          }}
          onSuccess={() => {
            setIsCreateDealModalOpen(false)
            setPipelineData(null)
            loadLeadDetails()
          }}
          initialData={{
            title: leadDetails.profile.name
              ? `${leadDetails.profile.name} – oportunidade`
              : "Novo negócio",
            contactId: leadDetails.profile.id || contactId || undefined,
            conversationId: conversationId,
          }}
        />
      )}
    </>
  )
}

