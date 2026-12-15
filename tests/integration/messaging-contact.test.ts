import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import { POST as createContactRequest } from "@/app/api/v1/recruiter/contact-requests/route";
import { GET as listContactRequests } from "@/app/api/v1/candidate/contact-requests/route";
import { POST as acceptContact } from "@/app/api/v1/candidate/contact-requests/[id]/accept/route";
import { POST as blockContact } from "@/app/api/v1/candidate/contact-requests/[id]/block/route";
import { GET as searchTalents } from "@/app/api/v1/recruiter/talents/search/route";
import { GET as listConversations } from "@/app/api/v1/conversations/route";
import {
  GET as listMessages,
  POST as sendMessage,
} from "@/app/api/v1/conversations/[id]/messages/route";
import { POST as createReport } from "@/app/api/v1/reports/route";
import { isValidDeepLink } from "@/lib/deep-link";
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
  await prisma.offer.deleteMany({ where: { createdById: user.id } });
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    select: { organizationId: true },
  });
  for (const m of memberships) {
    await prisma.offer.deleteMany({ where: { organizationId: m.organizationId } });
    await prisma.organization.delete({ where: { id: m.organizationId } }).catch(() => undefined);
  }
  await prisma.user.delete({ where: { id: user.id } }).catch(() => undefined);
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
      name: role === "CANDIDATE" ? "Cand Msg" : "Rec Msg",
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

async function createSearchableCandidate(prefix: string) {
  const domain = await prisma.domain.findFirstOrThrow({ where: { code: "01", isActive: true } });
  const country = await prisma.country.findFirstOrThrow({ where: { iso2: "CM" } });
  const city = await prisma.city.findFirstOrThrow({ where: { countryId: country.id } });

  const cand = await signUpVerified("CANDIDATE", prefix);
  const onboard = await postOnboardingRole(
    new Request("http://localhost/api/v1/onboarding/role", {
      method: "POST",
      headers: authHeaders(cand.token),
      body: JSON.stringify({ role: "CANDIDATE", primaryDomainId: domain.id }),
    }),
  );
  expect(onboard.status).toBe(200);

  const profile = await prisma.candidateProfile.update({
    where: { userId: cand.userId },
    data: {
      firstName: "Amina",
      lastName: prefix.slice(0, 20),
      headline: "Ingénieure data",
      summary: "Profil de test messagerie AFRIKVITAE pour sollicitations.",
      yearsExperience: 5,
      countryId: country.id,
      cityId: city.id,
      availability: "IMMEDIATE",
      isActive: true,
      isSearchable: true,
      moderationStatus: "APPROVED",
      cvVisibility: "ON_ACCEPTED_CONTACT",
      publishedAt: new Date(),
      completeness: 80,
    },
  });

  await prisma.$executeRaw`SELECT refresh_candidate_search_document(${profile.id})`;

  return {
    ...cand,
    profileId: profile.id,
    domainId: domain.id,
  };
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

  await prisma.organization.update({
    where: { id: body.organizationId },
    data: { verificationStatus: "VERIFIED" },
  });

  return { ...rec, organizationId: body.organizationId };
}

describe("messaging & contact W07", () => {
  const emails: string[] = [];

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
    await prisma.$disconnect();
  });

  it("Discovery 402, PME OK + 409, messaging gates, block, deepLinks", async () => {
    const candidate = await createSearchableCandidate("msg-c");
    emails.push(candidate.email);

    const discovery = await createRecruiter("msg-disc", "RECRUITER_DISCOVERY");
    emails.push(discovery.email);

    const contactMessage =
      "Bonjour Amina, votre parcours data nous intéresse pour un projet à Douala. Seriez-vous disponible pour en discuter ?";

    const discoveryRes = await createContactRequest(
      new Request("http://localhost/api/v1/recruiter/contact-requests", {
        method: "POST",
        headers: authHeaders(discovery.token),
        body: JSON.stringify({
          candidateId: candidate.profileId,
          message: contactMessage,
        }),
      }),
    );
    expect(discoveryRes.status).toBe(402);
    const discoveryBody = (await discoveryRes.json()) as { error: { code: string } };
    expect(discoveryBody.error.code).toBe("PLAN_REQUIRED");

    const sme = await createRecruiter("msg-sme", "RECRUITER_SME");
    emails.push(sme.email);

    const okRes = await createContactRequest(
      new Request("http://localhost/api/v1/recruiter/contact-requests", {
        method: "POST",
        headers: authHeaders(sme.token),
        body: JSON.stringify({
          candidateId: candidate.profileId,
          message: contactMessage,
        }),
      }),
    );
    expect(okRes.status).toBe(201);
    const created = (await okRes.json()) as { id: string; status: string };
    expect(created.status).toBe("PENDING");

    const dupRes = await createContactRequest(
      new Request("http://localhost/api/v1/recruiter/contact-requests", {
        method: "POST",
        headers: authHeaders(sme.token),
        body: JSON.stringify({
          candidateId: candidate.profileId,
          message: contactMessage,
        }),
      }),
    );
    expect(dupRes.status).toBe(409);

    const listRes = await listContactRequests(
      new Request("http://localhost/api/v1/candidate/contact-requests?status=PENDING", {
        headers: authHeaders(candidate.token),
      }),
    );
    expect(listRes.status).toBe(200);
    const list = (await listRes.json()) as {
      pendingCount: number;
      items: Array<{ id: string; organizationName: string }>;
    };
    expect(list.pendingCount).toBeGreaterThanOrEqual(1);
    expect(list.items.some((i) => i.id === created.id)).toBe(true);

    const notif = await prisma.notification.findFirst({
      where: { userId: candidate.userId, type: "NEW_CONTACT_REQUEST" },
      orderBy: { createdAt: "desc" },
    });
    expect(notif).toBeTruthy();
    if (!notif) throw new Error("missing contact notif");
    const notifData = notif.data as { deepLink?: string };
    expect(isValidDeepLink(notifData.deepLink)).toBe(true);

    const fakeConvRes = await sendMessage(
      new Request("http://localhost/api/v1/conversations/does-not-exist/messages", {
        method: "POST",
        headers: authHeaders(sme.token),
        body: JSON.stringify({ body: "Hello avant acceptation" }),
      }),
      { params: Promise.resolve({ id: "does-not-exist" }) },
    );
    expect(fakeConvRes.status).toBe(404);

    const acceptRes = await acceptContact(
      new Request(`http://localhost/api/v1/candidate/contact-requests/${created.id}/accept`, {
        method: "POST",
        headers: authHeaders(candidate.token),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(acceptRes.status).toBe(200);
    const accepted = (await acceptRes.json()) as {
      status: string;
      conversationId: string;
    };
    expect(accepted.status).toBe("ACCEPTED");
    expect(accepted.conversationId).toBeTruthy();

    const convId = accepted.conversationId;

    const sendRec = await sendMessage(
      new Request(`http://localhost/api/v1/conversations/${convId}/messages`, {
        method: "POST",
        headers: authHeaders(sme.token),
        body: JSON.stringify({
          body: "Parfait, mon e-mail est recruteur@exemple.cm pour la suite.",
        }),
      }),
      { params: Promise.resolve({ id: convId }) },
    );
    expect(sendRec.status).toBe(201);
    const sendRecBody = (await sendRec.json()) as {
      warnings?: string[];
      message: { id: string };
    };
    expect(sendRecBody.warnings).toContain("CONTACT_INFO_DETECTED");

    const sendCand = await sendMessage(
      new Request(`http://localhost/api/v1/conversations/${convId}/messages`, {
        method: "POST",
        headers: authHeaders(candidate.token),
        body: JSON.stringify({ body: "Merci, je suis disponible mardi prochain." }),
      }),
      { params: Promise.resolve({ id: convId }) },
    );
    expect(sendCand.status).toBe(201);

    const outsider = await createRecruiter("msg-out", "RECRUITER_SME");
    emails.push(outsider.email);
    const thirdRes = await listMessages(
      new Request(`http://localhost/api/v1/conversations/${convId}/messages`, {
        headers: authHeaders(outsider.token),
      }),
      { params: Promise.resolve({ id: convId }) },
    );
    expect(thirdRes.status).toBe(404);

    const convList = await listConversations(
      new Request("http://localhost/api/v1/conversations", {
        headers: authHeaders(candidate.token),
      }),
    );
    expect(convList.status).toBe(200);
    const convs = (await convList.json()) as { items: Array<{ id: string }> };
    expect(convs.items.some((c) => c.id === convId)).toBe(true);

    const msgNotif = await prisma.notification.findFirst({
      where: { userId: candidate.userId, type: "NEW_MESSAGE" },
      orderBy: { createdAt: "desc" },
    });
    expect(msgNotif).toBeTruthy();
    if (!msgNotif) throw new Error("missing message notif");
    expect(isValidDeepLink((msgNotif.data as { deepLink?: string }).deepLink)).toBe(true);

    const sme2 = await createRecruiter("msg-sme2", "RECRUITER_SME");
    emails.push(sme2.email);
    const cr2Res = await createContactRequest(
      new Request("http://localhost/api/v1/recruiter/contact-requests", {
        method: "POST",
        headers: authHeaders(sme2.token),
        body: JSON.stringify({
          candidateId: candidate.profileId,
          message: contactMessage,
        }),
      }),
    );
    expect(cr2Res.status).toBe(201);
    const cr2 = (await cr2Res.json()) as { id: string };

    const blockRes = await blockContact(
      new Request(`http://localhost/api/v1/candidate/contact-requests/${cr2.id}/block`, {
        method: "POST",
        headers: authHeaders(candidate.token),
      }),
      { params: Promise.resolve({ id: cr2.id }) },
    );
    expect(blockRes.status).toBe(200);

    const searchRes = await searchTalents(
      new Request(
        `http://localhost/api/v1/recruiter/talents/search?q=Amina&domainId=${candidate.domainId}`,
        { headers: authHeaders(sme2.token) },
      ),
    );
    expect(searchRes.status).toBe(200);
    const searchBody = (await searchRes.json()) as {
      items: Array<{ id: string }>;
    };
    expect(searchBody.items.some((i) => i.id === candidate.profileId)).toBe(false);

    const reportRes = await createReport(
      new Request("http://localhost/api/v1/reports", {
        method: "POST",
        headers: authHeaders(candidate.token),
        body: JSON.stringify({
          targetType: "ORGANIZATION",
          targetId: sme.organizationId,
          reason: "SPAM",
          details: "Messages non sollicités répétés.",
        }),
      }),
    );
    expect(reportRes.status).toBe(201);
    const report = (await reportRes.json()) as { id: string; status: string };
    expect(report.status).toBe("OPEN");
  }, 45_000);
});
