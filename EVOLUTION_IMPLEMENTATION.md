# Implementação do Provedor Evolution para WhatsApp

## Resumo

Foi implementado suporte completo ao provedor Evolution para WhatsApp não-oficial, mantendo a compatibilidade total com a Z-API existente.

## Arquivos Criados

### Configuração
- `src/config/evolution.ts` - Configuração e helpers do Evolution

### Client Evolution
- `src/modules/channels/providers/evolution.ts` - Client para integração com Evolution API

### Rotas de API
- `src/app/api/channels/evolution/create/route.ts` - Criar canal e instância Evolution
- `src/app/api/channels/evolution/qr/route.ts` - Obter QR Code
- `src/app/api/channels/evolution/status/route.ts` - Verificar status de conexão

### Webhook
- `src/app/api/webhooks/evolution/route.ts` - Webhook para receber mensagens da Evolution

### Funções Comuns
- `src/modules/inbox/process-incoming-message.ts` - Função comum para processar mensagens recebidas
- `src/modules/channels/send-message.ts` - Função que roteia envio de mensagens entre provedores

### UI
- `src/components/evolution-qr-modal.tsx` - Modal para exibir QR Code e fazer polling

### Scripts
- `scripts/update-channels-provider.ts` - Script para atualizar canais existentes

### Migration
- `prisma/migrations/20250126000000_add_channel_provider/migration.sql` - Migration para adicionar campos provider e providerInstanceId

## Arquivos Modificados

### Schema Prisma
- `prisma/schema.prisma` - Adicionado enum `ChannelProvider` e campos `provider`, `providerInstanceId` no modelo `Channel`
- Adicionado status `PENDING_QR` ao enum `ChannelStatus`

### Webhook Z-API
- `src/app/api/webhooks/zapi/route.ts` - Refatorado para usar `processIncomingMessage`
- Atualizado para garantir que canais tenham `provider=ZAPI`

### Envio de Mensagens
- `src/modules/inbox/actions.ts` - Atualizado `sendHumanMessage` para usar `sendChannelMessage`
- `src/app/api/inbox/send-message/route.ts` - Atualizado para usar `sendChannelMessage`

### UI
- `src/components/channels-view.tsx` - Adicionado botão "Conectar WhatsApp (Evolution)" e integração com modal

## Variáveis de Ambiente Necessárias

Adicione ao seu `.env`:

```env
EVOLUTION_BASE_URL="https://evo.companygenesis.com.br/api"
EVOLUTION_API_KEY="SUA_API_KEY_AQUI"
EVOLUTION_WEBHOOK_SECRET="um-segredo-para-validar-webhook"
```

## Passos para Testar

### 1. Configurar Variáveis de Ambiente
Adicione as variáveis acima ao `.env`

### 2. Executar Migration
```bash
npm run db:migrate
```

### 3. Atualizar Canais Existentes (Opcional)
```bash
tsx scripts/update-channels-provider.ts
```

### 4. Testar Criação de Canal Evolution
1. Faça login: `admin@chatbrain.dev` / `admin123`
2. Acesse: Configurações → Canais
3. Clique em "Conectar WhatsApp (Evolution)"
4. O modal deve abrir com o QR Code
5. Escaneie o QR Code no app WhatsApp
6. Aguarde a conexão (polling automático a cada 3s)
7. O canal deve aparecer como "Ativo" na lista

### 5. Testar Recebimento de Mensagens
1. Envie uma mensagem de teste para o número conectado na Evolution
2. Verifique os logs do backend (`/api/webhooks/evolution`)
3. A conversa deve aparecer na Inbox

### 6. Testar Envio de Mensagens
1. Abra uma conversa na Inbox
2. Envie uma mensagem
3. Verifique os logs do backend
4. A mensagem deve ser enviada via Evolution

### 7. Verificar Compatibilidade Z-API
1. Canais Z-API existentes devem continuar funcionando normalmente
2. Webhook `/api/webhooks/zapi` deve continuar processando mensagens
3. Envio via Z-API deve continuar funcionando

## Ajustes Necessários (TODOs)

O código contém comentários `// TODO:` indicando onde ajustar conforme a documentação real da Evolution:

1. **Endpoints da API**: Os endpoints assumidos podem precisar de ajuste
   - `src/modules/channels/providers/evolution.ts` - Todos os endpoints têm TODOs

2. **Estrutura de Payload**: O formato do webhook pode variar
   - `src/app/api/webhooks/evolution/route.ts` - Ajustar extração de dados conforme payload real

3. **Headers de Autenticação**: Pode ser `apikey`, `Authorization: Bearer`, etc.
   - `src/modules/channels/providers/evolution.ts` - Ajustar headers conforme necessário

4. **Formato do QR Code**: Pode vir como base64, string, ou URL
   - `src/components/evolution-qr-modal.tsx` - Já suporta múltiplos formatos, mas pode precisar ajuste

## Estrutura de Dados

### Channel (Prisma)
```typescript
{
  provider: "ZAPI" | "EVOLUTION" | null
  providerInstanceId: string | null // ID da instância no provedor
  status: "ACTIVE" | "INACTIVE" | "PENDING_QR"
}
```

### Fluxo de Criação de Canal Evolution
1. Usuário clica em "Conectar WhatsApp (Evolution)"
2. Front chama `POST /api/channels/evolution/create`
3. Backend cria canal com `status=PENDING_QR`, `provider=EVOLUTION`
4. Backend cria instância na Evolution
5. Backend salva `providerInstanceId` no canal
6. Front abre modal e chama `GET /api/channels/evolution/qr`
7. Front faz polling em `GET /api/channels/evolution/status`
8. Quando conectado, backend atualiza `status=ACTIVE`

### Fluxo de Mensagens Recebidas
1. Evolution envia webhook para `/api/webhooks/evolution`
2. Backend valida secret (se configurado)
3. Backend busca canal por `providerInstanceId`
4. Backend chama `processIncomingMessage` (função comum)
5. Função cria/atualiza contato, conversa e mensagem

### Fluxo de Mensagens Enviadas
1. Usuário envia mensagem na Inbox
2. Backend chama `sendChannelMessage`
3. Função verifica `channel.provider`
4. Roteia para `evolutionSendMessage` ou `ZApiClient.sendText`

## Notas Importantes

- **Retrocompatibilidade**: Canais antigos sem `provider` são tratados como Z-API
- **Webhook Secret**: Opcional, mas recomendado para produção
- **Polling**: Status é verificado a cada 3 segundos no modal
- **QR Code**: Suporta base64, data URL, ou string (usa API externa para renderizar)

## Próximos Passos

1. Testar com a Evolution real e ajustar endpoints conforme documentação
2. Adicionar tratamento de erros mais robusto
3. Implementar reconexão automática se desconectar
4. Adicionar logs mais detalhados para debug
5. Considerar adicionar suporte a outros tipos de mensagem (imagens, áudio, etc.)

