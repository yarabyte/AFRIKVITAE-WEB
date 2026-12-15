import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { GET as getEntitlements } from "@/app/api/v1/recruiter/entitlements/route";
import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import {
  clearCapturedMails,
  extractOtpFromMail,
  getCapturedMails,
} from "@/server/notifications/captured-mails";
import { updateAdminPlan } from "@/server/services/admin-plans.service";
import type { Viewer } from "@/server/auth/viewer";

const TEST_TIMEOUT_MS = 45_000;

function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
}

async function cleanupUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    select: { organizationId: true },
  });
  for (const m of memberships) {
    await prisma.organization.delete({ where: { id: m.organizationId } }).catch(() => undefined);
  }
  await prisma.user.delete({ where: { id: user.id } }).catch(() => undefined);
}

async function signUpVerified(role: "CANDIDATE" | "RECRUITER", prefix: string) {
  const email = uniqueEmail(prefix);
  const password = "Secret123";
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: role === "CANDIDATE" ? "Cand Plan" : "Rec Plan",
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

function asViewer(userId: string, role: Viewer["role"]): Viewer {
  return {
    user: {
      id: userId,
      email: "super@test.local",
      name: "Super",
      emailVerified: true,
      image: null,
      role,
      status: "ACTIVE",
      locale: "fr",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    session: {
      id: "sess",
      token: "tok",
      userId,
      expiresAt: new Date(Date.now() + 3600_000),
    },
    role,
  };
}

describe("admin plans / quotas", () => {
  const emails: string[] = [];
  let previousDiscoveryViews: number | null = null;
  let previousSmePrice: number | null = null;

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
    if (previousDiscoveryViews !== null) {
      const discovery = await prisma.plan.findUniqueOrThrow({
        where: { code: "RECRUITER_DISCOVERY" },
      });
      await prisma.planQuota.update({
        where: {
          planId_key: { planId: discovery.id, key: "PROFILE_VIEWS_PER_MONTH" },
        },
        data: { value: previousDiscoveryViews },
      });
    }
    if (previousSmePrice !== null) {
      await prisma.plan.update({
        where: { code: "RECRUITER_SME" },
        data: { priceAmount: previousSmePrice },
      });
    }
  });

  it(
    "modifier PROFILE_VIEWS_PER_MONTH Découverte 5→10 met à jour les entitlements",
    async () => {
      const discovery = await prisma.plan.findUniqueOrThrow({
        where: { code: "RECRUITER_DISCOVERY" },
        include: { quotas: true },
      });
      const viewsQuota = discovery.quotas.find((q) => q.key === "PROFILE_VIEWS_PER_MONTH");
      if (!viewsQuota) throw new Error("PROFILE_VIEWS_PER_MONTH manquant sur Découverte");
      previousDiscoveryViews = viewsQuota.value;

      const rec = await signUpVerified("RECRUITER", "plans.disc");
      emails.push(rec.email);
      await postOnboardingRole(
        new Request("http://localhost/api/v1/onboarding/role", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${rec.token}`,
          },
          body: JSON.stringify({ role: "RECRUITER" }),
        }),
      );

      const before = await getEntitlements(
        new Request("http://localhost/api/v1/recruiter/entitlements", {
          headers: { authorization: `Bearer ${rec.token}` },
        }),
      );
      expect(before.status).toBe(200);
      const beforeBody = (await before.json()) as {
        quotas: { PROFILE_VIEWS_PER_MONTH: { limit: number } };
      };
      expect(beforeBody.quotas.PROFILE_VIEWS_PER_MONTH.limit).toBe(previousDiscoveryViews);

      const superUser = await signUpVerified("CANDIDATE", "plans.super");
      emails.push(superUser.email);
      await prisma.user.update({
        where: { id: superUser.userId },
        data: { role: "SUPER_ADMIN" },
      });

      await updateAdminPlan(asViewer(superUser.userId, "SUPER_ADMIN"), {
        id: discovery.id,
        nameFr: discovery.nameFr,
        nameEn: discovery.nameEn,
        descriptionFr: discovery.descriptionFr,
        priceAmount: discovery.priceAmount,
        interval: discovery.interval,
        isActive: discovery.isActive,
        sortOrder: discovery.sortOrder,
        isDefaultFree: discovery.isDefaultFree,
        quotas: discovery.quotas.map((q) =>
          q.key === "PROFILE_VIEWS_PER_MONTH" ? { key: q.key, value: 10 } : q,
        ),
        note: "Test quota Discovery 10",
      });

      const after = await getEntitlements(
        new Request("http://localhost/api/v1/recruiter/entitlements", {
          headers: { authorization: `Bearer ${rec.token}` },
        }),
      );
      expect(after.status).toBe(200);
      const afterBody = (await after.json()) as {
        quotas: { PROFILE_VIEWS_PER_MONTH: { limit: number } };
      };
      expect(afterBody.quotas.PROFILE_VIEWS_PER_MONTH.limit).toBe(10);

      const revisions = await prisma.planRevision.count({ where: { planId: discovery.id } });
      expect(revisions).toBeGreaterThanOrEqual(1);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "modifier un prix laisse les paiements passés inchangés",
    async () => {
      const sme = await prisma.plan.findUniqueOrThrow({ where: { code: "RECRUITER_SME" } });
      previousSmePrice = sme.priceAmount;

      const payment = await prisma.payment.findFirst({
        where: { planId: sme.id, status: "SUCCEEDED" },
        orderBy: { createdAt: "desc" },
      });

      const superUser = await signUpVerified("CANDIDATE", "plans.price");
      emails.push(superUser.email);
      await prisma.user.update({
        where: { id: superUser.userId },
        data: { role: "SUPER_ADMIN" },
      });

      const newPrice = sme.priceAmount === 45_000 ? 50_000 : 45_000;
      await updateAdminPlan(asViewer(superUser.userId, "SUPER_ADMIN"), {
        id: sme.id,
        nameFr: sme.nameFr,
        nameEn: sme.nameEn,
        descriptionFr: sme.descriptionFr,
        priceAmount: newPrice,
        interval: sme.interval,
        isActive: sme.isActive,
        sortOrder: sme.sortOrder,
        isDefaultFree: sme.isDefaultFree,
        quotas: (await prisma.planQuota.findMany({ where: { planId: sme.id } })).map((q) => ({
          key: q.key,
          value: q.value,
        })),
        note: "Test changement prix",
      });

      const refreshed = await prisma.plan.findUniqueOrThrow({ where: { id: sme.id } });
      expect(refreshed.priceAmount).toBe(newPrice);

      if (payment) {
        const still = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
        expect(still.amount).toBe(payment.amount);
      }
    },
    TEST_TIMEOUT_MS,
  );
});
