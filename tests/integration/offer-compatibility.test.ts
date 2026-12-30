import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import { POST as analyzeCompatibility } from "@/app/api/v1/offers/[id]/compatibility/route";
import type { OfferCompatibilityResponse } from "@/schemas/offer-compatibility";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import {
  clearCapturedMails,
  extractOtpFromMail,
  getCapturedMails,
} from "@/server/notifications/captured-mails";

const mocks = vi.hoisted(() => ({
  parse: vi.fn(),
  configured: true,
}));

vi.mock("@/server/ai/anthropic", () => ({
  getAnthropicClient: () => (mocks.configured ? { messages: { parse: mocks.parse } } : null),
}));

const MODEL_OUTPUT = {
  score: 82,
  verdict: "RECOMMENDED" as "RECOMMENDED" | "POSSIBLE" | "NOT_RECOMMENDED",
  summary: "Le profil correspond au poste de direction technique.",
  strengths: ["Expérience alignée", "Domaine identique"],
  gaps: ["Anglais à confirmer"],
};

function answer(output: typeof MODEL_OUTPUT | null, stop_reason = "end_turn") {
  return { stop_reason, parsed_output: output };
}

const emails: string[] = [];

async function createUser(prefix: string, role: "CANDIDATE" | "RECRUITER") {
  const email = `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
  const password = "Secret123";
  emails.push(email);
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: { email, password, name: "Amina Nguema", intendedRole: role } as never,
  });
  const mail = getCapturedMails({ to: email, subjectIncludes: "vérification" })[0];
  const otp = mail ? extractOtpFromMail(mail) : null;
  if (!otp) throw new Error("OTP missing");
  await auth.api.verifyEmailOTP({ body: { email, otp } });
  const signIn = await auth.api.signInEmail({ body: { email, password } });
  if (!signIn.token) throw new Error("token missing");
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return { token: signIn.token, userId: user.id, email };
}

async function createCandidate() {
  const user = await createUser("offer-ai", "CANDIDATE");
  const domain = await prisma.domain.findFirstOrThrow({ where: { code: "01" } });
  const res = await postOnboardingRole(
    new Request("http://localhost/api/v1/onboarding/role", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ role: "CANDIDATE", primaryDomainId: domain.id }),
    }),
  );
  const { candidateProfileId } = (await res.json()) as { candidateProfileId: string };
  await prisma.candidateProfile.update({
    where: { id: candidateProfileId },
    data: {
      headline: "Directrice technique",
      summary: "Pilotage d'équipes. Contact : amina.secret@example.com, +237 650 11 22 33.",
      yearsExperience: 8,
    },
  });
  return { ...user, profileId: candidateProfileId };
}

async function createPublishedOffer(status: "PUBLISHED" | "DRAFT" = "PUBLISHED") {
  const recruiter = await createUser("offer-ai-rec", "RECRUITER");
  const onboard = await postOnboardingRole(
    new Request("http://localhost/api/v1/onboarding/role", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${recruiter.token}` },
      body: JSON.stringify({
        role: "RECRUITER",
        organizationName: `Org ${randomUUID().slice(0, 6)}`,
      }),
    }),
  );
  const { organizationId } = (await onboard.json()) as { organizationId: string };
  const domain = await prisma.domain.findFirstOrThrow({ where: { code: "01" } });
  const offer = await prisma.offer.create({
    data: {
      organizationId,
      createdById: recruiter.userId,
      title: "Directeur technique",
      description: "Piloter l'équipe. Écrire à rh@recruteur.example ou +237 699 00 11 22.",
      opportunityType: "EMPLOYMENT",
      domainId: domain.id,
      experienceMin: 5,
      experienceMax: 12,
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      diffusionMode: "PUBLIC_TARGETED",
    },
  });
  return { offerId: offer.id, recruiterToken: recruiter.token };
}

function analyze(token: string | null, offerId: string, body: unknown = {}) {
  return analyzeCompatibility(
    new Request(`http://localhost/api/v1/offers/${offerId}/compatibility`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: offerId }) },
  );
}

async function cleanup() {
  const users = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);
  await prisma.offer.deleteMany({ where: { createdById: { in: userIds } } });
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: { in: userIds } },
    select: { organizationId: true },
  });
  for (const membership of memberships) {
    await prisma.offer.deleteMany({ where: { organizationId: membership.organizationId } });
    await prisma.organization
      .delete({ where: { id: membership.organizationId } })
      .catch(() => undefined);
  }
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
}

describe("compatibilité offre par IA", () => {
  beforeEach(() => {
    mocks.configured = true;
    mocks.parse.mockReset().mockResolvedValue(answer(MODEL_OUTPUT));
  });

  afterEach(() => {
    delete process.env.FORCE_RATE_LIMIT;
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("n'envoie rien sans accord et n'inclut aucune coordonnée", async () => {
    const candidate = await createCandidate();
    const { offerId } = await createPublishedOffer();

    const denied = await analyze(candidate.token, offerId, {});
    expect(denied.status).toBe(200);
    expect(await denied.json()).toMatchObject({ status: "CONSENT_REQUIRED", score: null });
    expect(mocks.parse).not.toHaveBeenCalled();

    const res = await analyze(candidate.token, offerId, { consent: true });
    expect(res.status).toBe(200);
    const body = (await res.json()) as OfferCompatibilityResponse;
    expect(body).toMatchObject({
      status: "READY",
      score: 82,
      verdict: "RECOMMENDED",
    });

    const prompt = JSON.stringify(mocks.parse.mock.calls[0]?.[0]);
    expect(prompt).not.toContain(candidate.email);
    expect(prompt).not.toContain("amina.secret@example.com");
    expect(prompt).not.toContain("650 11 22 33");
    expect(prompt).not.toContain("rh@recruteur.example");
    expect(prompt).not.toContain("699 00 11 22");
    expect(prompt).not.toContain("Amina");
    expect(prompt).toContain("Directeur technique");

    const profile = await prisma.candidateProfile.findUniqueOrThrow({
      where: { id: candidate.profileId },
    });
    expect(profile.offerAiConsentAt).toBeTruthy();
  });

  it("réutilise le cache puis recalcule si le profil change", async () => {
    const candidate = await createCandidate();
    const { offerId } = await createPublishedOffer();
    expect((await analyze(candidate.token, offerId, { consent: true })).status).toBe(200);
    expect(mocks.parse).toHaveBeenCalledTimes(1);

    const cached = await analyze(candidate.token, offerId, {});
    expect(await cached.json()).toMatchObject({ status: "READY", score: 82 });
    expect(mocks.parse).toHaveBeenCalledTimes(1);

    await prisma.candidateProfile.update({
      where: { id: candidate.profileId },
      data: { headline: "Architecte cloud" },
    });
    mocks.parse.mockResolvedValue(
      answer({ ...MODEL_OUTPUT, score: 41, verdict: "POSSIBLE", summary: "Écart de métier." }),
    );
    const refreshed = await analyze(candidate.token, offerId, {});
    expect(await refreshed.json()).toMatchObject({
      status: "READY",
      score: 41,
      verdict: "POSSIBLE",
    });
    expect(mocks.parse).toHaveBeenCalledTimes(2);
  });

  it("répond UNAVAILABLE sans clé, après avoir enregistré l'accord", async () => {
    const candidate = await createCandidate();
    const { offerId } = await createPublishedOffer();
    mocks.configured = false;
    const res = await analyze(candidate.token, offerId, { consent: true });
    expect(await res.json()).toMatchObject({ status: "UNAVAILABLE", score: null });
    expect(mocks.parse).not.toHaveBeenCalled();

    const again = await analyze(candidate.token, offerId, {});
    expect(await again.json()).toMatchObject({ status: "UNAVAILABLE" });
  });

  it("refuse un visiteur, un recruteur et une offre non publiée", async () => {
    const candidate = await createCandidate();
    const published = await createPublishedOffer();
    const draft = await createPublishedOffer("DRAFT");

    expect((await analyze(null, published.offerId, { consent: true })).status).toBe(401);
    expect(
      (await analyze(published.recruiterToken, published.offerId, { consent: true })).status,
    ).toBe(403);
    expect((await analyze(candidate.token, draft.offerId, { consent: true })).status).toBe(404);
    expect(mocks.parse).not.toHaveBeenCalled();
  });

  it("limite à 20 analyses par heure et par candidat", async () => {
    const candidate = await createCandidate();
    const { offerId } = await createPublishedOffer();
    process.env.FORCE_RATE_LIMIT = "1";
    expect((await analyze(candidate.token, offerId, { consent: true })).status).toBe(200);
    for (let i = 0; i < 19; i += 1) {
      expect((await analyze(candidate.token, offerId, {})).status).toBe(200);
    }
    expect((await analyze(candidate.token, offerId, {})).status).toBe(429);
  });
});
