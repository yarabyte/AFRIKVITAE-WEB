import "dotenv/config";

import { randomUUID } from "node:crypto";

import Anthropic from "@anthropic-ai/sdk";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as analyzeCv } from "@/app/api/v1/candidate/cv/analyze/route";
import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import type { CvAnalysisResponse } from "@/schemas/cv-analysis";
import type { CvExtraction } from "@/server/ai/cv-extractor";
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
  readObjectBytes: vi.fn(),
}));

vi.mock("@/server/ai/anthropic", () => ({
  getAnthropicClient: () => (mocks.configured ? { messages: { parse: mocks.parse } } : null),
}));

vi.mock("@/server/storage", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readObjectBytes: mocks.readObjectBytes,
}));

const EXTRACTION: CvExtraction = {
  isResume: true,
  firstName: "Amina",
  lastName: "Nguema",
  headline: "Ingénieure logiciel",
  summary: "Dix ans de projets. Contact : amina@example.com, +237 650 11 22 33.",
  yearsExperience: 10.6,
  primaryDomainCode: "03",
  countryIso2: "cm",
  city: "DOUALA",
  skills: ["Compétence Libre XYZ", "compétence libre xyz", "C++", "C#"],
  languages: [
    { code: "fr", level: "NATIVE" },
    { code: "en", level: "UNKNOWN" },
    { code: "xx", level: "FLUENT" },
  ],
  experiences: [
    {
      title: "Lead Dev",
      company: "Acme",
      location: "Douala, Cameroun",
      description: "Équipe de 5.\nBudget de 650 000 000 FCFA.",
      start: "2020-03",
      end: "2024-01",
      isCurrent: true,
    },
    {
      title: "Dev",
      company: "",
      location: "",
      description: "",
      start: "2016",
      end: "inconnue",
      isCurrent: false,
    },
    {
      title: "",
      company: "",
      location: "Yaoundé",
      description: "",
      start: "",
      end: "",
      isCurrent: false,
    },
  ],
  educations: [{ school: "ENSPY", degree: "Master", field: "", start: "", end: "2015" }],
  certifications: [{ name: "AWS SAA", issuer: "Amazon", issuedOn: "2024-02", expiresOn: "" }],
};

function answer(extraction: CvExtraction | null, stop_reason = "end_turn") {
  return { stop_reason, parsed_output: extraction };
}

function badRequest(message: string) {
  return new Anthropic.BadRequestError(400, undefined, message, new Headers());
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
  return signIn.token;
}

async function createCandidate(withCv = true) {
  const token = await createUser("cv-ai", "CANDIDATE");
  const domain = await prisma.domain.findFirstOrThrow({ where: { code: "01" } });
  const res = await postOnboardingRole(
    new Request("http://localhost/api/v1/onboarding/role", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ role: "CANDIDATE", primaryDomainId: domain.id }),
    }),
  );
  const { candidateProfileId } = (await res.json()) as { candidateProfileId: string };
  if (!withCv) return { token, profileId: candidateProfileId, cvId: "" };
  const cv = await prisma.candidateDocument.create({
    data: {
      candidateId: candidateProfileId,
      kind: "CV",
      storageKey: `cv/test/${randomUUID()}.pdf`,
      fileName: "cv.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1200,
      isCurrent: true,
    },
  });
  return { token, profileId: candidateProfileId, cvId: cv.id };
}

function analyze(token: string, body: unknown = { consent: true }) {
  return analyzeCv(
    new Request("http://localhost/api/v1/candidate/cv/analyze", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    }),
  );
}

async function snapshot(profileId: string) {
  return prisma.candidateProfile.findUniqueOrThrow({
    where: { id: profileId },
    include: { skills: true, experiences: true, educations: true, certifications: true },
  });
}

describe("analyse du CV par IA", () => {
  beforeEach(() => {
    mocks.configured = true;
    mocks.parse.mockReset().mockResolvedValue(answer(EXTRACTION));
    mocks.readObjectBytes.mockReset().mockResolvedValue(Buffer.from("%PDF-1.4"));
  });

  afterEach(() => {
    delete process.env.FORCE_RATE_LIMIT;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
  });

  it("rattache aux référentiels, retire les coordonnées et ne modifie pas le profil", async () => {
    const { token, profileId, cvId } = await createCandidate();
    const skill = await prisma.skill.findFirstOrThrow({ where: { isApproved: true } });
    mocks.parse.mockResolvedValue(
      answer({ ...EXTRACTION, skills: [skill.nameFr.toUpperCase(), ...EXTRACTION.skills] }),
    );
    const before = await snapshot(profileId);

    const res = await analyze(token);
    expect(res.status).toBe(200);
    const body = (await res.json()) as CvAnalysisResponse;
    expect(body.status).toBe("READY");
    const suggestions = body.suggestions;
    if (!suggestions) throw new Error("suggestions missing");

    const domain = await prisma.domain.findFirstOrThrow({ where: { code: "03" } });
    const cameroon = await prisma.country.findFirstOrThrow({ where: { iso2: "CM" } });
    const douala = await prisma.city.findFirstOrThrow({
      where: { countryId: cameroon.id, nameFr: "Douala" },
    });
    expect(suggestions).toMatchObject({
      primaryDomainId: domain.id,
      countryId: cameroon.id,
      cityId: douala.id,
      yearsExperience: 10,
    });
    expect(suggestions.summary).toContain("Dix ans de projets");
    expect(suggestions.summary).not.toMatch(/@|650/);

    expect(suggestions.skills[0]).toEqual({ skillId: skill.id, name: skill.nameFr });
    expect(suggestions.skills.slice(1).map((s) => s.name)).toEqual([
      "Compétence Libre XYZ",
      "C++",
      "C#",
    ]);
    expect(suggestions.languages.map((l) => l.level)).toEqual(["NATIVE", null]);

    expect(suggestions.experiences).toHaveLength(2);
    expect(suggestions.experiences[0]).toMatchObject({
      startMonth: "2020-03",
      endMonth: null,
      isCurrent: true,
    });
    expect(suggestions.experiences[0]?.description).toBe(
      "Équipe de 5.\nBudget de 650 000 000 FCFA.",
    );
    expect(suggestions.experiences[1]).toMatchObject({ startMonth: "2016", endMonth: null });
    expect(suggestions.certifications[0]).toMatchObject({ issuedOn: "2024-02", expiresOn: null });

    expect(await snapshot(profileId)).toEqual(before);

    const logs = await prisma.auditLog.findMany({
      where: { entityId: cvId },
      orderBy: { createdAt: "asc" },
    });
    expect(logs.map((l) => l.action)).toEqual(["CV_AI_CONSENT_GIVEN", "CV_ANALYZED"]);
    expect(JSON.stringify(logs)).not.toContain("Acme");
  });

  it("n'envoie rien sans accord explicite", async () => {
    const { token } = await createCandidate();
    expect((await analyze(token, {})).status).toBe(422);
    expect((await analyze(token, { consent: false })).status).toBe(422);
    expect(mocks.parse).not.toHaveBeenCalled();
  });

  it("répond UNAVAILABLE sans clé API, sans lire le fichier", async () => {
    const { token } = await createCandidate();
    mocks.configured = false;
    const res = await analyze(token);
    expect(await res.json()).toEqual({ status: "UNAVAILABLE", suggestions: null });
    expect(mocks.readObjectBytes).not.toHaveBeenCalled();
  });

  it.each([
    [
      "PDF protégé",
      () => Promise.reject(badRequest("The PDF is password protected")),
      "UNREADABLE",
    ],
    ["refus du modèle", () => Promise.resolve(answer(null, "refusal")), "UNREADABLE"],
    [
      "document autre qu'un CV",
      () => Promise.resolve(answer({ ...EXTRACTION, isResume: false })),
      "UNREADABLE",
    ],
    ["crédit épuisé", () => Promise.reject(badRequest("credit balance is too low")), "UNAVAILABLE"],
    ["délai dépassé", () => Promise.reject(new Anthropic.APIUserAbortError()), "UNAVAILABLE"],
    ["sortie invalide", () => Promise.reject(new Error("Failed to parse")), "UNAVAILABLE"],
  ])("%s → repli sans erreur HTTP", async (_label, respond, status) => {
    const { token } = await createCandidate();
    mocks.parse.mockImplementation(respond);
    const res = await analyze(token);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status, suggestions: null });
  });

  it("refuse un recruteur et un candidat sans CV", async () => {
    expect((await analyze(await createUser("cv-ai-rec", "RECRUITER"))).status).toBe(403);
    const { token } = await createCandidate(false);
    expect((await analyze(token)).status).toBe(404);
    expect(mocks.parse).not.toHaveBeenCalled();
  });

  it("limite à 5 analyses par heure et par candidat", async () => {
    const { token } = await createCandidate();
    process.env.FORCE_RATE_LIMIT = "1";
    for (let i = 0; i < 5; i += 1) expect((await analyze(token)).status).toBe(200);
    expect((await analyze(token)).status).toBe(429);
  });
});
