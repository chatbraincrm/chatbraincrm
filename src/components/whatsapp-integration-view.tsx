"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, QrCode, CheckCircle2, XCircle, Clock } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import Link from "next/link"

interface WhatsappInstance {
  id: string
  workspaceId: string
  provider: string
  instanceName: string
  status: string
  phoneNumber: string | null
  lastQrCode: string | null
}

interface WhatsappCrmSettings {
  id: string
  autoCreateDeal: boolean
}

interface WhatsappIntegrationViewProps {
  initialInstance: WhatsappInstance | null
  crmSettings: WhatsappCrmSettings | null
}

export function WhatsappIntegrationView({
  initialInstance,
  crmSettings,
}: WhatsappIntegrationViewProps) {
  const [instanceName, setInstanceName] = useState<string | null>(
    initialInstance?.instanceName || null
  )
  const [connectionStatus, setConnectionStatus] = useState<
    "disconnected" | "connecting" | "qrcode" | "connected"
  >((initialInstance?.status as any) || "disconnected")
  const [isConnecting, setIsConnecting] = useState(false)
  const [showQrModal, setShowQrModal] = useState(false)
  const [qrStatus, setQrStatus] = useState<"waiting" | "qrcode" | "connected" | "error">("waiting")
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [phoneNumber, setPhoneNumber] = useState<string | null>(
    initialInstance?.phoneNumber || null
  )

  // Polling do QR Code quando o modal estiver aberto
  useEffect(() => {
    if (!showQrModal || !instanceName) return

    // Resetar estado quando modal abre
    setQrStatus("waiting")
    setQrCode(null)

    let cancelled = false
    let pollIntervalId: NodeJS.Timeout | null = null
    let statusCheckIntervalId: NodeJS.Timeout | null = null
    let timeoutId: NodeJS.Timeout | null = null
    let currentQrStatus: "waiting" | "qrcode" | "connected" | "error" = "waiting"
    const POLL_INTERVAL = 3000 // 3 segundos
    const STATUS_CHECK_INTERVAL = 2000 // Verificar status a cada 2s quando já tem QR
    const TOTAL_TIMEOUT = 60000 // 60 segundos total

    // Função para parar todos os polling
    const stopPolling = () => {
      cancelled = true
      if (pollIntervalId) {
        clearInterval(pollIntervalId)
        pollIntervalId = null
      }
      if (statusCheckIntervalId) {
        clearInterval(statusCheckIntervalId)
        statusCheckIntervalId = null
      }
      if (timeoutId) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
    }

    // Timeout global de 60 segundos
    timeoutId = setTimeout(() => {
      if (!cancelled && currentQrStatus === "waiting") {
        console.warn("[WhatsappIntegration] Timeout após 60 segundos sem gerar QR Code")
        stopPolling()
        currentQrStatus = "error"
        setQrStatus("error")
        setShowQrModal(false)
        alert(
          "Não foi possível gerar o QR Code após 60 segundos. Tente novamente em alguns instantes."
        )
      }
    }, TOTAL_TIMEOUT)

    // Função para atualizar status da conexão
    const refetchStatus = async () => {
      if (!instanceName || cancelled) return

      try {
        const statusRes = await fetch(
          `/api/evolution/status?instanceName=${encodeURIComponent(instanceName)}`
        )
        if (statusRes.ok) {
          const statusData = await statusRes.json()
          if (!cancelled) {
            const newStatus = statusData.status || "disconnected"
            setConnectionStatus(newStatus as any)
            setPhoneNumber(statusData.phoneNumber || null)
            
            // Se conectou, fechar modal e parar polling
            if (newStatus === "connected" || newStatus === "waiting_qr" && statusData.connected) {
              setQrStatus("connected")
              setConnectionStatus("connected")
              setShowQrModal(false)
              stopPolling()
              // Recarregar para atualizar UI completa
              window.location.reload()
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error("[WhatsappIntegration] Erro ao buscar status:", err)
        }
      }
    }

    const fetchQr = async () => {
      if (cancelled) return

      try {
        const res = await fetch(
          `/api/evolution/qr?instanceName=${encodeURIComponent(instanceName)}`
        )
        
        if (!res.ok) {
          if (!cancelled) {
            console.error("[WhatsappIntegration] Erro HTTP ao buscar QR", res.status)
            
            // Tentar ler mensagem de erro da resposta
            let errorMessage = "Erro ao obter QR Code. Tente novamente em alguns instantes."
            try {
              const errorData = await res.json()
              errorMessage = errorData.message || errorData.errorMessage || errorMessage
            } catch {
              // Ignorar se não conseguir ler JSON
            }
            
            // Se for erro 404, 500 ou outros erros graves, parar polling
            if (res.status === 404 || res.status >= 500 || res.status === 403) {
              currentQrStatus = "error"
              stopPolling()
              setQrStatus("error")
              setShowQrModal(false)
              alert(errorMessage)
            }
            // Para outros erros (400, 401, etc), continuar tentando (pode ser temporário)
          }
          return
        }

        const data = await res.json() as {
          status: "qrcode" | "connected" | "waiting" | "error"
          qrCode?: string | null
          message?: string
          errorMessage?: string
        }

        if (cancelled) return

        // Se tem QR Code disponível
        if (data.status === "qrcode" && data.qrCode) {
          currentQrStatus = "qrcode"
          setQrStatus("qrcode")
          setQrCode(data.qrCode)
          setConnectionStatus("qrcode")
          
          // Cancelar timeout já que temos o QR
          if (timeoutId) {
            clearTimeout(timeoutId)
            timeoutId = null
          }
          
          // Parar polling de QR e começar a verificar status de conexão
          if (pollIntervalId) {
            clearInterval(pollIntervalId)
            pollIntervalId = null
          }
          
          // Verificar status periodicamente para detectar quando conectar
          if (!statusCheckIntervalId) {
            statusCheckIntervalId = setInterval(refetchStatus, STATUS_CHECK_INTERVAL)
          }
          
          return
        }

        // Se já está conectado
        if (data.status === "connected") {
          currentQrStatus = "connected"
          setQrStatus("connected")
          setConnectionStatus("connected")
          stopPolling()
          setShowQrModal(false)
          // Atualizar status completo
          await refetchStatus()
          // Recarregar para atualizar UI completa
          window.location.reload()
          return
        }

        // Se está aguardando QR
        if (data.status === "waiting") {
          currentQrStatus = "waiting"
          setQrStatus("waiting")
          setConnectionStatus("connecting")
          // Continuar polling (timeout global já está configurado)
          return
        }

        // Se deu erro
        if (data.status === "error") {
          const errorMessage = data.message || data.errorMessage || "Erro ao obter QR da Evolution. Tente novamente em alguns instantes."
          console.error("[WhatsappIntegration] Erro Evolution QR:", errorMessage)
          currentQrStatus = "error"
          stopPolling()
          setQrStatus("error")
          setShowQrModal(false)
          alert(errorMessage)
          return
        }
      } catch (err) {
        if (!cancelled) {
          console.error("[WhatsappIntegration] Exceção ao buscar QR:", err)
          // Em caso de exceção, parar polling e mostrar erro
          stopPolling()
          setQrStatus("error")
          setShowQrModal(false)
          
          const errorMessage = err instanceof Error 
            ? err.message 
            : "Erro ao buscar QR Code. Verifique sua conexão e tente novamente."
          
          alert(errorMessage)
        }
      }
    }

    // Chama imediatamente e depois a cada 3 segundos
    fetchQr()
    pollIntervalId = setInterval(fetchQr, POLL_INTERVAL)

    return () => {
      stopPolling()
    }
  }, [showQrModal, instanceName])

  const handleConnect = async () => {
    try {
      setIsConnecting(true)

      const res = await fetch("/api/evolution/session", {
        method: "POST",
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(
          errorData.error || "Falha ao iniciar sessão Evolution"
        )
      }

      const data = await res.json() as {
        instanceName: string
        status: string
        phoneNumber?: string | null
      }

      setInstanceName(data.instanceName)
      setConnectionStatus(data.status as any)
      if (data.phoneNumber) {
        setPhoneNumber(data.phoneNumber)
      }

      // Se ainda não está conectado, abre modal e começa polling do QR
      if (data.status === "connected") {
        // Já está conectado: atualiza status na tela
        setShowQrModal(false)
        setPhoneNumber(data.phoneNumber || null)
        setConnectionStatus("connected")
      } else {
        // Precisa de QR - abrir modal com estado inicial
        setQrStatus("waiting")
        setQrCode(null)
        setShowQrModal(true)
      }
    } catch (err) {
      console.error("[WhatsappIntegration] Erro ao conectar Evolution", err)
      alert(
        err instanceof Error
          ? err.message
          : "Erro ao conectar com Evolution. Veja o console para detalhes."
      )
    } finally {
      setIsConnecting(false)
    }
  }

  const getStatusBadge = () => {
    switch (connectionStatus) {
      case "connected":
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle2 className="mr-1 h-3 w-3" />
            Conectado
          </Badge>
        )
      case "qrcode":
      case "connecting":
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            <QrCode className="mr-1 h-3 w-3" />
            Aguardando conexão
          </Badge>
        )
      default:
        return (
          <Badge variant="outline">
            <XCircle className="mr-1 h-3 w-3" />
            Desconectado
          </Badge>
        )
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Status da Conexão</CardTitle>
          <CardDescription>
            Gerencie a conexão do WhatsApp via Evolution API
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Status</p>
              {getStatusBadge()}
            </div>
            {phoneNumber && (
              <div className="space-y-1 text-right">
                <p className="text-sm font-medium">Número conectado</p>
                <p className="text-sm text-gray-500">{phoneNumber}</p>
              </div>
            )}
          </div>

          {(connectionStatus === "qrcode" || connectionStatus === "connecting") && (
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
              <p className="text-sm text-yellow-800">
                Escaneie o QR Code abaixo com o WhatsApp para conectar.
              </p>
            </div>
          )}

          <div className="flex gap-2">
            {connectionStatus === "disconnected" && (
              <Button
                onClick={handleConnect}
                disabled={isConnecting}
                className="w-full sm:w-auto"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Conectando...
                  </>
                ) : (
                  <>
                    <QrCode className="mr-2 h-4 w-4" />
                    Conectar WhatsApp (Evolution)
                  </>
                )}
              </Button>
            )}

            {(connectionStatus === "qrcode" || connectionStatus === "connecting") && (
              <Button
                onClick={() => {
                  setShowQrModal(true)
                }}
                variant="outline"
                className="w-full sm:w-auto"
              >
                <QrCode className="mr-2 h-4 w-4" />
                Ver QR Code
              </Button>
            )}
          </div>

          {crmSettings && (
            <div className="mt-6 border-t pt-4">
              <p className="text-sm font-medium mb-2">Integração com CRM</p>
              <p className="text-sm text-gray-500 mb-3">
                {crmSettings.autoCreateDeal
                  ? "Negócios são criados automaticamente para novos contatos do WhatsApp."
                  : "A criação automática de negócios está desativada."}
              </p>
              <Link href="/app/settings/integrations/whatsapp-crm">
                <Button variant="outline" size="sm">
                  Configurar Integração CRM
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de QR Code */}
      <Dialog
        open={showQrModal}
        onOpenChange={(open) => {
          setShowQrModal(open)
          if (!open) {
            // Resetar estado quando modal fecha
            setQrStatus("waiting")
            setQrCode(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Escaneie o QR Code</DialogTitle>
            <DialogDescription>
              Abra o WhatsApp no seu celular, vá em Configurações → Aparelhos
              conectados → Conectar um aparelho e escaneie este código.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center justify-center space-y-4 py-4">
            {qrStatus === "qrcode" && qrCode ? (
              <div className="space-y-4">
                <img
                  src={
                    qrCode.startsWith("data:")
                      ? qrCode
                      : `data:image/png;base64,${qrCode}`
                  }
                  alt="QR Code"
                  className="mx-auto border rounded-lg"
                  style={{ maxWidth: "300px", maxHeight: "300px" }}
                />
                <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Aguardando conexão...</span>
                </div>
              </div>
            ) : qrStatus === "waiting" ? (
              <div className="flex flex-col items-center space-y-2">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Gerando QR Code...
                </p>
              </div>
            ) : qrStatus === "error" ? (
              <div className="flex flex-col items-center space-y-2">
                <XCircle className="h-8 w-8 text-destructive" />
                <p className="text-sm text-destructive">
                  Erro ao gerar QR Code. Tente novamente.
                </p>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

