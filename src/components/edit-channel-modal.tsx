"use client"

import { useState, useEffect } from "react"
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
import { updateChannel, getChannel } from "@/modules/channels/actions"

interface EditChannelModalProps {
  channel: { id: string } | null
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function EditChannelModal({
  channel,
  isOpen,
  onClose,
  onSuccess,
}: EditChannelModalProps) {
  const [channelData, setChannelData] = useState<any>(null)
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(false)

  // Campos específicos por tipo
  const [whatsappPhoneNumber, setWhatsappPhoneNumber] = useState("")
  const [whatsappBusinessId, setWhatsappBusinessId] = useState("")
  const [whatsappCloudApiToken, setWhatsappCloudApiToken] = useState("")
  const [whatsappApiKey, setWhatsappApiKey] = useState("")
  const [instagramPageId, setInstagramPageId] = useState("")
  const [instagramAppId, setInstagramAppId] = useState("")
  const [instagramAppSecret, setInstagramAppSecret] = useState("")
  const [facebookPageId, setFacebookPageId] = useState("")
  const [facebookAppId, setFacebookAppId] = useState("")
  const [facebookAppSecret, setFacebookAppSecret] = useState("")
  const [webhookSecret, setWebhookSecret] = useState("")

  useEffect(() => {
    if (channel?.id && isOpen) {
      setIsLoadingData(true)
      getChannel(channel.id)
        .then((data) => {
          setChannelData(data)
          setName(data.name || "")
          setWhatsappPhoneNumber(data.whatsappPhoneNumber || "")
          setWhatsappBusinessId(data.whatsappBusinessId || "")
          setWhatsappCloudApiToken(data.whatsappCloudApiToken || "")
          setWhatsappApiKey(data.whatsappApiKey || "")
          setInstagramPageId(data.instagramPageId || "")
          setInstagramAppId(data.instagramAppId || "")
          setInstagramAppSecret(data.instagramAppSecret || "")
          setFacebookPageId(data.facebookPageId || "")
          setFacebookAppId(data.facebookAppId || "")
          setFacebookAppSecret(data.facebookAppSecret || "")
          setWebhookSecret(data.webhookSecret || "")
        })
        .catch((error) => {
          console.error("Erro ao carregar canal:", error)
          alert("Erro ao carregar dados do canal")
        })
        .finally(() => {
          setIsLoadingData(false)
        })
    }
  }, [channel?.id, isOpen])

  const handleSubmit = async () => {
    if (!name.trim()) {
      alert("Nome é obrigatório")
      return
    }

    if (!channel?.id) return

    setIsLoading(true)
    try {
      await updateChannel(channel.id, {
        name: name.trim(),
        whatsappPhoneNumber: whatsappPhoneNumber || undefined,
        whatsappBusinessId: whatsappBusinessId || undefined,
        whatsappCloudApiToken: whatsappCloudApiToken || undefined,
        whatsappApiKey: whatsappApiKey || undefined,
        instagramPageId: instagramPageId || undefined,
        instagramAppId: instagramAppId || undefined,
        instagramAppSecret: instagramAppSecret || undefined,
        facebookPageId: facebookPageId || undefined,
        facebookAppId: facebookAppId || undefined,
        facebookAppSecret: facebookAppSecret || undefined,
        webhookSecret: webhookSecret || undefined,
      })
      onSuccess()
    } catch (error) {
      console.error("Erro ao atualizar canal:", error)
      alert("Erro ao atualizar canal. Tente novamente.")
    } finally {
      setIsLoading(false)
    }
  }

  const renderTypeSpecificFields = () => {
    if (!channelData) return null

    switch (channelData.type) {
      case "WHATSAPP_OFFICIAL":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="whatsapp-phone">Número do WhatsApp</Label>
              <Input
                id="whatsapp-phone"
                placeholder="+5511999999999"
                value={whatsappPhoneNumber}
                onChange={(e) => setWhatsappPhoneNumber(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp-business-id">Business ID</Label>
              <Input
                id="whatsapp-business-id"
                placeholder="123456789"
                value={whatsappBusinessId}
                onChange={(e) => setWhatsappBusinessId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp-cloud-token">Cloud API Token</Label>
              <Input
                id="whatsapp-cloud-token"
                type="password"
                placeholder="Token da API do WhatsApp Cloud"
                value={whatsappCloudApiToken}
                onChange={(e) => setWhatsappCloudApiToken(e.target.value)}
              />
            </div>
          </>
        )
      case "WHATSAPP_UNOFFICIAL":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="whatsapp-phone-unofficial">Número do WhatsApp</Label>
              <Input
                id="whatsapp-phone-unofficial"
                placeholder="+5511999999999"
                value={whatsappPhoneNumber}
                onChange={(e) => setWhatsappPhoneNumber(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp-api-key">API Key do Provedor</Label>
              <Input
                id="whatsapp-api-key"
                type="password"
                placeholder="Chave da API do provedor"
                value={whatsappApiKey}
                onChange={(e) => setWhatsappApiKey(e.target.value)}
              />
            </div>
          </>
        )
      case "INSTAGRAM_DM":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="instagram-page-id">Page ID</Label>
              <Input
                id="instagram-page-id"
                placeholder="123456789012345"
                value={instagramPageId}
                onChange={(e) => setInstagramPageId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instagram-app-id">App ID</Label>
              <Input
                id="instagram-app-id"
                placeholder="App ID do Instagram"
                value={instagramAppId}
                onChange={(e) => setInstagramAppId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instagram-app-secret">App Secret</Label>
              <Input
                id="instagram-app-secret"
                type="password"
                placeholder="App Secret do Instagram"
                value={instagramAppSecret}
                onChange={(e) => setInstagramAppSecret(e.target.value)}
              />
            </div>
          </>
        )
      case "FACEBOOK_MESSENGER":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="facebook-page-id">Page ID</Label>
              <Input
                id="facebook-page-id"
                placeholder="987654321098765"
                value={facebookPageId}
                onChange={(e) => setFacebookPageId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="facebook-app-id">App ID</Label>
              <Input
                id="facebook-app-id"
                placeholder="App ID do Facebook"
                value={facebookAppId}
                onChange={(e) => setFacebookAppId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="facebook-app-secret">App Secret</Label>
              <Input
                id="facebook-app-secret"
                type="password"
                placeholder="App Secret do Facebook"
                value={facebookAppSecret}
                onChange={(e) => setFacebookAppSecret(e.target.value)}
              />
            </div>
          </>
        )
      default:
        return null
    }
  }

  if (!channel?.id) return null

  if (isLoadingData) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Carregando...</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">Carregando dados do canal...</p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Canal</DialogTitle>
          <DialogDescription>
            Atualize as configurações do canal
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="channel-name">Nome do Canal *</Label>
            <Input
              id="channel-name"
              placeholder="Ex: WhatsApp Principal"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Tipo de Canal</Label>
            <Input
              value={
                channelData?.type === "WHATSAPP_OFFICIAL"
                  ? "WhatsApp Oficial"
                  : channelData?.type === "WHATSAPP_UNOFFICIAL"
                  ? "WhatsApp Não-oficial"
                  : channelData?.type === "INSTAGRAM_DM"
                  ? "Instagram DM"
                  : channelData?.type === "FACEBOOK_MESSENGER"
                  ? "Facebook Messenger"
                  : "Webchat Interno"
              }
              disabled
            />
          </div>

          <div className="space-y-4 border-t pt-4">
            <h4 className="font-medium">Configurações Específicas</h4>
            {renderTypeSpecificFields()}
          </div>

          <div className="space-y-2">
            <Label htmlFor="webhook-secret">Webhook Secret (opcional)</Label>
            <Input
              id="webhook-secret"
              type="password"
              placeholder="Segredo para validar webhooks"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Use este segredo para validar requisições de webhook
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

