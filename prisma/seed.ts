import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

import { PrismaClient } from "../src/generated/prisma/client";

import { seedDemo } from "./seed/demo";
import { seedPlans } from "./seed/plans";
import { seedReferentials } from "./seed/referentials";
import { seedSettings } from "./seed/settings";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL est requis pour le seed.");
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    console.info("Seed référentiels…");
    await seedReferentials(prisma);
    console.info("Seed plans & quotas…");
    await seedPlans(prisma);
    console.info("Seed AppSetting…");
    await seedSettings(prisma);
    console.info("Seed démo…");
    await seedDemo(prisma);
    console.info("Seed terminé.");
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
