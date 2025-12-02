/**
 * Script para atualizar canais existentes de WhatsApp não-oficial
 * para ter provider=ZAPI (retrocompatibilidade)
 * 
 * Execute: tsx scripts/update-channels-provider.ts
 */

import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("Atualizando canais existentes...")

  // Buscar canais de WhatsApp não-oficial sem provider
  const channels = await prisma.channel.findMany({
    where: {
      type: "WHATSAPP_UNOFFICIAL",
      provider: null,
    },
  })

  console.log(`Encontrados ${channels.length} canais sem provider`)

  if (channels.length === 0) {
    console.log("Nenhum canal para atualizar")
    return
  }

  // Atualizar para provider=ZAPI
  const result = await prisma.channel.updateMany({
    where: {
      type: "WHATSAPP_UNOFFICIAL",
      provider: null,
    },
    data: {
      provider: "ZAPI",
    },
  })

  console.log(`✅ ${result.count} canais atualizados para provider=ZAPI`)
}

main()
  .catch((e) => {
    console.error("Erro:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

