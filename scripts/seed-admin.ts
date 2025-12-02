/**
 * Script para criar/atualizar o usuário admin do ChatBrain
 * 
 * Este script é idempotente: pode ser executado múltiplas vezes sem problemas.
 * Ele garante que o usuário admin@chatbrain.dev sempre tenha a senha correta.
 * 
 * IMPORTANTE: Este script usa DIRECT_URL (porta 5432) para conectar diretamente
 * ao PostgreSQL, evitando PgBouncer. Isso é necessário porque:
 * - Migrations e seeds precisam de prepared statements
 * - PgBouncer não suporta prepared statements persistentes
 * 
 * Uso:
 *   npm run seed:admin
 *   ou
 *   npx tsx scripts/seed-admin.ts
 * 
 * Pré-requisitos:
 *   - .env configurado com DIRECT_URL apontando para porta 5432
 *   - DATABASE_URL configurado com pgbouncer=true para porta 6543
 * 
 * Credenciais padrão criadas:
 *   Email: admin@chatbrain.dev
 *   Senha: admin123
 * 
 * O hash da senha é gerado usando a mesma função (hashPassword) usada no login,
 * garantindo compatibilidade total.
 */

import { PrismaClient } from "@prisma/client"
import { hashPassword } from "../src/lib/auth"

// Criar Prisma Client com conexão direta para evitar problemas com PgBouncer
// IMPORTANTE: Usa DIRECT_URL (porta 5432) para conectar diretamente ao PostgreSQL
// Isso é necessário porque seeds precisam de prepared statements que PgBouncer não suporta
let databaseUrl = process.env.DIRECT_URL

if (!databaseUrl && process.env.DATABASE_URL) {
  // Remove parâmetros do PgBouncer para usar conexão direta
  databaseUrl = process.env.DATABASE_URL
    .replace(/\?pgbouncer=true[^&]*/, '')
    .replace(/&connection_limit=\d+/, '')
    .replace(/&pool_timeout=\d+/, '')
    // Ajusta porta se for 6543 (PgBouncer) para 5432 (direto)
    .replace(':6543/', ':5432/')
}

if (!databaseUrl) {
  console.error("❌ Erro: DATABASE_URL ou DIRECT_URL não encontrada no .env")
  process.exit(1)
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: databaseUrl,
    },
  },
})

async function main() {
  console.log("🔐 Iniciando seed do usuário admin...")

  const email = "admin@chatbrain.dev"
  const plainPassword = "admin123"

  // Gerar hash da senha usando a mesma função do projeto
  const passwordHash = await hashPassword(plainPassword)

  // Usar upsert para criar ou atualizar o usuário
  // Isso garante que a senha sempre será atualizada se o usuário já existir
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      // SEMPRE atualiza a senha para garantir que está correta
      passwordHash,
      name: "Admin ChatBrain",
      isPlatformAdmin: true,
    },
    create: {
      name: "Admin ChatBrain",
      email,
      passwordHash,
      isPlatformAdmin: true,
    },
  })

  // Verificar se a senha foi realmente atualizada
  if (user.passwordHash !== passwordHash) {
    console.warn("⚠️  Aviso: Senha pode não ter sido atualizada corretamente")
    // Forçar atualização novamente
    await prisma.user.update({
      where: { email },
      data: { passwordHash },
    })
    console.log("✅ Senha forçada a atualizar")
  }

  console.log("✅ Usuário admin criado/atualizado com sucesso!")
  console.log("📧 Email:", user.email)
  console.log("🔑 Senha:", plainPassword)
  console.log("👤 Nome:", user.name)
  console.log("🔒 Hash da senha foi atualizado/gerado")
  console.log("\n💡 Você pode fazer login com essas credenciais em /login")
}

main()
  .catch((e) => {
    console.error("❌ Erro ao executar seed-admin:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

