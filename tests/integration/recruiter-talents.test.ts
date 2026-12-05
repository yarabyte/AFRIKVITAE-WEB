import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import { GET as getEntitlements } from "@/app/api/v1/recruiter/entitlements/route";
import { GET as getTalent } from "@/app/api/v1/recruiter/talents/[candidateId]/route";
import { GET as getTalentCv } from "@/app/api/v1/recruiter/talents/[candidateId]/cv/route";
import { GET as searchTalents } from "@/app/api/v1/recruiter/talents/search/route";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import { currentPeriodKey } from "@/lib/period";
import {
  clearCapturedMails,
  extractOtpFromMail,
  getCapturedMails,
} from "@/server/notifications/captured-mails";

function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
}

async function cleanupUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  await prisma.user.delete({ where: { id: user.id } });
}

function authHeaders(token: string): HeadersInit {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

function assertNoEmailOrPhone(value: unknown): void {
  const walk = (node: unknown): void => {
    if (node === null || node === undefined) return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (typeof node === "object") {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        expect(["email", "phone"]).not.toContain(k);
        walk(v);
      }
    }
  };
  walk(value);
}

async function signUpVerified(
  role: "CANDIDATE" | "RECRUITER",
  prefix: string,
  password = "Secret123",
) {
  const email = uniqueEmail(prefix);
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: role === "CANDIDATE" ? "Talent Test" : "Recruteur Test",
      intendedRole: role,
    } as never,
  });
  const mail = getCapturedMails({ to: email, subjectIncludes: "vérification" })[0];
  if (!mail) throw new Error("OTP mail missing");
  const otp = extractOtpFromMail(mail);
  if (!otp) throw new Error("OTP missing");
  await auth.api.verifyEmailOTP({ body: { email, otp } });
  const signIn = await auth.api.signInEmail({ body: { email, password } });
  if (!signIn.token) throw new Error("token missing");
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return { email, password, token: signIn.token, userId: user.id };
}

/** Profil searchable créé directement en base (rapide, sans OTP). */
async function createSearchableCandidate(prefix: string) {
  const domain = await prisma.domain.findFirstOrThrow({ where: { code: "01", isActive: true } });
  const country = await prisma.country.findFirstOrThrow({ where: { iso2: "CM" } });
  const city = await prisma.city.findFirstOrThrow({ where: { countryId: country.id } });
  const email = uniqueEmail(prefix);
  const userId = randomUUID();

  await prisma.user.create({
    data: {
      id: userId,
      email,
      name: `Talent ${prefix}`,
      emailVerified: true,
      role: "CANDIDATE",
      status: "ACTIVE",
      locale: "fr",
    },
  });

  const profile = await prisma.candidateProfile.create({
    data: {
      userId,
      firstName: "Amina",
      lastName: prefix.slice(0, 20),
      headline: "Ingénieure data",
      summary: "Profil de test pour la recherche AFRIKVITAE.",
      primaryDomainId: domain.id,
      yearsExperience: 5,
      countryId: country.id,
      cityId: city.id,
      availability: "IMMEDIATE",
      isActive: true,
      isSearchable: true,
      moderationStatus: "APPROVED",
      cvVisibility: "PREMIUM_RECRUITERS",
      publishedAt: new Date(),
      completeness: 80,
    },
  });

  await prisma.$executeRaw`SELECT refresh_candidate_search_document(${profile.id})`;

  return { email, userId, profileId: profile.id, domainId: domain.id };
}

async function createRecruiter(prefix: string, planCode: "RECRUITER_DISCOVERY" | "RECRUITER_SME") {
  const rec = await signUpVerified("RECRUITER", prefix);
  const onboardingRes = await postOnboardingRole(
    new Request("http://localhost/api/v1/onboarding/role", {
      method: "POST",
      headers: authHeaders(rec.token),
      body: JSON.stringify({
        role: "RECRUITER",
        organizationName: `Org ${prefix}`,
      }),
    }),
  );
  expect(onboardingRes.status).toBe(200);
  const body = (await onboardingRes.json()) as { organizationId: string };

  if (planCode !== "RECRUITER_DISCOVERY") {
    const plan = await prisma.plan.findUniqueOrThrow({ where: { code: planCode } });
    await prisma.subscription.updateMany({
      where: { organizationId: body.organizationId, status: "ACTIVE" },
      data: { planId: plan.id },
    });
  }

  return { ...rec, organizationId: body.organizationId };
}

describe("recruiter talents W05 freemium", () => {
  const emails: string[] = [];

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
    await prisma.$disconnect();
  });

  it("matrice freemium : 5 vues OK, 6e QUOTA_EXCEEDED, re-ouverture gratuite, filtre avancé PLAN_REQUIRED", async () => {
    const recruiter = await createRecruiter("disc", "RECRUITER_DISCOVERY");
    emails.push(recruiter.email);

    const candidates = [];
    for (let i = 0; i < 6; i++) {
      const c = await createSearchableCandidate(`tal${i}`);
      emails.push(c.email);
      candidates.push(c);
    }

    const entitlementsRes = await getEntitlements(
      new Request("http://localhost/api/v1/recruiter/entitlements", {
        headers: authHeaders(recruiter.token),
      }),
    );
    expect(entitlementsRes.status).toBe(200);
    const entitlements = (await entitlementsRes.json()) as {
      planCode: string;
      quotas: Record<string, { limit: number; used: number; remaining: number | null }>;
      features: Record<string, boolean>;
    };
    expect(entitlements.planCode).toBe("RECRUITER_DISCOVERY");
    expect(entitlements.quotas.PROFILE_VIEWS_PER_MONTH?.limit).toBe(5);
    expect(entitlements.features.ADVANCED_FILTERS).toBe(false);

    for (let i = 0; i < 5; i++) {
      const candidate = candidates[i];
      if (!candidate) throw new Error("missing candidate");
      const res = await getTalent(
        new Request(`http://localhost/api/v1/recruiter/talents/${candidate.profileId}`, {
          headers: authHeaders(recruiter.token),
        }),
        { params: Promise.resolve({ candidateId: candidate.profileId }) },
      );
      expect(res.status).toBe(200);
      const json = await res.json();
      assertNoEmailOrPhone(json);
      expect(json.talent.level).toBe("LIMITED");
    }

    // Re-ouvrir la 1re fiche : pas de décompte
    const first = candidates[0];
    if (!first) throw new Error("missing");
    const reopen = await getTalent(
      new Request(`http://localhost/api/v1/recruiter/talents/${first.profileId}`, {
        headers: authHeaders(recruiter.token),
      }),
      { params: Promise.resolve({ candidateId: first.profileId }) },
    );
    expect(reopen.status).toBe(200);

    const sixth = candidates[5];
    if (!sixth) throw new Error("missing");
    const blocked = await getTalent(
      new Request(`http://localhost/api/v1/recruiter/talents/${sixth.profileId}`, {
        headers: authHeaders(recruiter.token),
      }),
      { params: Promise.resolve({ candidateId: sixth.profileId }) },
    );
    expect(blocked.status).toBe(402);
    const err = (await blocked.json()) as {
      error: { code: string; details?: { quotaKey?: string } };
    };
    expect(err.error.code).toBe("QUOTA_EXCEEDED");
    expect(err.error.details?.quotaKey).toBe("PROFILE_VIEWS_PER_MONTH");

    // Filtre avancé
    const searchAdvanced = await searchTalents(
      new Request(`http://localhost/api/v1/recruiter/talents/search?experienceRange=5-10`, {
        headers: authHeaders(recruiter.token),
      }),
    );
    expect(searchAdvanced.status).toBe(402);
    const advErr = (await searchAdvanced.json()) as {
      error: { code: string; details?: { feature?: string } };
    };
    expect(advErr.error.code).toBe("PLAN_REQUIRED");
    expect(advErr.error.details?.feature).toBe("ADVANCED_FILTERS");

    // Recherche basique + truncation flag (total réel)
    const search = await searchTalents(
      new Request(`http://localhost/api/v1/recruiter/talents/search?limit=20`, {
        headers: authHeaders(recruiter.token),
      }),
    );
    expect(search.status).toBe(200);
    const searchBody = (await search.json()) as {
      items: unknown[];
      total: number;
      truncated: boolean;
    };
    assertNoEmailOrPhone(searchBody);
    expect(searchBody.items.length).toBeLessThanOrEqual(20);
    // truncated si plus de 20 profils visibles en base (seed + tests)
    if (searchBody.total > 20) {
      expect(searchBody.truncated).toBe(true);
      expect(searchBody.items.length).toBeLessThanOrEqual(20);
    }
  }, 60_000);

  it("organisation PME : FULL + CV si PREMIUM_RECRUITERS, refusé si HIDDEN", async () => {
    const recruiter = await createRecruiter("sme", "RECRUITER_SME");
    emails.push(recruiter.email);

    const candidate = await createSearchableCandidate("sme-tal");
    emails.push(candidate.email);

    // CV document
    await prisma.candidateDocument.create({
      data: {
        candidateId: candidate.profileId,
        kind: "CV",
        storageKey: `cv/${candidate.userId}/${randomUUID()}.pdf`,
        fileName: "cv.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        isCurrent: true,
      },
    });

    const profileRes = await getTalent(
      new Request(`http://localhost/api/v1/recruiter/talents/${candidate.profileId}`, {
        headers: authHeaders(recruiter.token),
      }),
      { params: Promise.resolve({ candidateId: candidate.profileId }) },
    );
    expect(profileRes.status).toBe(200);
    const profile = (await profileRes.json()) as {
      talent: { level: string; hasCv: boolean };
      actions: { canDownloadCv: boolean };
    };
    assertNoEmailOrPhone(profile);
    expect(profile.talent.level).toBe("FULL");
    expect(profile.actions.canDownloadCv).toBe(true);

    // HIDDEN
    await prisma.candidateProfile.update({
      where: { id: candidate.profileId },
      data: { cvVisibility: "HIDDEN" },
    });
    const cvHidden = await getTalentCv(
      new Request(`http://localhost/api/v1/recruiter/talents/${candidate.profileId}/cv`, {
        headers: authHeaders(recruiter.token),
      }),
      { params: Promise.resolve({ candidateId: candidate.profileId }) },
    );
    expect(cvHidden.status).toBe(403);
  });

  it("candidat ayant bloqué l'organisation → absent recherche + fiche 404", async () => {
    const recruiter = await createRecruiter("block-r", "RECRUITER_SME");
    emails.push(recruiter.email);
    const candidate = await createSearchableCandidate("block-c");
    emails.push(candidate.email);

    await prisma.block.create({
      data: {
        candidateId: candidate.profileId,
        organizationId: recruiter.organizationId,
      },
    });

    const search = await searchTalents(
      new Request(
        `http://localhost/api/v1/recruiter/talents/search?q=${encodeURIComponent("Ingénieure data")}`,
        { headers: authHeaders(recruiter.token) },
      ),
    );
    expect(search.status).toBe(200);
    const body = (await search.json()) as { items: Array<{ id: string }> };
    expect(body.items.some((i) => i.id === candidate.profileId)).toBe(false);

    const profile = await getTalent(
      new Request(`http://localhost/api/v1/recruiter/talents/${candidate.profileId}`, {
        headers: authHeaders(recruiter.token),
      }),
      { params: Promise.resolve({ candidateId: candidate.profileId }) },
    );
    expect(profile.status).toBe(404);
  });

  it("concurrence : 10 ouvertures avec 1 vue restante → une seule réussit", async () => {
    const recruiter = await createRecruiter("conc", "RECRUITER_DISCOVERY");
    emails.push(recruiter.email);

    const periodKey = currentPeriodKey();
    await prisma.usageCounter.create({
      data: {
        subjectType: "ORGANIZATION",
        subjectId: recruiter.organizationId,
        quotaKey: "PROFILE_VIEWS_PER_MONTH",
        periodKey,
        count: 4,
      },
    });

    const candidates = [];
    for (let i = 0; i < 10; i++) {
      const c = await createSearchableCandidate(`conc${i}`);
      emails.push(c.email);
      candidates.push(c);
    }

    const results = await Promise.all(
      candidates.map((c) =>
        getTalent(
          new Request(`http://localhost/api/v1/recruiter/talents/${c.profileId}`, {
            headers: authHeaders(recruiter.token),
          }),
          { params: Promise.resolve({ candidateId: c.profileId }) },
        ),
      ),
    );

    const statuses = results.map((r) => r.status);
    const ok = statuses.filter((s) => s === 200).length;
    const exceeded = statuses.filter((s) => s === 402).length;
    expect(ok).toBe(1);
    expect(exceeded).toBe(9);
  }, 60_000);
});
