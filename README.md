# ChatBrain

Plataforma SaaS B2B para centralizar atendimento, CRM e IA em uma única solução.

## 🚀 Visão Geral

O ChatBrain é uma plataforma completa que oferece:

- **Inbox única de atendimento**: Instagram Direct, Facebook Messenger, WhatsApp (oficial e não-oficial)
- **Chat ao vivo**: Agentes humanos e atendente de IA
- **CRM em formato Kanban**: Gestão de deals e funil de vendas
- **Agenda/Calendário**: Múltiplos calendários por workspace com sincronização Google Calendar
- **Módulo de IA**: Configurações avançadas, prompt personalizado e base de conhecimento
- **Painel administrativo**: Gerenciamento de planos, clientes e status do SaaS
- **Sistema de planos**: Planos internos (FREE/PRO) com limites configuráveis

## 📋 Pré-requisitos

- Node.js 18+ 
- PostgreSQL 14+
- npm ou yarn

## 🛠️ Instalação

### 1. Clone o repositório

```bash
git clone <url-do-repositorio>
cd chatbrain
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

**⚠️ IMPORTANTE**: Crie um arquivo `.env` na raiz do projeto. As variáveis `DATABASE_URL` e `DIRECT_URL` são **OBRIGATÓRIAS** para o Prisma funcionar. Se você receber o erro `Environment variable not found: DIRECT_URL`, adicione essa variável ao seu `.env`.

Crie um arquivo `.env` na raiz do projeto com o seguinte conteúdo:

**Para Supabase (recomendado):**
```env
# URL do pooler (pgbouncer) - para queries normais
# IMPORTANTE: Os parâmetros pgbouncer=true, connection_limit=1 e pool_timeout=0 são OBRIGATÓRIOS
# para evitar erros de "prepared statement does not exist" com PgBouncer
# Use a porta 6543 do pooler Supabase
DATABASE_URL="postgresql://postgres.NOVO_PROJECT_ID:POSTGRES_PASSWORD_AQUI@aws-0-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&pool_timeout=0"

# URL direta - para migrations e operações que precisam de prepared statements
# Use a porta 5432 do banco direto Supabase
DIRECT_URL="postgresql://postgres:POSTGRES_PASSWORD_AQUI@db.NOVO_PROJECT_ID.supabase.co:5432/postgres"

NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="seu-secret-key-aqui-gerado-aleatoriamente"
```

**Para PostgreSQL local:**
```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/chatbrain?schema=public"
DIRECT_URL="postgresql://usuario:senha@localhost:5432/chatbrain?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="seu-secret-key-aqui-gerado-aleatoriamente"

# Z-API (WhatsApp) - Opcional
ZAPI_INSTANCE_ID="3EAC0614C5CFB116F23A0A71BB431498"
ZAPI_TOKEN="2548CBE164CB04DB20220148"
ZAPI_CLIENT_TOKEN="F838dbe6031804e13a7520ac9da03d007S"
ZAPI_WEBHOOK_SECRET="opcional_se_quiser_validar"
```

**Importante**: 
- **OBRIGATÓRIO**: Ambas as variáveis `DATABASE_URL` e `DIRECT_URL` devem existir no `.env`
- Para Supabase: use `DATABASE_URL` com `pgbouncer=true` na porta 6543 e `DIRECT_URL` na porta 5432
- Para PostgreSQL local: ambas as URLs podem ser iguais (ex: `DIRECT_URL="${DATABASE_URL}"`)
- Se você já tem `DATABASE_URL` mas está faltando `DIRECT_URL`, adicione: `DIRECT_URL="${DATABASE_URL}"` (para dev local) ou configure a URL direta do banco (para Supabase)
- Para gerar um `NEXTAUTH_SECRET`, você pode usar: `openssl rand -base64 32`

### 4. Configure o banco de dados

Execute as migrações do Prisma:

```bash
npm run db:migrate
```

Isso irá:
- Criar todas as tabelas no banco de dados
- Gerar o Prisma Client

### 5. Execute o seed inicial

Crie o usuário administrador e workspace demo:

```bash
npm run prisma:seed
```

Isso criará:
- Usuário admin: `admin@chatbrain.dev` / `admin123`
- Workspace Demo
- Configuração básica de IA

### 6. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

O projeto estará disponível em [http://localhost:3000](http://localhost:3000) ou [http://localhost:3001](http://localhost:3001) se a porta 3000 estiver em uso.

### 7. Teste a aplicação

1. Acesse a página de login: `http://localhost:3000/login` ou `http://localhost:3001/login`
2. Faça login com as credenciais:
   - Email: `admin@chatbrain.dev`
   - Senha: `admin123`
3. Após o login, você será redirecionado para `/app/dashboard`
4. Navegue para `/app/inbox` para ver as conversas de exemplo

## 🔐 Autenticação

### Credenciais Padrão

Após executar o seed, você pode fazer login com:

- **Email**: `admin@chatbrain.dev`
- **Senha**: `admin123`

### Funcionalidades de Autenticação

- ✅ Login com email e senha
- ✅ Proteção de rotas `/app` e `/admin`
- ✅ Sessão JWT com NextAuth
- ✅ Logout funcional
- ✅ Multi-tenant com seleção de workspace

## 📁 Estrutura do Projeto

```
chatbrain/
├── prisma/
│   ├── schema.prisma          # Schema do banco de dados
│   └── seed.ts                # Script de seed inicial
├── src/
│   ├── app/                    # Rotas do Next.js (App Router)
│   │   ├── api/
│   │   │   ├── auth/          # Rotas do NextAuth
│   │   │   └── workspace/     # API de troca de workspace
│   │   ├── app/                # Área autenticada
│   │   │   ├── dashboard/      # Dashboard principal
│   │   │   ├── inbox/          # Inbox de conversas
│   │   │   ├── crm/            # CRM e deals
│   │   │   ├── calendar/       # Calendário e agendamentos
│   │   │   ├── ai/             # Configurações de IA
│   │   │   └── settings/       # Configurações do workspace
│   │   ├── admin/              # Painel administrativo
│   │   ├── login/              # Página de login
│   │   └── layout.tsx          # Layout raiz
│   ├── components/
│   │   ├── ui/                 # Componentes shadcn/ui
│   │   ├── app-sidebar.tsx     # Sidebar da aplicação
│   │   ├── app-topbar.tsx      # Topbar com usuário e workspace
│   │   ├── admin-topbar.tsx    # Topbar do admin
│   │   ├── workspace-switcher.tsx # Seletor de workspace
│   │   └── session-provider.tsx # Provider de sessão
│   ├── lib/
│   │   ├── prisma.ts           # Cliente Prisma
│   │   ├── auth.ts             # Utilitários de hash de senha
│   │   ├── get-session.ts      # Helper para obter sessão
│   │   ├── get-current-workspace.ts # Helper para workspace atual
│   │   └── get-user-workspaces.ts   # Helper para listar workspaces
│   ├── middleware.ts          # Middleware de proteção de rotas
│   └── types/
│       └── next-auth.d.ts      # Tipos do NextAuth
└── package.json
```

## 🗄️ Modelos do Banco de Dados

O schema Prisma inclui os seguintes modelos principais:

- **User**: Usuários da plataforma (com passwordHash)
- **Workspace**: Workspaces (empresas/clientes)
- **WorkspaceUser**: Relacionamento usuário-workspace com roles
- **Channel**: Canais de comunicação (Instagram, Facebook, WhatsApp)
- **Contact**: Contatos
- **Conversation**: Conversas com controle IA x Humano
- **Message**: Mensagens
- **Tag**: Tags para organização
- **Pipeline, Stage, Deal**: CRM e funil de vendas
- **Calendar, Appointment**: Calendários e agendamentos
- **AiConfig**: Configurações de IA por workspace
- **Plan, Subscription**: Planos e assinaturas (modelos mantidos para uso futuro)

## 🎨 Tecnologias Utilizadas

- **Next.js 14** (App Router)
- **TypeScript**
- **NextAuth.js** (Auth.js) - Autenticação
- **Prisma ORM**
- **PostgreSQL**
- **TailwindCSS**
- **shadcn/ui**
- **Radix UI**
- **bcryptjs** - Hash de senhas

## 📝 Scripts Disponíveis

- `npm run dev` - Inicia o servidor de desenvolvimento
- `npm run build` - Cria build de produção
- `npm run start` - Inicia o servidor de produção
- `npm run lint` - Executa o linter
- `npm run db:generate` - Gera o Prisma Client
- `npm run db:push` - Faz push do schema para o banco (desenvolvimento)
- `npm run db:migrate` - Cria e aplica migrações
- `npm run db:studio` - Abre o Prisma Studio
- `npm run prisma:seed` - Executa o seed inicial

## 🔒 Proteção de Rotas

- **Rotas `/app/**`**: Requerem autenticação
- **Rotas `/admin/**`**: Requerem autenticação E `isPlatformAdmin === true`

O middleware redireciona automaticamente usuários não autenticados para `/login`.

## 🏢 Multi-Tenant (Workspace)

O sistema suporta múltiplos workspaces por usuário:

- Cada usuário pode participar de vários workspaces
- O workspace atual é armazenado em cookie
- Se o usuário tiver apenas 1 workspace, ele é selecionado automaticamente
- O seletor de workspace aparece no topbar quando há múltiplos workspaces

## 🚧 Status do Projeto

### ✅ Etapa 1 - Fundação (Concluída)
- Estrutura do projeto Next.js
- Configuração do Prisma com todos os modelos
- Layouts base (autenticado e admin)
- Páginas placeholder
- Tema escuro com TailwindCSS e shadcn/ui

### ✅ Etapa 2 - Autenticação e Multi-Tenant (Concluída)
- Autenticação com NextAuth (credenciais)
- Proteção de rotas
- Seed inicial com usuário admin
- Sistema de workspace atual
- Login/Logout funcional

### 🚧 Próximas Etapas
- Integração com canais de comunicação
- Funcionalidades de IA
- Sincronização com Google Calendar

### 📌 Notas Importantes
- **Planos**: Os planos (FREE/PRO) são gerenciados internamente, sem integração com sistemas de pagamento. O plano do workspace deve ser definido manualmente no banco de dados.

## 📄 Licença

Este projeto é privado e proprietário.

## 🤝 Contribuindo

Este é um projeto interno. Para dúvidas ou sugestões, entre em contato com a equipe de desenvolvimento.
