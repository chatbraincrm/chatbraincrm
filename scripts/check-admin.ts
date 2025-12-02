/**
 * Script para verificar se o usuário admin existe e está configurado corretamente
 */

import { PrismaClient } from "@prisma/client"
import { verifyPassword } from "../src/lib/auth"

// Usar conexão direta para evitar problemas com PgBouncer
let databaseUrl = process.env.DIRECT_URL

if (!databaseUrl && process.env.DATABASE_URL) {
  databaseUrl = process.env.DATABASE_URL
    .replace(/\?pgbouncer=true[^&]*/, '')
    .replace(/&connection_limit=\d+/, '')
    .replace(/&pool_timeout=\d+/, '')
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
  console.log("🔍 Verificando usuário admin...\n")

  const email = "admin@chatbrain.dev"
  const testPassword = "admin123"

  try {
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      console.error("❌ Usuário não encontrado!")
      console.log("💡 Execute: npm run seed:admin")
      process.exit(1)
    }

    console.log("✅ Usuário encontrado:")
    console.log("   ID:", user.id)
    console.log("   Email:", user.email)
    console.log("   Nome:", user.name)
    console.log("   Tem senha:", user.passwordHash ? "Sim" : "Não")

    if (!user.passwordHash) {
      console.error("\n❌ Usuário não tem senha configurada!")
      console.log("💡 Execute: npm run seed:admin")
      process.exit(1)
    }

    // Testar senha
    const isValid = await verifyPassword(testPassword, user.passwordHash)
    
    if (isValid) {
      console.log("✅ Senha 'admin123' está correta!")
      console.log("\n💡 O login deve funcionar com:")
      console.log("   Email: admin@chatbrain.dev")
      console.log("   Senha: admin123")
    } else {
      console.error("\n❌ Senha 'admin123' está incorreta!")
      console.log("💡 Execute: npm run seed:admin para atualizar a senha")
      process.exit(1)
    }
  } catch (error) {
    console.error("❌ Erro ao verificar usuário:", error)
    process.exit(1)
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect()
  })

