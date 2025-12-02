# Implementação da Integração WhatsApp Gateway

## Resumo

Foi implementada a integração completa do backend CHATBRAIN com o microserviço whatsapp-gateway, permitindo que cada workspace tenha uma instância de WhatsApp conectada.

## Arquivos Criados

### 1. Schema Prisma
- **`prisma/schema.prisma`** - Adicionado model `WhatsappInstance` com relacionamento com `Workspace`

### 2. Cliente HTTP
- **`src/lib/whatsapp-gateway-client.ts`** - Cliente completo para comunicação com o whatsapp-gateway
  - `createInstance()` - Cria instância no gateway
  - `getInstanceQr()` - Obtém QR Code
  - `getInstanceStatus()` - Verifica status
  - `deleteInstance()` - Deleta instância
  - `sendMessage()` - Envia mensagens

### 3. Rotas de API
- **`src/app/api/whatsapp/connect/route.ts`** - POST - Conecta WhatsApp do workspace
- **`src/app/api/whatsapp/qr/route.ts`** - GET - Obtém QR Code para conexão
- **`src/app/api/whatsapp/status/route.ts`** - GET - Verifica status da conexão
- **`src/app/api/whatsapp/disconnect/route.ts`** - DELETE - Desconecta WhatsApp
- **`src/app/api/whatsapp/messages/send/route.ts`** - POST - Envia mensagem de texto

### 4. Webhook
- **`src/app/api/webhooks/whatsapp/route.ts`** - POST - Recebe mensagens do gateway

### 5. Documentação
- **`WHATSAPP_GATEWAY_SETUP.md`** - Guia de configuração e uso

## Arquivos Modificados

### Schema Prisma
- Adicionado model `WhatsappInstance` com campos:
  - `id`, `workspaceId` (unique), `instanceId`, `status`, `phoneNumber`
  - `lastQrCode`, `lastQrExpiresAt` (opcionais para cache)
  - Relacionamento `workspace` com `onDelete: Cascade`
- Adicionado relacionamento `whatsappInstance` no model `Workspace`

## Tipos Principais (Interfaces)

### WhatsappGatewayClient

```typescript
// Criar instância
interface CreateInstanceParams {
  name: string
  webhookUrl: string
}

interface CreateInstanceResponse {
  id: string
  status: string
}

// QR Code
interface GetInstanceQrResponse {
  instanceId: string
  qrCode: string
  expiresAt: string
}

// Status
interface GetInstanceStatusResponse {
  status: string
  connected: boolean
  phoneNumber?: string
}

// Enviar mensagem
interface SendMessageParams {
  instanceId: string
  to: string // E.164 format
  type: "text"
  text: string
}

interface SendMessageResponse {
  messageId: string
}
```

### Webhook Payload

```typescript
interface WhatsappGatewayWebhookPayload {
  instanceId: string
  from: string
  to: string
  type: "text" | "image" | "audio" | "video" | "document"
  text?: string
  timestamp?: string
  messageId?: string
  raw?: any
}
```

## Variáveis de Ambiente

```env
WHATSAPP_GATEWAY_URL="http://localhost:3000"
WHATSAPP_WEBHOOK_SECRET="seu-secret-aleatorio"
APP_URL="http://localhost:3000"
```

## Exemplos de Chamadas HTTP

### 1. Conectar WhatsApp

```bash
POST /api/whatsapp/connect
Authorization: Bearer <token>

Response:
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

```bash
GET /api/whatsapp/qr
Authorization: Bearer <token>

Response:
{
  "qrCode": "data:image/png;base64,iVBORw0KG...",
  "expiresAt": "2025-11-27T14:20:00.000Z"
}
```

### 3. Verificar Status

```bash
GET /api/whatsapp/status
Authorization: Bearer <token>

Response:
{
  "connected": true,
  "status": "connected",
  "phoneNumber": "5511999999999"
}
```

### 4. Enviar Mensagem

```bash
POST /api/whatsapp/messages/send
Authorization: Bearer <token>
Content-Type: application/json

{
  "to": "5511999999999",
  "text": "Olá, esta é uma mensagem de teste"
}

Response:
{
  "success": true,
  "messageId": "msg_abc123",
  "status": "sent"
}
```

### 5. Desconectar WhatsApp

```bash
DELETE /api/whatsapp/disconnect
Authorization: Bearer <token>

Response: 204 No Content
```

## Próximos Passos

1. **Executar Migration:**
   ```bash
   npx prisma migrate dev --name add_whatsapp_instance
   npx prisma generate
   ```

2. **Configurar Variáveis de Ambiente:**
   - Adicionar `WHATSAPP_GATEWAY_URL`, `WHATSAPP_WEBHOOK_SECRET` e `APP_URL` ao `.env`

3. **Testar Integração:**
   - Conectar WhatsApp via `POST /api/whatsapp/connect`
   - Obter QR Code via `GET /api/whatsapp/qr`
   - Escanear QR Code com WhatsApp
   - Verificar status via `GET /api/whatsapp/status`
   - Enviar mensagem de teste via `POST /api/whatsapp/messages/send`

4. **Ajustar Endpoints do Gateway (se necessário):**
   - Se o contrato do whatsapp-gateway for diferente, ajustar os endpoints em `src/lib/whatsapp-gateway-client.ts`

## Notas Técnicas

- Cada workspace pode ter apenas **uma instância** de WhatsApp (constraint `@@unique([workspaceId])`)
- O webhook usa `processIncomingMessage` com provider `"EVOLUTION"` (pode ser ajustado no futuro para um provider específico)
- O cliente HTTP trata erros e timeouts adequadamente
- O webhook retorna 200 mesmo em caso de erro para não bloquear o gateway
- A validação do webhook secret é opcional (só valida se `WHATSAPP_WEBHOOK_SECRET` estiver configurado)

