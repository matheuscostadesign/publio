import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getServerEnv } from "@/lib/env";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Banco de dados não configurado. Defina DATABASE_URL no arquivo .env para habilitar persistência e autenticação."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

const globalForPrisma = globalThis as unknown as {
  publioPrisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    throw new DatabaseNotConfiguredError();
  }

  if (!globalForPrisma.publioPrisma) {
    const adapter = new PrismaPg({
      connectionString: env.DATABASE_URL,
    });
    globalForPrisma.publioPrisma = new PrismaClient({ adapter });
  }

  return globalForPrisma.publioPrisma;
}
