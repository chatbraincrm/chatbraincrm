"use client"

import { useState, useTransition } from "react"
import { CopyButton } from "./copy-button"
import {
  updateDealsIntakeConfig,
  regenerateSecurityToken,
  regenerateSecuritySecret,
  type DealsIntakeConfigData,
} from "@/modules/crm/deals-intake-config-actions"
import { Button } from "./ui/button"
import { Label } from "./ui/label"
import { Switch } from "./ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select"
import { Input } from "./ui/input"

type DealsIntakeSecurityConfigProps = {
  initialConfig: DealsIntakeConfigData | null
  webhookUrl: string
}

export function DealsIntakeSecurityConfig({
  initialConfig,
  webhookUrl,
}: DealsIntakeSecurityConfigProps) {
  const [config, setConfig] = useState<DealsIntakeConfigData | null>(
    initialConfig
  )
  const [isPending, startTransition] = useTransition()

  // Usar valores do config atualizado
  const token = config?.securityToken ?? null
  const secret = config?.securitySecret ?? null

  const handleToggleSecurity = (enabled: boolean) => {
    startTransition(async () => {
      await updateDealsIntakeConfig({ securityEnabled: enabled })
      setConfig((prev) => (prev ? { ...prev, securityEnabled: enabled } : null))
    })
  }

  const handleModeChange = (mode: "TOKEN" | "HMAC_SHA256") => {
    startTransition(async () => {
      await updateDealsIntakeConfig({ securityMode: mode })
      setConfig((prev) => (prev ? { ...prev, securityMode: mode } : null))
    })
  }

  const handleRegenerateToken = () => {
    startTransition(async () => {
      const newToken = await regenerateSecurityToken()
      setConfig((prev) =>
        prev ? { ...prev, securityToken: newToken } : null
      )
    })
  }

  const handleRegenerateSecret = () => {
    startTransition(async () => {
      const newSecret = await regenerateSecuritySecret()
      setConfig((prev) =>
        prev ? { ...prev, securitySecret: newSecret } : null
      )
    })
  }

  const securityEnabled = config?.securityEnabled ?? false
  const securityMode = config?.securityMode ?? "TOKEN"
  const toleranceSeconds = config?.securityToleranceSeconds ?? 300

  return (
    <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-6">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-gray-900">
          Segurança do Webhook
        </h2>
        <p className="text-sm text-gray-500">
          Configure a autenticação para proteger seu webhook de entrada de
          negócios.
        </p>
      </div>

      {/* Toggle de ativação */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label htmlFor="security-enabled" className="text-sm font-medium">
            Ativar segurança
          </Label>
          <p className="text-xs text-gray-500">
            Requer autenticação para todas as requisições ao webhook
          </p>
        </div>
        <Switch
          id="security-enabled"
          checked={securityEnabled}
          onCheckedChange={handleToggleSecurity}
          disabled={isPending}
        />
      </div>

      {securityEnabled && (
        <div className="space-y-4 border-t pt-4">
          {/* Modo de segurança */}
          <div className="space-y-2">
            <Label htmlFor="security-mode" className="text-sm font-medium">
              Modo de segurança
            </Label>
            <Select
              value={securityMode}
              onValueChange={(value) =>
                handleModeChange(value as "TOKEN" | "HMAC_SHA256")
              }
              disabled={isPending}
            >
              <SelectTrigger id="security-mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TOKEN">Token simples</SelectItem>
                <SelectItem value="HMAC_SHA256">
                  Assinatura HMAC (recomendada)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Configuração modo TOKEN */}
          {securityMode === "TOKEN" && (
            <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Token</Label>
                <p className="text-xs text-gray-500">
                  Envie este token no header{" "}
                  <code className="font-mono">X-ChatBrain-Token</code> ou como
                  query param <code className="font-mono">?token=</code>
                </p>
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={token ?? ""}
                    readOnly
                    className="font-mono text-xs"
                  />
                  <CopyButton value={token ?? ""} />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRegenerateToken}
                disabled={isPending}
              >
                Regerar token
              </Button>

              {/* Exemplo cURL TOKEN */}
              <div className="mt-4 space-y-2">
                <Label className="text-xs font-medium">Exemplo de uso:</Label>
                <pre className="max-h-60 overflow-auto rounded-md bg-gray-900 p-3 text-[11px] text-gray-100">
                  <code>{`curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -H "x-chatbrain-token: ${token ?? "SEU_TOKEN_AQUI"}" \\
  -d '{
    "workspaceId": "...",
    "lead": { "name": "Lead de teste" },
    "deal": { "title": "Negócio Exemplo" }
  }'`}</code>
                </pre>
              </div>
            </div>
          )}

          {/* Configuração modo HMAC */}
          {securityMode === "HMAC_SHA256" && (
            <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Segredo HMAC</Label>
                <p className="text-xs text-gray-500">
                  Use este segredo para gerar a assinatura HMAC-SHA256
                </p>
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={secret ?? ""}
                    readOnly
                    className="font-mono text-xs"
                  />
                  <CopyButton value={secret ?? ""} />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRegenerateSecret}
                disabled={isPending}
              >
                Regerar segredo
              </Button>

              {/* Tolerância de tempo */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">
                  Tolerância de tempo (segundos)
                </Label>
                <Input
                  type="number"
                  value={toleranceSeconds}
                  onChange={(e) => {
                    const value = parseInt(e.target.value, 10)
                    if (!isNaN(value) && value > 0) {
                      startTransition(async () => {
                        await updateDealsIntakeConfig({
                          securityToleranceSeconds: value,
                        })
                        setConfig((prev) =>
                          prev
                            ? { ...prev, securityToleranceSeconds: value }
                            : null
                        )
                      })
                    }
                  }}
                  disabled={isPending}
                  min={60}
                  max={3600}
                />
                <p className="text-xs text-gray-500">
                  Janela máxima de tempo para aceitar requisições (padrão: 300s
                  = 5min)
                </p>
              </div>

              {/* Exemplo HMAC */}
              <div className="mt-4 space-y-2">
                <Label className="text-xs font-medium">
                  Exemplo de headers:
                </Label>
                <pre className="max-h-60 overflow-auto rounded-md bg-gray-900 p-3 text-[11px] text-gray-100">
                  <code>{`x-chatbrain-timestamp: 1712073600
x-chatbrain-signature: <hmac_sha256(timestamp + "." + body)>`}</code>
                </pre>
              </div>

              {/* Exemplo código Node.js */}
              <div className="mt-4 space-y-2">
                <Label className="text-xs font-medium">
                  Gerando assinatura HMAC em Node.js:
                </Label>
                <pre className="max-h-60 overflow-auto rounded-md bg-gray-900 p-3 text-[11px] text-gray-100">
                  <code>{`import crypto from "crypto";

const secret = "${secret ?? "SEU_SECRET_AQUI"}";
const body = JSON.stringify(payload);
const timestamp = Math.floor(Date.now() / 1000); // Unix seconds
const data = \`\${timestamp}.\${body}\`;
const signature = crypto
  .createHmac("sha256", secret)
  .update(data, "utf8")
  .digest("hex");

// Headers:
// x-chatbrain-timestamp: \${timestamp}
// x-chatbrain-signature: \${signature}`}</code>
                </pre>
              </div>

              {/* Exemplo cURL HMAC */}
              <div className="mt-4 space-y-2">
                <Label className="text-xs font-medium">Exemplo de uso:</Label>
                <pre className="max-h-60 overflow-auto rounded-md bg-gray-900 p-3 text-[11px] text-gray-100">
                  <code>{`# Primeiro, gere a assinatura (veja exemplo Node.js acima)

curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -H "x-chatbrain-timestamp: \${timestamp}" \\
  -H "x-chatbrain-signature: \${signature}" \\
  -d '{
    "workspaceId": "...",
    "lead": { "name": "Lead de teste" },
    "deal": { "title": "Negócio Exemplo" }
  }'`}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {!securityEnabled && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs text-amber-800">
            ⚠️ A segurança está desativada. Qualquer requisição ao webhook será
            aceita sem autenticação.
          </p>
        </div>
      )}
    </section>
  )
}

