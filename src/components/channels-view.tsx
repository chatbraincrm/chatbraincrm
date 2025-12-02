"use client"

import { useState, useEffect } from "react"
import { Plus, Copy, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { listChannels, createChannel, updateChannel, deleteChannel } from "@/modules/channels/actions"
import { CreateChannelModal } from "@/components/create-channel-modal"
import { EditChannelModal } from "@/components/edit-channel-modal"
import { EvolutionQRModal } from "@/components/evolution-qr-modal"
import { WhatsappQRModal } from "@/components/whatsapp-qr-modal"
// Toast será implementado depois

export function ChannelsView() {
  const [channels, setChannels] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingChannel, setEditingChannel] = useState<any | null>(null)
  const [evolutionChannelId, setEvolutionChannelId] = useState<string | null>(null)
  const [isEvolutionModalOpen, setIsEvolutionModalOpen] = useState(false)
  const [isWhatsappModalOpen, setIsWhatsappModalOpen] = useState(false)
  // const { toast } = useToast() // TODO: implementar toast

  const loadChannels = async () => {
    setIsLoading(true)
    try {
      const data = await listChannels()
      setChannels(data)
    } catch (error) {
      console.error("Erro ao carregar canais:", error)
      // toast({ title: "Erro", description: "Não foi possível carregar os canais", variant: "destructive" })
      console.error("Erro ao carregar canais")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadChannels()
  }, [])

  const handleToggleStatus = async (channelId: string, currentStatus: string) => {
    try {
      await updateChannel(channelId, {
        status: currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      })
      await loadChannels()
      // toast({ title: "Sucesso", description: "Status do canal atualizado" })
      console.log("Status atualizado")
    } catch (error) {
      console.error("Erro ao atualizar status:", error)
      // toast({ title: "Erro", description: "Não foi possível atualizar o status", variant: "destructive" })
      console.error("Erro ao atualizar status")
    }
  }

  const handleCopyWebhookUrl = (channelId: string) => {
    const url = `${window.location.origin}/api/webhooks/channels/${channelId}`
    navigator.clipboard.writeText(url)
    // toast({ title: "Copiado!", description: "URL do webhook copiada para a área de transferência" })
    alert("URL copiada para a área de transferência")
  }

  const handleConnectEvolution = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/channels/evolution/create", {
        method: "POST",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao criar canal Evolution")
      }

      setEvolutionChannelId(data.channelId)
      setIsEvolutionModalOpen(true)
      await loadChannels() // Recarregar lista de canais
    } catch (error) {
      console.error("Erro ao conectar Evolution:", error)
      alert(error instanceof Error ? error.message : "Erro desconhecido")
    } finally {
      setIsLoading(false)
    }
  }

  const handleConnectWhatsapp = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/whatsapp/connect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao conectar WhatsApp")
      }

      // Se sucesso, abrir modal com QR
      if (data.success) {
        setIsWhatsappModalOpen(true)
      } else {
        throw new Error("Resposta inesperada do servidor")
      }
    } catch (error) {
      console.error("Erro ao conectar WhatsApp:", error)
      alert(error instanceof Error ? error.message : "Erro desconhecido")
    } finally {
      setIsLoading(false)
    }
  }

  const getChannelTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      WHATSAPP_OFFICIAL: "WhatsApp Oficial",
      WHATSAPP_UNOFFICIAL: "WhatsApp Não-oficial",
      INSTAGRAM_DM: "Instagram DM",
      FACEBOOK_MESSENGER: "Facebook Messenger",
      INTERNAL_WEBCHAT: "Webchat Interno",
    }
    return labels[type] || type
  }

  const getChannelTypeBadgeVariant = (type: string) => {
    if (type === "WHATSAPP_OFFICIAL" || type === "WHATSAPP_UNOFFICIAL") {
      return "default"
    }
    if (type === "INSTAGRAM_DM") {
      return "secondary"
    }
    if (type === "FACEBOOK_MESSENGER") {
      return "outline"
    }
    return "outline"
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Canais Configurados</h2>
          <p className="text-sm text-muted-foreground">
            {channels.length} {channels.length === 1 ? "canal" : "canais"} configurado{channels.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleConnectWhatsapp}
            disabled={isLoading}
          >
            <Plus className="h-4 w-4 mr-2" />
            Conectar WhatsApp
          </Button>
          <Button
            variant="outline"
            onClick={handleConnectEvolution}
            disabled={isLoading}
          >
            <Plus className="h-4 w-4 mr-2" />
            Conectar WhatsApp (Evolution)
          </Button>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Adicionar canal
          </Button>
        </div>
      </div>

      {channels.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">
              Nenhum canal configurado ainda
            </p>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar primeiro canal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Canais</CardTitle>
            <CardDescription>
              Gerencie seus canais de comunicação
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Webhook URL</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {channels.map((channel) => (
                  <TableRow key={channel.id}>
                    <TableCell className="font-medium">{channel.name}</TableCell>
                    <TableCell>
                      <Badge variant={getChannelTypeBadgeVariant(channel.type)}>
                        {getChannelTypeLabel(channel.type)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={channel.status === "ACTIVE"}
                          onCheckedChange={() => handleToggleStatus(channel.id, channel.status)}
                        />
                        <span className="text-sm">
                          {channel.status === "ACTIVE" ? "Ativo" : "Inativo"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          /api/webhooks/channels/{channel.id.slice(0, 8)}...
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyWebhookUrl(channel.id)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(channel.createdAt).toLocaleDateString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingChannel(channel)}
                        >
                          Editar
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
        <CreateChannelModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => {
            setIsCreateModalOpen(false)
            loadChannels()
          }}
        />
      )}

      {editingChannel && (
        <EditChannelModal
          channel={editingChannel}
          isOpen={!!editingChannel}
          onClose={() => setEditingChannel(null)}
          onSuccess={() => {
            setEditingChannel(null)
            loadChannels()
          }}
        />
      )}

      {evolutionChannelId && (
        <EvolutionQRModal
          isOpen={isEvolutionModalOpen}
          onClose={() => {
            setIsEvolutionModalOpen(false)
            setEvolutionChannelId(null)
            loadChannels()
          }}
          channelId={evolutionChannelId}
          onSuccess={() => {
            loadChannels()
          }}
        />
      )}

      <WhatsappQRModal
        isOpen={isWhatsappModalOpen}
        onClose={() => {
          setIsWhatsappModalOpen(false)
          loadChannels()
        }}
        onSuccess={() => {
          loadChannels()
        }}
      />
    </div>
  )
}

