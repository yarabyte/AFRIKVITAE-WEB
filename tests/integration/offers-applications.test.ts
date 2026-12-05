import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import { POST as createOffer } from "@/app/api/v1/recruiter/offers/route";
import { POST as publishOffer } from "@/app/api/v1/recruiter/offers/[id]/publish/route";
import { POST as suspendOffer } from "@/app/api/v1/recruiter/offers/[id]/suspend/route";
import { GET as getCandidateOffers } from "@/app/api/v1/candidate/offers/route";
import { GET as getPublicOffers } from "@/app/api/v1/public/offers/route";
import { GET as getOffer } from "@/app/api/v1/offers/[id]/route";
import { POST as applyOffer } from "@/app/api/v1/offers/[id]/apply/route";
import { GET as getApplication } from "@/app/api/v1/candidate/applications/[id]/route";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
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
  // Offer.createdById est Restrict : supprimer les offres créées avant l'utilisateur
  await prisma.offer.deleteMany({ where: { createdById: user.id } });
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    select: { organizationId: true },
  });
  for (const m of memberships) {
    await prisma.offer.deleteMany({ where: { organizationId: m.organizationId } });
    await prisma.organization.delete({ where: { id: m.organizationId } }).catch(() => undefined);
  }
  await prisma.user.delete({ where: { id: user.id } });
}

function authHeaders(token: string): HeadersInit {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

async function signUpVerified(role: "CANDIDATE" | "RECRUITER", prefix: string) {
  const email = uniqueEmail(prefix);
  const password = "Secret123";
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: role === "CANDIDATE" ? "Cand Offers" : "Rec Offers",
      intendedRole: role,
    } as never,
  });
  const mail = getCapturedMails({ to: email, subjectIncludes: "vérification" })[0];
  if (!mail) throw new Error("OTP missing");
  const otp = extractOtpFromMail(mail);
  if (!otp) throw new Error("OTP code missing");
  await auth.api.verifyEmailOTP({ body: { email, otp } });
  const signIn = await auth.api.signInEmail({ body: { email, password } });
  if (!signIn.token) throw new Error("token missing");
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return { email, token: signIn.token, userId: user.id };
}

describe("offers & applications W06", () => {
  const emails: string[] = [];

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
    await prisma.$disconnect();
  });

  it("transitions, confidential invisible, apply duplicate/unpublished, frozen score, no recruiterNote", async () => {
    const domain = await prisma.domain.findFirstOrThrow({
      where: { code: "01", isActive: true },
    });

    // Recruiter SME (verified-like via plan) — force VERIFIED org for auto-publish
    const rec = await signUpVerified("RECRUITER", "off-r");
    emails.push(rec.email);
    const onboardRec = await postOnboardingRole(
      new Request("http://localhost/api/v1/onboarding/role", {
        method: "POST",
        headers: authHeaders(rec.token),
        body: JSON.stringify({ role: "RECRUITER", organizationName: "Org Offers Test" }),
      }),
    );
    expect(onboardRec.status).toBe(200);
    const { organizationId } = (await onboardRec.json()) as { organizationId: string };
    const sme = await prisma.plan.findUniqueOrThrow({ where: { code: "RECRUITER_SME" } });
    await prisma.subscription.updateMany({
      where: { organizationId, status: "ACTIVE" },
      data: { planId: sme.id },
    });
    await prisma.organization.update({
      where: { id: organizationId },
      data: { verificationStatus: "VERIFIED" },
    });

    // Candidate
    const cand = await signUpVerified("CANDIDATE", "off-c");
    emails.push(cand.email);
    const onboardCand = await postOnboardingRole(
      new Request("http://localhost/api/v1/onboarding/role", {
        method: "POST",
        headers: authHeaders(cand.token),
        body: JSON.stringify({ role: "CANDIDATE", primaryDomainId: domain.id }),
      }),
    );
    expect(onboardCand.status).toBe(200);
    const { candidateProfileId } = (await onboardCand.json()) as {
      candidateProfileId: string;
    };
    await prisma.candidateProfile.update({
      where: { id: candidateProfileId },
      data: {
        yearsExperience: 5,
        isActive: true,
        isSearchable: true,
        moderationStatus: "APPROVED",
      },
    });
    await prisma.candidateDocument.create({
      data: {
        candidateId: candidateProfileId,
        kind: "CV",
        storageKey: `cv/${cand.userId}/${randomUUID()}.pdf`,
        fileName: "cv.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1000,
        isCurrent: true,
      },
    });

    // Create + publish public offer
    const createRes = await createOffer(
      new Request("http://localhost/api/v1/recruiter/offers", {
        method: "POST",
        headers: authHeaders(rec.token),
        body: JSON.stringify({
          title: "Directeur technique",
          description: "Piloter l'équipe produit et data au Cameroun.",
          opportunityType: "EMPLOYMENT",
          domainId: domain.id,
          experienceMin: 3,
          experienceMax: 10,
          requiredDocuments: ["CV"],
          diffusionMode: "PUBLIC_TARGETED",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { id: string; status: string };
    expect(created.status).toBe("DRAFT");

    const pubRes = await publishOffer(
      new Request(`http://localhost/api/v1/recruiter/offers/${created.id}/publish`, {
        method: "POST",
        headers: authHeaders(rec.token),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(pubRes.status).toBe(200);
    const published = (await pubRes.json()) as { status: string };
    expect(published.status).toBe("PUBLISHED");

    // Transition interdite : suspend OK puis publish from suspended
    const sus = await suspendOffer(
      new Request(`http://localhost/api/v1/recruiter/offers/${created.id}/suspend`, {
        method: "POST",
        headers: authHeaders(rec.token),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(sus.status).toBe(200);

    // Republier
    const repub = await publishOffer(
      new Request(`http://localhost/api/v1/recruiter/offers/${created.id}/publish`, {
        method: "POST",
        headers: authHeaders(rec.token),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(repub.status).toBe(200);

    // Apply
    const apply1 = await applyOffer(
      new Request(`http://localhost/api/v1/offers/${created.id}/apply`, {
        method: "POST",
        headers: authHeaders(cand.token),
        body: JSON.stringify({ coverMessage: "Motivée." }),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(apply1.status).toBe(201);
    const appBody = (await apply1.json()) as {
      applicationId: string;
      matchScore: number;
    };
    expect(appBody.matchScore).toBeTypeOf("number");
    const frozenScore = appBody.matchScore;

    // Double apply → 409
    const apply2 = await applyOffer(
      new Request(`http://localhost/api/v1/offers/${created.id}/apply`, {
        method: "POST",
        headers: authHeaders(cand.token),
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(apply2.status).toBe(409);

    // Score figé même si profil change
    await prisma.candidateProfile.update({
      where: { id: candidateProfileId },
      data: { yearsExperience: 0, primaryDomainId: null },
    });
    const appRow = await prisma.application.findUniqueOrThrow({
      where: { id: appBody.applicationId },
    });
    expect(appRow.matchScore).toBe(frozenScore);

    // Pas de recruiterNote côté candidat
    await prisma.application.update({
      where: { id: appBody.applicationId },
      data: { recruiterNote: "SECRET_INTERNAL" },
    });
    const detailRes = await getApplication(
      new Request(`http://localhost/api/v1/candidate/applications/${appBody.applicationId}`, {
        headers: authHeaders(cand.token),
      }),
      { params: Promise.resolve({ id: appBody.applicationId }) },
    );
    expect(detailRes.status).toBe(200);
    const detailJson = await detailRes.json();
    expect(JSON.stringify(detailJson)).not.toContain("SECRET_INTERNAL");
    expect(detailJson).not.toHaveProperty("recruiterNote");

    // Offre confidentielle invisible
    const confCreate = await createOffer(
      new Request("http://localhost/api/v1/recruiter/offers", {
        method: "POST",
        headers: authHeaders(rec.token),
        body: JSON.stringify({
          title: "Mission secrète",
          description: "Confidentiel.",
          opportunityType: "MISSION",
          domainId: domain.id,
          diffusionMode: "CONFIDENTIAL",
        }),
      }),
    );
    const conf = (await confCreate.json()) as { id: string };
    await prisma.offer.update({
      where: { id: conf.id },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 86400000),
      },
    });

    const candList = await getCandidateOffers(
      new Request("http://localhost/api/v1/candidate/offers?tab=targeted", {
        headers: authHeaders(cand.token),
      }),
    );
    expect(candList.status).toBe(200);
    const listBody = (await candList.json()) as { items: Array<{ id: string }> };
    expect(listBody.items.some((i) => i.id === conf.id)).toBe(false);

    const publicList = await getPublicOffers(new Request("http://localhost/api/v1/public/offers"));
    expect(publicList.status).toBe(200);
    const pubBody = (await publicList.json()) as { items: Array<{ id: string }> };
    expect(pubBody.items.some((i) => i.id === conf.id)).toBe(false);

    const confDetail = await getOffer(
      new Request(`http://localhost/api/v1/offers/${conf.id}`, {
        headers: authHeaders(cand.token),
      }),
      { params: Promise.resolve({ id: conf.id }) },
    );
    expect(confDetail.status).toBe(404);

    // Candidature sur offre non publiée → 404
    const draftCreate = await createOffer(
      new Request("http://localhost/api/v1/recruiter/offers", {
        method: "POST",
        headers: authHeaders(rec.token),
        body: JSON.stringify({
          title: "Brouillon only",
          description: "Pas encore publiée.",
          opportunityType: "EMPLOYMENT",
          domainId: domain.id,
        }),
      }),
    );
    const draft = (await draftCreate.json()) as { id: string };
    const applyDraft = await applyOffer(
      new Request(`http://localhost/api/v1/offers/${draft.id}/apply`, {
        method: "POST",
        headers: authHeaders(cand.token),
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: draft.id }) },
    );
    expect(applyDraft.status).toBe(404);
  }, 60_000);
});
