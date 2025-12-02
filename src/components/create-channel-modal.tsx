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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createChannel } from "@/modules/channels/actions"

interface CreateChannelModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateChannelModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateChannelModalProps) {
  const [channelType, setChannelType] = useState("")
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(false)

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
    if (isOpen) {
      // Resetar formulário
      setChannelType("")
      setName("")
      setWhatsappPhoneNumber("")
      setWhatsappBusinessId("")
      setWhatsappCloudApiToken("")
      setWhatsappApiKey("")
      setInstagramPageId("")
      setInstagramAppId("")
      setInstagramAppSecret("")
      setFacebookPageId("")
      setFacebookAppId("")
      setFacebookAppSecret("")
      setWebhookSecret("")
    }
  }, [isOpen])

  const handleSubmit = async () => {
    if (!name.trim()) {
      alert("Nome é obrigatório")
      return
    }

    if (!channelType) {
      alert("Selecione um tipo de canal")
      return
    }

    setIsLoading(true)
    try {
      await createChannel({
        name: name.trim(),
        type: channelType,
        status: "ACTIVE",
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
      console.error("Erro ao criar canal:", error)
      alert("Erro ao criar canal. Tente novamente.")
    } finally {
      setIsLoading(false)
    }
  }

  const renderTypeSpecificFields = () => {
    switch (channelType) {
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
      case "INTERNAL_WEBCHAT":
        return (
          <p className="text-sm text-muted-foreground">
            O webchat interno não requer configurações adicionais.
          </p>
        )
      default:
        return null
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar Canal</DialogTitle>
          <DialogDescription>
            Configure um novo canal de comunicação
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
            <Label htmlFor="channel-type">Tipo de Canal *</Label>
            <Select value={channelType} onValueChange={setChannelType}>
              <SelectTrigger id="channel-type">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="WHATSAPP_OFFICIAL">WhatsApp Oficial</SelectItem>
                <SelectItem value="WHATSAPP_UNOFFICIAL">WhatsApp Não-oficial</SelectItem>
                <SelectItem value="INSTAGRAM_DM">Instagram DM</SelectItem>
                <SelectItem value="FACEBOOK_MESSENGER">Facebook Messenger</SelectItem>
                <SelectItem value="INTERNAL_WEBCHAT">Webchat Interno</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {channelType && (
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-medium">Configurações Específicas</h4>
              {renderTypeSpecificFields()}
            </div>
          )}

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
            {isLoading ? "Criando..." : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

