import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

import { env } from "@/env";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & {
  __afrikvitaePrisma?: PrismaClient;
  __afrikvitaePool?: Pool;
};

function createPrismaClient(): PrismaClient {
  const pool =
    globalForPrisma.__afrikvitaePool ??
    new Pool({
      connectionString: env.DATABASE_URL,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.__afrikvitaePool = pool;
  }

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.__afrikvitaePrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__afrikvitaePrisma = prisma;
}
