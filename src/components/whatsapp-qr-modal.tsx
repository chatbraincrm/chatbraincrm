"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface WhatsappQRModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function WhatsappQRModal({
  isOpen,
  onClose,
  onSuccess,
}: WhatsappQRModalProps) {
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const fetchQR = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/whatsapp/qr")
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao buscar QR Code")
      }

      setQrCode(data.qrCode)
      setStatus(data.status || "waiting_qr")

      // Se já estiver conectado, fechar o modal e chamar onSuccess
      if (data.status === "connected") {
        onSuccess?.()
        onClose()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido")
    } finally {
      setIsLoading(false)
    }
  }

  // Buscar QR quando o modal abrir
  useEffect(() => {
    if (isOpen) {
      fetchQR()
      // Polling a cada 3 segundos para atualizar o QR (se necessário)
      const interval = setInterval(() => {
        fetchQR()
      }, 3000)

      return () => clearInterval(interval)
    } else {
      // Limpar estado quando fechar
      setQrCode(null)
      setError(null)
      setStatus(null)
    }
  }, [isOpen])

  // Verificar status periodicamente
  useEffect(() => {
    if (!isOpen || status === "connected") return

    const statusInterval = setInterval(async () => {
      try {
        const response = await fetch("/api/whatsapp/status")
        const data = await response.json()

        if (data.connected || data.status === "connected") {
          setStatus("connected")
          onSuccess?.()
          onClose()
        }
      } catch (err) {
        // Ignorar erros ao verificar status
      }
    }, 2000)

    return () => clearInterval(statusInterval)
  }, [isOpen, status, onSuccess, onClose])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Conectar WhatsApp</DialogTitle>
          <DialogDescription>
            Escaneie o QR Code com seu WhatsApp para conectar
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center space-y-4 py-4">
          {isLoading && !qrCode ? (
            <div className="flex flex-col items-center space-y-2">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Carregando QR Code...
              </p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center space-y-2">
              <p className="text-sm text-destructive">{error}</p>
              <Button onClick={fetchQR} variant="outline" size="sm">
                Tentar novamente
              </Button>
            </div>
          ) : qrCode ? (
            <>
              <div className="bg-white p-4 rounded-lg">
                <img
                  src={qrCode}
                  alt="QR Code WhatsApp"
                  className="w-64 h-64"
                />
              </div>
              <p className="text-sm text-muted-foreground text-center">
                {status === "connected"
                  ? "Conectado com sucesso!"
                  : "Abra o WhatsApp no seu celular e escaneie este código"}
              </p>
              <Button onClick={fetchQR} variant="outline" size="sm">
                Atualizar QR Code
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum QR Code disponível
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

