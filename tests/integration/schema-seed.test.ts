import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PrismaClient, UsageSubjectType } from "../../src/generated/prisma/client";

describe("schema + seed (intégration)", () => {
  let prisma: PrismaClient;
  let pool: Pool;

  beforeAll(() => {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL requis pour les tests d'intégration");
    }
    pool = new Pool({ connectionString: url });
    prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

  it("compte 8 domaines et 7 plans", async () => {
    const [domains, plans] = await Promise.all([prisma.domain.count(), prisma.plan.count()]);
    expect(domains).toBe(8);
    expect(plans).toBe(7);
  });

  it("applique l'unicité UsageCounter (subjectType, subjectId, quotaKey, periodKey)", async () => {
    const subjectId = "test-org-usage-counter";
    const quotaKey = "PROFILE_VIEWS_PER_MONTH";
    const periodKey = "2099-01";

    await prisma.usageCounter.deleteMany({
      where: { subjectId, quotaKey, periodKey },
    });

    await prisma.usageCounter.create({
      data: {
        subjectType: UsageSubjectType.ORGANIZATION,
        subjectId,
        quotaKey,
        periodKey,
        count: 1,
      },
    });

    await expect(
      prisma.usageCounter.create({
        data: {
          subjectType: UsageSubjectType.ORGANIZATION,
          subjectId,
          quotaKey,
          periodKey,
          count: 2,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    await prisma.usageCounter.deleteMany({
      where: { subjectId, quotaKey, periodKey },
    });
  });

  it("retrouve Jean-Paul Kamga via french_unaccent", async () => {
    const rows = await prisma.$queryRaw<Array<{ firstName: string; lastName: string }>>`
      SELECT cp."firstName", cp."lastName"
      FROM "CandidateProfile" cp
      WHERE cp."searchDocument" @@ to_tsquery('french_unaccent', 'genie & civil')
        AND cp."lastName" = 'Kamga'
    `;
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows[0]?.firstName).toBe("Jean-Paul");
  });
});
