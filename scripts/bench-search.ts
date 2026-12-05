/**
 * Génère ~50 000 profils candidats dans la base de test et mesure
 * GET-equivalent searchTalents (cible < 300 ms).
 *
 * Usage : DATABASE_URL=... pnpm bench:search
 */
import "dotenv/config";

import { randomUUID } from "node:crypto";

import { prisma } from "../src/server/db";
import { searchTalents } from "../src/server/repositories/talent-search.repository";

const TARGET = 50_000;
const BATCH = 500;

async function ensureBenchOrg(): Promise<string> {
  const existing = await prisma.organization.findFirst({
    where: { name: "__BENCH_SEARCH_ORG__" },
  });
  if (existing) return existing.id;
  const org = await prisma.organization.create({
    data: { name: "__BENCH_SEARCH_ORG__", verificationStatus: "VERIFIED" },
  });
  return org.id;
}

async function countSearchable(): Promise<number> {
  return prisma.candidateProfile.count({
    where: {
      isActive: true,
      isSearchable: true,
      moderationStatus: "APPROVED",
      user: { status: "ACTIVE" },
      lastName: { startsWith: "Bench" },
    },
  });
}

async function seedBatch(
  n: number,
  domainId: string,
  countryId: string,
  cityId: string,
): Promise<void> {
  const users = Array.from({ length: n }, (_, i) => {
    const id = randomUUID();
    return {
      id,
      email: `bench.${id.slice(0, 12)}@bench.afrikvitae.local`,
      name: `Bench User ${i}`,
      emailVerified: true,
      role: "CANDIDATE" as const,
      status: "ACTIVE" as const,
      locale: "fr",
    };
  });

  await prisma.user.createMany({ data: users });

  await prisma.candidateProfile.createMany({
    data: users.map((u, i) => ({
      userId: u.id,
      firstName: "Bench",
      lastName: `Bench${i}`,
      headline: i % 3 === 0 ? "Data Scientist" : "Ingénieur logiciel",
      primaryDomainId: domainId,
      yearsExperience: (i % 15) + 1,
      summary: "Profil généré pour le benchmark de recherche.",
      countryId,
      cityId,
      availability: i % 2 === 0 ? ("IMMEDIATE" as const) : ("NOTICE" as const),
      isActive: true,
      isSearchable: true,
      moderationStatus: "APPROVED" as const,
      publishedAt: new Date(),
      completeness: 80,
    })),
  });
}

async function refreshSearchDocuments(): Promise<void> {
  await prisma.$executeRaw`
    SELECT refresh_candidate_search_document(cp.id)
    FROM "CandidateProfile" cp
    JOIN "user" u ON u.id = cp."userId"
    WHERE u.email LIKE 'bench.%@bench.afrikvitae.local'
  `;
}

async function main() {
  const domain = await prisma.domain.findFirstOrThrow({ where: { isActive: true } });
  const country = await prisma.country.findFirstOrThrow({ where: { iso2: "CM" } });
  const city = await prisma.city.findFirstOrThrow({ where: { countryId: country.id } });
  const orgId = await ensureBenchOrg();

  let current = await countSearchable();
  console.log(`Profils Bench existants : ${current}`);

  while (current < TARGET) {
    const n = Math.min(BATCH, TARGET - current);
    await seedBatch(n, domain.id, country.id, city.id);
    current = await countSearchable();
    console.log(`… ${current}/${TARGET}`);
  }

  console.log("Rafraîchissement searchDocument…");
  await refreshSearchDocuments();

  // Warm-up
  await searchTalents(orgId, {
    q: "data",
    domainId: domain.id,
    limit: 20,
    offset: 0,
    sort: "relevance",
  });

  const samples: number[] = [];
  for (let i = 0; i < 10; i++) {
    const t0 = performance.now();
    const { total } = await searchTalents(orgId, {
      q: "data",
      domainId: domain.id,
      availability: ["IMMEDIATE"],
      countryId: country.id,
      limit: 20,
      offset: 0,
      sort: "relevance",
    });
    const ms = performance.now() - t0;
    samples.push(ms);
    console.log(`run ${i + 1}: ${ms.toFixed(1)} ms (total=${total})`);
  }

  samples.sort((a, b) => a - b);
  const p50 = samples[Math.floor(samples.length * 0.5)] ?? 0;
  const p95 = samples[Math.floor(samples.length * 0.95)] ?? samples[samples.length - 1] ?? 0;
  console.log(`\np50=${p50.toFixed(1)} ms  p95=${p95.toFixed(1)} ms  cible < 300 ms`);
  if (p95 >= 300) {
    console.warn("⚠ p95 ≥ 300 ms — à investiguer (index, hardware).");
    process.exitCode = 1;
  } else {
    console.log("✓ Objectif atteint.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
