"use client"

import { useState, useEffect, useRef } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { CheckCircle2, Loader2 } from "lucide-react"

interface EvolutionQRModalProps {
  isOpen: boolean
  onClose: () => void
  channelId: string
  onSuccess?: () => void
}

/**
 * Modal para exibir QR Code do Evolution e fazer polling do status
 */
export function EvolutionQRModal({
  isOpen,
  onClose,
  channelId,
  onSuccess,
}: EvolutionQRModalProps) {
  const [qrData, setQrData] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Carregar QR Code quando o modal abrir
  useEffect(() => {
    if (isOpen && channelId) {
      loadQRCode()
      startPolling()
    }

    return () => {
      stopPolling()
    }
  }, [isOpen, channelId])

  const loadQRCode = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/channels/evolution/qr?channelId=${channelId}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao carregar QR Code")
      }

      setQrData(data.qrData)
    } catch (err) {
      console.error("Erro ao carregar QR Code:", err)
      setError(err instanceof Error ? err.message : "Erro desconhecido")
    } finally {
      setIsLoading(false)
    }
  }

  const checkStatus = async () => {
    try {
      const response = await fetch(`/api/channels/evolution/status?channelId=${channelId}`)
      const data = await response.json()

      if (data.connected) {
        setIsConnected(true)
        stopPolling()
        
        // Chamar callback de sucesso
        if (onSuccess) {
          onSuccess()
        }

        // Fechar modal após alguns segundos
        setTimeout(() => {
          onClose()
        }, 3000)
      }
    } catch (err) {
      console.error("Erro ao verificar status:", err)
      // Não mostrar erro no polling, apenas logar
    }
  }

  const startPolling = () => {
    // Verificar status a cada 3 segundos
    pollingIntervalRef.current = setInterval(() => {
      if (!isConnected) {
        checkStatus()
      }
    }, 3000)
  }

  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }
  }

  const handleClose = () => {
    stopPolling()
    setIsConnected(false)
    setQrData(null)
    setError(null)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Conectar WhatsApp (Evolution)</DialogTitle>
          <DialogDescription>
            Escaneie o QR Code no app WhatsApp do seu celular para conectar.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center space-y-4 py-4">
          {isLoading && !qrData && (
            <div className="flex flex-col items-center space-y-2">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Carregando QR Code...</p>
            </div>
          )}

          {error && (
            <div className="text-center space-y-2">
              <p className="text-sm text-destructive">{error}</p>
              <Button onClick={loadQRCode} variant="outline" size="sm">
                Tentar novamente
              </Button>
            </div>
          )}

          {qrData && !isConnected && (
            <div className="space-y-4">
              {/* Renderizar QR Code */}
              {/* Se qrData for base64, usar img. Se for string, usar API externa ou biblioteca */}
              {qrData.startsWith("data:image") || qrData.startsWith("/9j/") ? (
                <img
                  src={qrData.startsWith("data:") ? qrData : `data:image/png;base64,${qrData}`}
                  alt="QR Code"
                  className="mx-auto border rounded-lg"
                  style={{ maxWidth: "300px", maxHeight: "300px" }}
                />
              ) : (
                // Se for string de texto do QR, usar API externa para gerar imagem
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`}
                  alt="QR Code"
                  className="mx-auto border rounded-lg"
                />
              )}
              <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Aguardando conexão...</span>
              </div>
            </div>
          )}

          {isConnected && (
            <div className="flex flex-col items-center space-y-2 text-center">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
              <p className="text-sm font-medium">WhatsApp conectado com sucesso!</p>
              <p className="text-xs text-muted-foreground">
                O modal será fechado automaticamente...
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

