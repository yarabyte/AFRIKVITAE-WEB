import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { requireCandidateProfile } from "@/server/services/candidate-helpers";

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return startOfUtcDay(d);
}

async function hasVisibilityStats(userId: string): Promise<boolean> {
  const sub = await prisma.subscription.findFirst({
    where: { candidateUserId: userId, status: "ACTIVE" },
    include: { plan: { include: { quotas: true } } },
    orderBy: { createdAt: "desc" },
  });
  if (!sub) {
    // Plan gratuit par défaut
    const free = await prisma.plan.findUnique({
      where: { code: "CANDIDATE_FREE" },
      include: { quotas: true },
    });
    const quota = free?.quotas.find((q) => q.key === "VISIBILITY_STATS");
    return (quota?.value ?? 0) > 0;
  }
  const quota = sub.plan.quotas.find((q) => q.key === "VISIBILITY_STATS");
  return (quota?.value ?? 0) > 0;
}

export async function getCandidateVisibilityStats(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const unlocked = await hasVisibilityStats(viewer.user.id);

  const from30 = daysAgo(30);
  const from60 = daysAgo(60);

  const [current, previous] = await Promise.all([
    prisma.candidateDailyStat.aggregate({
      where: { candidateId: profile.id, date: { gte: from30 } },
      _sum: { views: true, appearances: true },
    }),
    prisma.candidateDailyStat.aggregate({
      where: {
        candidateId: profile.id,
        date: { gte: from60, lt: from30 },
      },
      _sum: { views: true, appearances: true },
    }),
  ]);

  const views30 = current._sum.views ?? 0;
  const viewsPrev = previous._sum.views ?? 0;
  const changePercent =
    viewsPrev === 0
      ? views30 > 0
        ? 100
        : null
      : Math.round(((views30 - viewsPrev) / viewsPrev) * 100);

  const days = await prisma.candidateDailyStat.findMany({
    where: { candidateId: profile.id, date: { gte: from30 } },
    orderBy: { date: "asc" },
  });

  return {
    profileViews30d: {
      count: views30,
      changePercent,
    },
    searchAppearances30d: {
      count: unlocked ? (current._sum.appearances ?? 0) : null,
      locked: !unlocked,
    },
    days: days.map((d) => ({
      date: d.date.toISOString().slice(0, 10),
      views: d.views,
      appearances: unlocked ? d.appearances : null,
    })),
  };
}

/** Incrémente les apparitions en lot (appelé par la recherche W05). */
export async function incrementSearchAppearances(candidateIds: string[]): Promise<void> {
  if (candidateIds.length === 0) return;
  const unique = [...new Set(candidateIds)];
  const day = startOfUtcDay(new Date());

  for (const candidateId of unique) {
    await prisma.$executeRaw`
      INSERT INTO "CandidateDailyStat" ("id", "candidateId", "date", "appearances", "views", "createdAt", "updatedAt")
      VALUES (${crypto.randomUUID()}, ${candidateId}, ${day}::date, 1, 0, NOW(), NOW())
      ON CONFLICT ("candidateId", "date")
      DO UPDATE SET "appearances" = "CandidateDailyStat"."appearances" + 1, "updatedAt" = NOW()
    `;
  }
}

/** Incrémente les vues fiche (appelé quand un recruteur ouvre un profil — W05). */
export async function incrementProfileViews(candidateId: string): Promise<void> {
  const day = startOfUtcDay(new Date());
  await prisma.$executeRaw`
    INSERT INTO "CandidateDailyStat" ("id", "candidateId", "date", "appearances", "views", "createdAt", "updatedAt")
    VALUES (${crypto.randomUUID()}, ${candidateId}, ${day}::date, 0, 1, NOW(), NOW())
    ON CONFLICT ("candidateId", "date")
    DO UPDATE SET "views" = "CandidateDailyStat"."views" + 1, "updatedAt" = NOW()
  `;
}
