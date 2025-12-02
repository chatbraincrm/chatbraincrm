import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

/**
 * Configuração do Prisma Client para Supabase + PgBouncer
 * 
 * IMPORTANTE: Para evitar erros de "prepared statement does not exist",
 * a DATABASE_URL deve conter os parâmetros corretos:
 * 
 * DATABASE_URL="postgresql://...?pgbouncer=true&connection_limit=1&pool_timeout=0"
 * 
 * O Prisma Client será configurado para trabalhar com PgBouncer,
 * que não suporta prepared statements persistentes entre conexões.
 * 
 * Para desabilitar prepared statements, garantimos que a URL tenha pgbouncer=true
 * e configuramos o PrismaClient adequadamente.
 */
function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL || ""
  
  // Se a URL já tem pgbouncer=true, usar como está
  if (url.includes("pgbouncer=true")) {
    return url
  }
  
  // Caso contrário, adicionar os parâmetros necessários
  const separator = url.includes("?") ? "&" : "?"
  return `${url}${separator}pgbouncer=true&connection_limit=1&pool_timeout=0`
}

// Garantir que há apenas uma instância do PrismaClient (singleton)
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    datasources: {
      db: {
        url: getDatabaseUrl(),
      },
    },
    // Configurações para evitar prepared statements com PgBouncer
    // O Prisma automaticamente desabilita prepared statements quando detecta pgbouncer=true
  })

// Manter a instância global em desenvolvimento para evitar múltiplas conexões
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}

