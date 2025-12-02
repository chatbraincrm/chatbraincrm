# Configuração da Integração WhatsApp Gateway

## Variáveis de Ambiente Necessárias

Adicione as seguintes variáveis ao seu arquivo `.env`:

```env
# URL do microserviço whatsapp-gateway
# Em desenvolvimento: http://localhost:3000
# Em produção: URL pública do gateway (ex: https://whatsapp-gateway.seudominio.com)
WHATSAPP_GATEWAY_URL="http://localhost:3000"

# Secret para validar webhooks vindos do gateway
# Use uma string aleatória forte (ex: gerada com openssl rand -hex 32)
WHATSAPP_WEBHOOK_SECRET="seu-secret-aleatorio-aqui"

# URL pública da API do CHATBRAIN
# Usada para montar o webhookUrl passado para o gateway
# Em desenvolvimento: http://localhost:3000
# Em produção: URL pública da sua API (ex: https://api.seudominio.com)
APP_URL="http://localhost:3000"
```

## Exemplo Completo de .env

```env
# Banco de Dados
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="..."

# WhatsApp Gateway
WHATSAPP_GATEWAY_URL="http://localhost:3000"
WHATSAPP_WEBHOOK_SECRET="seu-secret-aleatorio-aqui"
APP_URL="http://localhost:3000"
```

## Endpoints Implementados

### 1. Conectar WhatsApp
**POST** `/api/whatsapp/connect`

Cria uma nova instância no whatsapp-gateway para o workspace atual.

**Resposta:**
```json
{
  "success": true,
  "instance": {
    "id": "clx...",
    "instanceId": "instance_abc123",
    "status": "pending"
  }
}
```

### 2. Obter QR Code
**GET** `/api/whatsapp/qr`

Retorna o QR Code para conexão do WhatsApp.

**Resposta:**
```json
{
  "qrCode": "data:image/png;base64,...",
  "expiresAt": "2025-11-27T14:20:00.000Z"
}
```

### 3. Verificar Status
**GET** `/api/whatsapp/status`

Verifica o status da conexão do WhatsApp.

**Resposta:**
```json
{
  "connected": true,
  "status": "connected",
  "phoneNumber": "5511999999999"
}
```

### 4. Desconectar WhatsApp
**DELETE** `/api/whatsapp/disconnect`

Remove a instância do whatsapp-gateway e desconecta o WhatsApp.

**Resposta:** `204 No Content`

### 5. Enviar Mensagem
**POST** `/api/whatsapp/messages/send`

Envia uma mensagem de texto via WhatsApp.

**Body:**
```json
{
  "to": "5511999999999",
  "text": "Olá, esta é uma mensagem de teste"
}
```

**Resposta:**
```json
{
  "success": true,
  "messageId": "msg_abc123",
  "status": "sent"
}
```

## Webhook

O whatsapp-gateway chamará o endpoint:

**POST** `/api/webhooks/whatsapp`

Quando uma mensagem for recebida, o gateway enviará um payload no formato:

```json
{
  "instanceId": "instance_abc123",
  "from": "5511999999999",
  "to": "5511888888888",
  "type": "text",
  "text": "Olá",
  "timestamp": "2025-11-27T14:20:00.000Z",
  "messageId": "msg_xyz789"
}
```

O webhook valida o secret configurado em `WHATSAPP_WEBHOOK_SECRET` através do header `x-webhook-secret` ou `x-whatsapp-secret`.

## Migração do Banco de Dados

Após adicionar o model `WhatsappInstance` ao schema, execute:

```bash
npx prisma migrate dev --name add_whatsapp_instance
npx prisma generate
```

## Fluxo de Uso

1. **Conectar:** Chame `POST /api/whatsapp/connect` para criar a instância
2. **Obter QR:** Chame `GET /api/whatsapp/qr` para obter o QR Code
3. **Escanear:** O usuário escaneia o QR Code com o WhatsApp
4. **Verificar Status:** Chame `GET /api/whatsapp/status` periodicamente até `connected: true`
5. **Enviar Mensagens:** Use `POST /api/whatsapp/messages/send` para enviar mensagens
6. **Receber Mensagens:** O webhook `/api/webhooks/whatsapp` receberá mensagens automaticamente

## Notas Importantes

- Cada workspace pode ter apenas **uma instância** de WhatsApp ativa
- O QR Code expira após um tempo (verifique `expiresAt` na resposta)
- O status deve ser verificado periodicamente até a conexão ser estabelecida
- Mensagens só podem ser enviadas quando `status === "connected"`

