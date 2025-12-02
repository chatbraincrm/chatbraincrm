import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  try {
    // Verificar tabelas principais
    const tables = [
      "users",
      "workspaces",
      "channels",
      "conversations",
      "messages",
      "whatsapp_instances",
      "contacts",
      "deals",
      "pipelines",
      "stages",
      "calendars",
      "appointments",
      "ai_configs",
      "tags",
    ]

    console.log("🔍 Verificando tabelas no banco de dados...\n")

    for (const table of tables) {
      try {
        // Tentar fazer uma query simples para verificar se a tabela existe
        const result = await prisma.$queryRawUnsafe(
          `SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1`,
          table
        )
        const exists = (result as any[])[0]?.count > 0
        console.log(`${exists ? "✅" : "❌"} ${table}`)
      } catch (error) {
        console.log(`❌ ${table} - Erro: ${error}`)
      }
    }

    // Contar total de tabelas
    const totalResult = await prisma.$queryRawUnsafe(
      `SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
    )
    const total = (totalResult as any[])[0]?.count
    console.log(`\n📊 Total de tabelas: ${total}`)
  } catch (error) {
    console.error("❌ Erro ao verificar tabelas:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()

