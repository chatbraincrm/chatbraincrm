/**
 * Script de teste para verificar se o login está funcionando
 * 
 * Uso: npx tsx scripts/test-login.ts
 */

import { PrismaClient } from "@prisma/client"
import { verifyPassword, hashPassword } from "../src/lib/auth"

// Usar DIRECT_URL para evitar problemas com PgBouncer
let databaseUrl = process.env.DIRECT_URL

if (!databaseUrl && process.env.DATABASE_URL) {
  databaseUrl = process.env.DATABASE_URL
    .replace(/\?pgbouncer=true[^&]*/, '')
    .replace(/&connection_limit=\d+/, '')
    .replace(/&pool_timeout=\d+/, '')
    .replace(':6543/', ':5432/')
}

if (!databaseUrl) {
  console.error("❌ Erro: DATABASE_URL ou DIRECT_URL não encontrada")
  process.exit(1)
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: databaseUrl,
    },
  },
})

async function testLogin() {
  console.log("🔍 Testando login...\n")

  const email = "admin@chatbrain.dev"
  const password = "admin123"

  try {
    // 1. Verificar se usuário existe
    console.log("1. Buscando usuário:", email)
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      console.error("❌ Usuário não encontrado!")
      console.log("💡 Execute: npm run seed:admin")
      return
    }

    console.log("✅ Usuário encontrado:", {
      id: user.id,
      email: user.email,
      name: user.name,
      hasPassword: !!user.passwordHash,
    })

    // 2. Verificar se tem senha
    if (!user.passwordHash) {
      console.error("❌ Usuário não tem senha configurada!")
      console.log("💡 Execute: npm run seed:admin")
      return
    }

    console.log("✅ Senha configurada (hash existe)")

    // 3. Testar comparação de senha
    console.log("\n2. Testando comparação de senha...")
    const isValid = await verifyPassword(password, user.passwordHash)
    
    if (isValid) {
      console.log("✅ Senha 'admin123' está CORRETA!")
    } else {
      console.error("❌ Senha 'admin123' está INCORRETA!")
      console.log("💡 Execute: npm run seed:admin para atualizar a senha")
      
      // Mostrar qual seria o hash correto
      const correctHash = await hashPassword(password)
      console.log("\n📝 Hash correto para 'admin123':", correctHash.substring(0, 50) + "...")
      console.log("📝 Hash atual no banco:", user.passwordHash.substring(0, 50) + "...")
    }

    // 4. Testar criação de novo hash
    console.log("\n3. Testando criação de novo hash...")
    const newHash = await hashPassword(password)
    const newHashIsValid = await verifyPassword(password, newHash)
    console.log("✅ Novo hash criado e validado:", newHashIsValid)

  } catch (error) {
    console.error("❌ Erro ao testar login:", error)
    if (error instanceof Error) {
      console.error("Mensagem:", error.message)
      console.error("Stack:", error.stack)
    }
  } finally {
    await prisma.$disconnect()
  }
}

testLogin()

