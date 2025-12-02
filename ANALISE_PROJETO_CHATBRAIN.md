# ANÁLISE COMPLETA DO PROJETO CHATBRAIN

## ARQUITETURA_GERAL_DO_PROJETO

O ChatBrain é uma plataforma SaaS B2B construída com **Next.js 14 (App Router)**, usando **TypeScript** como linguagem principal. O projeto segue uma arquitetura moderna de aplicação full-stack com separação clara entre frontend (React Server Components e Client Components) e backend (API Routes).

**Estrutura de Pastas:**
- `src/app/` - App Router do Next.js (páginas e rotas de API)
  - `src/app/app/` - Páginas autenticadas (dashboard, inbox, crm, etc.)
  - `src/app/api/` - Rotas de API (REST endpoints)
  - `src/app/login/` - Página de login
  - `src/app/admin/` - Painel administrativo
- `src/components/` - Componentes React reutilizáveis
- `src/lib/` - Bibliotecas e helpers (Prisma client, auth, etc.)
- `src/modules/` - Módulos de negócio organizados por domínio
- `src/config/` - Arquivos de configuração
- `prisma/` - Schema e migrations do Prisma

## STACK_E_LIBS_PRINCIPAIS

**Framework e Core:**
- Next.js 14.2.5 (App Router)
- React 18.3.1
- TypeScript 5.5.4

**UI e Estilização:**
- Tailwind CSS 3.4.7
- shadcn/ui (componentes baseados em Radix UI)
- Lucide React (ícones)
- Recharts 3.5.0 (gráficos)

**Backend e Banco de Dados:**
- Prisma 5.19.1 (ORM)
- PostgreSQL (via Supabase ou local)
- NextAuth 4.24.7 (autenticação)

**Outras Bibliotecas:**
- bcryptjs (hash de senhas)
- date-fns (manipulação de datas)
- OpenAI 6.9.1 (integração com GPT)
- @dnd-kit (drag and drop para CRM Kanban)

## ROTAS_DE_API_EXISTENTES

### Autenticação
- `POST /api/auth/[...nextauth]` - NextAuth (login, sessão)

### WhatsApp / Evolution
- `POST /api/channels/evolution/create` - Cria canal e instância Evolution
- `GET /api/channels/evolution/qr?channelId=...` - Obtém QR Code para conexão
- `GET /api/channels/evolution/status?channelId=...` - Verifica status de conexão

### Webhooks
- `POST /api/webhooks/evolution` - Recebe mensagens da Evolution
- `POST /api/webhooks/zapi` - Recebe mensagens da Z-API
- `POST /api/webhooks/channels/[channelId]` - Webhook genérico por canal

### Inbox
- `POST /api/inbox/send-message` - Envia mensagem via inbox

### Dashboard / Analytics
- `GET /api/dashboard/summary` - Resumo geral
- `GET /api/dashboard/new-contacts` - Novos contatos
- `GET /api/dashboard/new-conversations` - Novas conversas
- `GET /api/dashboard/avg-duration` - Duração média
- `GET /api/dashboard/avg-first-response` - Tempo médio de primeira resposta
- `GET /api/dashboard/by-channel` - Dados por canal
- `GET /api/dashboard/by-intent` - Dados por intenção
- `GET /api/dashboard/by-type` - Dados por tipo

### IA / Agendamentos
- `GET /api/ai/appointments` - Lista agendamentos
- `POST /api/ai/appointments` - Cria agendamento
- `GET /api/ai/appointments/[id]` - Detalhes do agendamento

### Workspace
- `POST /api/workspace/switch` - Troca workspace ativo

### Dev / Testes
- `POST /api/dev/fake-incoming-message` - Gera mensagem fake para testes

## MODELOS_DE_DADOS_JÁ_DEFINIDOS

### Usuários e Workspaces
- **User** - Usuários da plataforma (id, name, email, passwordHash, isPlatformAdmin)
- **Workspace** - Workspaces/organizações (id, name, slug, status, plan)
- **WorkspaceUser** - Relação usuário-workspace com roles (OWNER, ADMIN, MEMBER, VIEWER)
- **WorkspaceInvite** - Convites para workspaces

### Inbox e Mensagens
- **Channel** - Canais de comunicação (WhatsApp, Instagram, Facebook, etc.)
  - Campos importantes: `provider` (ZAPI, EVOLUTION), `providerInstanceId`, `status` (ACTIVE, INACTIVE, PENDING_QR)
- **Contact** - Contatos/clientes (id, name, phone, email, source, metadata)
- **Conversation** - Conversas na inbox
  - Campos: status (OPEN, PENDING, CLOSED), currentHandler (AI, HUMAN), aiStatus (ENABLED, PAUSED, DISABLED)
- **Message** - Mensagens individuais
  - Campos: direction (INCOMING, OUTGOING, AI), status (PENDING, SENT, ERROR, DELIVERED, READ), provider, externalId

### CRM
- **Pipeline** - Funis de vendas
- **Stage** - Etapas dos funis
- **Deal** - Oportunidades/deals (vinculados a contacts e conversations)

### Calendário
- **Calendar** - Calendários (INTERNAL, GOOGLE)
- **Appointment** - Compromissos/agendamentos

### IA
- **AiConfig** - Configurações de IA por workspace (model, temperature, systemPrompt, permissões)
- **AiKnowledgeDocument** - Base de conhecimento para IA

### Outros
- **Tag** - Tags para conversas
- **Department** - Departamentos/setores
- **BusinessHours** - Horários de funcionamento
- **Holiday** - Feriados
- **Plan** - Planos de assinatura
- **Subscription** - Assinaturas dos workspaces

## TELAS_E_FLUXOS_DO_FRONTEND

### Páginas Públicas
- `/login` (`src/app/login/page.tsx`) - **FUNCIONAL** - Página de login com NextAuth
- `/` (`src/app/page.tsx`) - Redireciona para login ou dashboard

### Páginas Autenticadas (`/app/*`)
- `/app/dashboard` (`src/app/app/dashboard/page.tsx`) - **FUNCIONAL** - Dashboard principal com métricas e gráficos
- `/app/inbox` (`src/app/app/inbox/page.tsx`) - **FUNCIONAL** - Inbox principal
  - Lista conversas, filtros avançados, painel de chat, painel de lead
  - Integrado com API para listar e enviar mensagens
- `/app/settings/channels` (`src/app/app/settings/channels/page.tsx`) - **FUNCIONAL** - Gerenciamento de canais
  - Lista canais, botão "Conectar WhatsApp (Evolution)", modal de QR Code
  - Integrado com rotas Evolution para criar/status
- `/app/crm` (`src/app/app/crm/page.tsx`) - **FUNCIONAL** - CRM Kanban com deals
- `/app/calendar` (`src/app/app/calendar/page.tsx`) - **FUNCIONAL** - Calendário e agendamentos
- `/app/ai` (`src/app/app/ai/page.tsx`) - **FUNCIONAL** - Configurações de IA
- `/app/reports/overview` - **FUNCIONAL** - Relatórios gerais
- `/app/reports/agents` - **FUNCIONAL** - Relatórios por agente
- `/app/reports/channels` - **FUNCIONAL** - Relatórios por canal
- `/app/reports/departments` - **FUNCIONAL** - Relatórios por departamento
- `/app/settings/workspace` - **FUNCIONAL** - Configurações do workspace
- `/app/settings/members` - **FUNCIONAL** - Gerenciamento de membros
- `/app/settings/departments` - **FUNCIONAL** - Gerenciamento de departamentos
- `/app/settings/business-hours` - **FUNCIONAL** - Horários de funcionamento

### Páginas Admin (`/admin/*`)
- `/admin/workspaces` - **FUNCIONAL** - Gerenciamento de workspaces
- `/admin/plans` - **FUNCIONAL** - Gerenciamento de planos
- `/admin/settings` - **FUNCIONAL** - Configurações administrativas

## ESTADO_DA_INTEGRAÇÃO_COM_EVOLUTION

### O que JÁ FOI IMPLEMENTADO

1. **Configuração e Client Evolution**
   - ✅ `src/config/evolution.ts` - Configuração centralizada com variáveis de ambiente
   - ✅ `src/modules/channels/providers/evolution.ts` - Client completo com TODAS as funções:
     - `evolutionCreateInstance()` - Cria instância na Evolution
     - `evolutionGetQRCode()` - Obtém QR Code
     - `evolutionGetStatus()` - Verifica status de conexão
     - `evolutionSendMessage()` - Envia mensagens
     - `evolutionSetWebhook()` - Configura webhook

2. **Rotas de API Evolution**
   - ✅ `POST /api/channels/evolution/create` - Cria canal e instância
   - ✅ `GET /api/channels/evolution/qr` - Retorna QR Code
   - ✅ `GET /api/channels/evolution/status` - Verifica status e atualiza canal para ACTIVE quando conectado

3. **Webhook Evolution**
   - ✅ `POST /api/webhooks/evolution` - Recebe mensagens da Evolution
   - ✅ Validação de webhook secret (opcional)
   - ✅ Processamento de payload e criação de contatos/conversas/mensagens

4. **Funções Comuns**
   - ✅ `src/modules/inbox/process-incoming-message.ts` - Função unificada para processar mensagens recebidas (usada por Z-API e Evolution)
   - ✅ `src/modules/channels/send-message.ts` - Função que roteia envio entre Z-API e Evolution

5. **UI Completa**
   - ✅ `src/components/evolution-qr-modal.tsx` - Modal com QR Code e polling automático
   - ✅ Botão "Conectar WhatsApp (Evolution)" em `src/components/channels-view.tsx`
   - ✅ Integração completa: criar → QR → polling → status ACTIVE

6. **Schema Prisma**
   - ✅ Enum `ChannelProvider` (ZAPI, EVOLUTION)
   - ✅ Campos `provider` e `providerInstanceId` no modelo Channel
   - ✅ Status `PENDING_QR` para canais aguardando conexão

7. **Integração com Inbox**
   - ✅ Envio de mensagens via Evolution já integrado em `sendHumanMessage`
   - ✅ Recebimento de mensagens via webhook já processa e cria conversas

### O que ESTÁ PELA METADE

1. **Endpoints da Evolution API**
   - ⚠️ Todos os endpoints no client têm comentários `// TODO: ajustar conforme documentação real`
   - ⚠️ Endpoints assumidos podem precisar de ajuste:
     - `POST /instance/create` (pode ser `/instances` ou outro)
     - `GET /instance/{id}/qrcode` (pode ser `/qr` ou outro formato)
     - `GET /instance/{id}` (para status)
     - `POST /message/sendText/{id}` (pode ser outro formato)
     - `POST /webhook/set/{id}` (pode ser outro endpoint)

2. **Headers de Autenticação**
   - ⚠️ Usando `apikey` no header, mas pode ser `Authorization: Bearer` ou outro formato
   - ⚠️ Comentários indicam necessidade de ajuste conforme documentação

3. **Estrutura de Payload do Webhook**
   - ⚠️ Interface `EvolutionWebhookPayload` tem estrutura assumida
   - ⚠️ Extração de dados (phone, messageText, timestamp) pode precisar ajuste conforme payload real
   - ⚠️ Suporta múltiplos formatos, mas pode precisar refinamento

4. **Formato do QR Code**
   - ⚠️ Modal suporta base64, data URL e string, mas pode precisar ajuste conforme formato retornado pela Evolution

### O que AINDA NÃO EXISTE E PRECISA SER FEITO

1. **Testes com Evolution Real**
   - ❌ Ajustar endpoints conforme documentação real da Evolution
   - ❌ Validar estrutura de payload do webhook
   - ❌ Testar fluxo completo: criar → QR → conectar → receber → enviar

2. **Tratamento de Erros Mais Robusto**
   - ❌ Reconexão automática se desconectar
   - ❌ Retry logic para envio de mensagens
   - ❌ Tratamento de erros específicos da Evolution

3. **Suporte a Outros Tipos de Mensagem**
   - ❌ Imagens, áudio, vídeo, documentos (atualmente só texto)
   - ❌ Mensagens com anexos

4. **Melhorias de UX**
   - ❌ Feedback visual melhor durante criação de instância
   - ❌ Notificações quando canal desconectar
   - ❌ Histórico de status de conexão

## VARIÁVEIS_DE_AMBIENTE_USADAS

### Banco de Dados
- `DATABASE_URL` - URL do PostgreSQL (com PgBouncer para Supabase)
- `DIRECT_URL` - URL direta do PostgreSQL (para migrations)

### Autenticação
- `NEXTAUTH_URL` - URL base da aplicação
- `NEXTAUTH_SECRET` ou `AUTH_SECRET` - Secret para NextAuth

### Evolution (NOVO - implementado)
- `EVOLUTION_BASE_URL` - URL base da API Evolution (ex: `https://evo.companygenesis.com.br/api`)
  - Usado em: `src/config/evolution.ts`
- `EVOLUTION_API_KEY` - Chave de API para autenticação
  - Usado em: `src/config/evolution.ts`, `src/modules/channels/providers/evolution.ts`
- `EVOLUTION_WEBHOOK_SECRET` - Segredo para validar webhooks
  - Usado em: `src/config/evolution.ts`, `src/app/api/webhooks/evolution/route.ts`

### Z-API (já existente)
- `ZAPI_INSTANCE_ID` - ID da instância Z-API
  - Usado em: `src/lib/zapi-client.ts`
- `ZAPI_TOKEN` - Token da Z-API
  - Usado em: `src/lib/zapi-client.ts`
- `ZAPI_CLIENT_TOKEN` - Client token da Z-API
  - Usado em: `src/lib/zapi-client.ts`
- `ZAPI_WEBHOOK_SECRET` - Segredo para validar webhooks Z-API (opcional)
  - Usado em: `src/app/api/webhooks/zapi/route.ts`

### Outras
- `NODE_ENV` - Ambiente (development/production)
  - Usado em: `src/lib/prisma.ts`, `src/app/api/auth/[...nextauth]/route.ts`
- `NEXT_PUBLIC_APP_URL` - URL pública da aplicação (opcional)
  - Usado em: `src/lib/workspace-invites.ts`

## ESTADO_ATUAL_RESUMIDO

Hoje o CHATBRAIN já tem uma base sólida implementada: autenticação completa com NextAuth, sistema de workspaces multi-tenant, inbox funcional com listagem de conversas e envio/recebimento de mensagens, integração com Z-API funcionando, e uma estrutura completa de CRM, calendário e IA. A integração com Evolution foi **IMPLEMENTADA COMPLETAMENTE** do ponto de vista de código: todas as rotas de API existem, o client Evolution está completo, o webhook está pronto, a UI com modal de QR Code está funcional, e o roteamento entre Z-API e Evolution está implementado. Porém, como os endpoints da Evolution foram implementados com base em suposições (marcados com TODOs), é necessário **testar com a Evolution real e ajustar os endpoints, headers e estrutura de payload conforme a documentação oficial**. O fluxo básico de mensagens (entrando e saindo) está implementado e funcionando para Z-API, e tecnicamente pronto para Evolution após os ajustes de endpoints.

## PRÓXIMOS_PASSOS_RECOMENDADOS

### 1. Configurar Variáveis de Ambiente Evolution
- Adicionar `EVOLUTION_BASE_URL`, `EVOLUTION_API_KEY` e `EVOLUTION_WEBHOOK_SECRET` ao `.env`
- Verificar se `NEXTAUTH_URL` está configurado corretamente

### 2. Executar Migration do Prisma
- Executar `npm run db:migrate` para adicionar campos `provider` e `providerInstanceId`
- (Opcional) Executar `tsx scripts/update-channels-provider.ts` para atualizar canais existentes

### 3. Testar Criação de Instância Evolution
- Acessar `/app/settings/channels`
- Clicar em "Conectar WhatsApp (Evolution)"
- Verificar logs do backend para ver se a chamada à Evolution funciona
- **Ajustar endpoint em `src/modules/channels/providers/evolution.ts` (linha 51)** se necessário

### 4. Ajustar Endpoints da Evolution Conforme Documentação
- Consultar documentação da Evolution em `https://evo.companygenesis.com.br/manager/`
- Ajustar endpoints em `src/modules/channels/providers/evolution.ts`:
  - `evolutionCreateInstance()` - endpoint de criação (linha 51)
  - `evolutionGetQRCode()` - endpoint de QR (linha 120)
  - `evolutionGetStatus()` - endpoint de status (linha 173)
  - `evolutionSendMessage()` - endpoint de envio (linha 227)
  - `evolutionSetWebhook()` - endpoint de webhook (linha 268)
- Ajustar headers de autenticação (pode ser `Authorization: Bearer` ao invés de `apikey`)

### 5. Testar QR Code e Conexão
- Verificar se o QR Code é exibido corretamente no modal
- Escanear QR Code e verificar se o polling detecta conexão
- **Ajustar extração de dados em `src/modules/channels/providers/evolution.ts`** se o formato do QR for diferente

### 6. Testar Webhook Evolution
- Configurar webhook na Evolution apontando para `https://seu-dominio.com/api/webhooks/evolution`
- Enviar mensagem de teste para o número conectado
- Verificar logs em `src/app/api/webhooks/evolution/route.ts`
- **Ajustar interface `EvolutionWebhookPayload` e extração de dados (linhas 13-34)** conforme payload real

### 7. Testar Envio de Mensagens
- Abrir conversa na inbox
- Enviar mensagem
- Verificar logs para confirmar que chamou `evolutionSendMessage`
- **Ajustar endpoint e payload em `src/modules/channels/providers/evolution.ts` (linha 227)** se necessário

### 8. Melhorias e Robustez
- Adicionar tratamento de reconexão automática
- Implementar retry logic para envio de mensagens
- Adicionar suporte a mídias (imagens, áudio, etc.)
- Melhorar feedback visual e notificações

### Arquivos Principais para Ajustes:
- `src/modules/channels/providers/evolution.ts` - TODOS os endpoints precisam validação
- `src/app/api/webhooks/evolution/route.ts` - Estrutura de payload pode precisar ajuste
- `src/config/evolution.ts` - Já está correto, apenas garantir variáveis no `.env`

