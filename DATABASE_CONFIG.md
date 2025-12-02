# Configuração do Banco de Dados - ChatBrain

## ⚠️ IMPORTANTE: Correção das URLs

Seu arquivo `.env` atual está com as URLs **trocadas**. As configurações corretas são:

- **DATABASE_URL** deve usar o **POOLER** (porta 6543) - para a aplicação
- **DIRECT_URL** deve usar a conexão **DIRETA** (porta 5432) - para migrations

## Ajustes necessários no arquivo `.env`

Atualize seu arquivo `.env` com as seguintes configurações seguindo as recomendações oficiais do Supabase para Prisma:

```env
# NextAuth Configuration
NEXTAUTH_URL="http://localhost:3001"
NEXTAUTH_SECRET="B5G2FS2bzYwUEfAi2yTQQSEa8BY9bP6WsRX47yBgi0M="

# Database Configuration (Supabase + Prisma)
# DATABASE_URL: Usa a conexão POOLER (porta 6543) para a aplicação
# Parâmetros recomendados: pgbouncer=true&connection_limit=1&sslmode=require
DATABASE_URL="postgresql://postgres.zcagsgofccetxvquynll:%40Thaisa95@aws-0-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require"

# DIRECT_URL: Usa a conexão DIRETA (porta 5432) para migrations e seed
# Parâmetros recomendados: sslmode=require
DIRECT_URL="postgresql://postgres:%40Thaisa95@db.zcagsgofccetxvquynll.supabase.co:5432/postgres?sslmode=require"

# WhatsApp Gateway
WHATSAPP_GATEWAY_URL="http://localhost:3000"
WHATSAPP_WEBHOOK_SECRET="seu-secret-aleatorio"

# App URL
APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# CRM Deals Webhook (opcional - fallback se não configurado no banco)
# CRM_DEALS_WEBHOOK_DEFAULT_TOKEN="seu-token-padrao-aqui"
# CRM_DEALS_WEBHOOK_DEFAULT_SECRET="seu-secret-padrao-aqui"
```

## Mudanças necessárias

### 1. DATABASE_URL
- **Atual (INCORRETO)**: `postgresql://postgres:%40Thaisa95@db.zcagsgofccetxvquynll.supabase.co:5432/postgres`
  - ❌ Está usando conexão direta (porta 5432)
  - ❌ Sem parâmetros recomendados
  
- **Correto**: `postgresql://postgres.zcagsgofccetxvquynll:%40Thaisa95@aws-0-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require`
  - ✅ Usa conexão POOLER (porta 6543)
  - ✅ Com parâmetros recomendados do Supabase
  - ✅ **Uso**: Para a aplicação (queries normais)

### 2. DIRECT_URL
- **Atual (INCORRETO)**: `postgresql://postgres.zcagsgofccetxvquynll:%40Thaisa95@aws-0-us-west-2.pooler.supabase.com:6543/postgres`
  - ❌ Está usando pooler (porta 6543)
  - ❌ Sem parâmetros SSL
  
- **Correto**: `postgresql://postgres:%40Thaisa95@db.zcagsgofccetxvquynll.supabase.co:5432/postgres?sslmode=require`
  - ✅ Usa conexão direta (porta 5432)
  - ✅ Com parâmetro SSL obrigatório
  - ✅ **Uso**: Para migrations e seed (operações que requerem conexão direta)

### 3. Parâmetros adicionados
- **DATABASE_URL**: `?pgbouncer=true&connection_limit=1&sslmode=require`
  - `pgbouncer=true`: Indica que está usando PgBouncer
  - `connection_limit=1`: Limita conexões por instância (recomendado para pooler)
  - `sslmode=require`: Exige SSL
  
- **DIRECT_URL**: `?sslmode=require`
  - `sslmode=require`: Exige SSL na conexão direta

## Schema Prisma

O arquivo `prisma/schema.prisma` já está configurado corretamente:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

## Comandos para rodar após atualizar o .env

Após atualizar o arquivo `.env` com as configurações acima, execute os seguintes comandos:

```bash
# 1. Gerar o Prisma Client com as novas configurações
npx prisma generate

# 2. Aplicar a migration pendente (crm_lead_forms)
npx prisma migrate dev --name crm_lead_forms

# Se houver outras migrations pendentes, o Prisma irá detectar e aplicar automaticamente
```

## Notas importantes

1. **Conexão 4G**: Como você mencionou que vai rodar as migrations conectado no 4G (Wi-Fi às vezes bloqueia porta 5432), a configuração está otimizada:
   - `DATABASE_URL` usa pooler (porta 6543) - geralmente mais acessível
   - `DIRECT_URL` usa conexão direta (porta 5432) - apenas para migrations

2. **Segurança**: Ambas as conexões usam `sslmode=require` para garantir comunicação criptografada.

3. **Performance**: O pooler (PgBouncer) é recomendado para aplicações em produção, pois gerencia melhor as conexões e reduz overhead.

