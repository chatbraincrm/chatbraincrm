# Configuração do .env - Solução Rápida

## Problema: `Environment variable not found: DIRECT_URL`

Se você está recebendo este erro ao rodar `npx prisma migrate dev`, significa que a variável `DIRECT_URL` está faltando no seu arquivo `.env`.

## Solução Rápida

### 1. Abra o arquivo `.env` na raiz do projeto

### 2. Adicione a variável `DIRECT_URL`

**Opção A - Para desenvolvimento local (PostgreSQL local):**
```env
# Se você já tem DATABASE_URL, adicione esta linha:
DIRECT_URL="${DATABASE_URL}"
```

**Opção B - Para Supabase:**
```env
# Se você está usando Supabase, adicione a URL direta (porta 5432):
# Substitua NOVO_PROJECT_ID e POSTGRES_PASSWORD_AQUI pelos valores do seu novo projeto Supabase
DIRECT_URL="postgresql://postgres:POSTGRES_PASSWORD_AQUI@db.NOVO_PROJECT_ID.supabase.co:5432/postgres"
```

**Opção C - Copie o valor da DATABASE_URL:**
```env
# Se você tem DATABASE_URL, copie o valor e ajuste:
# DATABASE_URL usa o pooler (porta 6543)
DATABASE_URL="postgresql://postgres.NOVO_PROJECT_ID:POSTGRES_PASSWORD_AQUI@aws-0-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&pool_timeout=0"
# DIRECT_URL usa o banco direto (porta 5432)
DIRECT_URL="postgresql://postgres:POSTGRES_PASSWORD_AQUI@db.NOVO_PROJECT_ID.supabase.co:5432/postgres"
```

### 3. Salve o arquivo `.env`

### 4. Execute os comandos do Prisma:

```bash
npx prisma migrate dev
npx prisma generate
```

## Exemplo Completo de .env

### Para PostgreSQL Local:
```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/chatbrain?schema=public"
DIRECT_URL="postgresql://usuario:senha@localhost:5432/chatbrain?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="seu-secret-key-aqui"
```

### Para Supabase:
```env
# Substitua NOVO_PROJECT_ID e POSTGRES_PASSWORD_AQUI pelos valores do seu novo projeto Supabase
DATABASE_URL="postgresql://postgres.NOVO_PROJECT_ID:POSTGRES_PASSWORD_AQUI@aws-0-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&pool_timeout=0"
DIRECT_URL="postgresql://postgres:POSTGRES_PASSWORD_AQUI@db.NOVO_PROJECT_ID.supabase.co:5432/postgres"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="seu-secret-key-aqui"
```

## Por que preciso de DIRECT_URL?

O Prisma usa `DIRECT_URL` para operações que precisam de prepared statements (como migrations). A `DATABASE_URL` é usada para queries normais. Para desenvolvimento local, ambas podem ter o mesmo valor.

