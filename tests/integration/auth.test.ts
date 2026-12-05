import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { GET as getMe } from "@/app/api/v1/me/route";
import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import { auth } from "@/server/auth";
import { PASSWORD_POLICY_MESSAGE } from "@/server/auth/password";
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
  await prisma.user.delete({ where: { id: user.id } });
}

function requireOtpFromInbox(email: string): string {
  const mails = getCapturedMails({ to: email, subjectIncludes: "vérification" });
  const mail = mails[0];
  if (!mail) {
    throw new Error(`Aucun e-mail OTP capturé pour ${email}`);
  }
  const otp = extractOtpFromMail(mail);
  if (!otp) {
    throw new Error(`OTP introuvable dans l'e-mail pour ${email}`);
  }
  return otp;
}

describe("auth W02", () => {
  let primaryDomainId: string;

  beforeAll(async () => {
    const domain = await prisma.domain.findFirstOrThrow({
      where: { code: "01", isActive: true },
    });
    primaryDomainId = domain.id;
  });

  beforeEach(() => {
    clearCapturedMails();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("inscription → OTP → vérification → onboarding candidat → /me", async () => {
    const email = uniqueEmail("candidate");
    const password = "Secret123";

    try {
      await auth.api.signUpEmail({
        body: {
          email,
          password,
          name: "Amina Nguema",
          intendedRole: "CANDIDATE",
        } as never,
      });

      const otp = requireOtpFromInbox(email);
      expect(otp).toMatch(/^\d{6}$/);

      const verified = await auth.api.verifyEmailOTP({
        body: { email, otp },
      });
      expect(verified.user.emailVerified).toBe(true);
      expect((verified.user as { role?: string }).role).toBe("CANDIDATE");

      const welcome = getCapturedMails({ to: email, subjectIncludes: "Bienvenue" });
      expect(welcome.length).toBeGreaterThanOrEqual(1);

      const notification = await prisma.notification.findFirst({
        where: { userId: verified.user.id, type: "SIGNUP_CONFIRMED" },
      });
      expect(notification?.title).toBe("Inscription confirmée");

      const signIn = await auth.api.signInEmail({
        body: { email, password },
      });
      expect(signIn.token).toBeTruthy();

      const onboardingRes = await postOnboardingRole(
        new Request("http://localhost/api/v1/onboarding/role", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${signIn.token}`,
          },
          body: JSON.stringify({
            role: "CANDIDATE",
            primaryDomainId,
          }),
        }),
      );
      expect(onboardingRes.status).toBe(200);
      const onboardingBody = (await onboardingRes.json()) as {
        role: string;
        candidateProfileId: string;
        created: boolean;
      };
      expect(onboardingBody.role).toBe("CANDIDATE");
      expect(onboardingBody.candidateProfileId).toBeTruthy();
      expect(onboardingBody.created).toBe(true);

      // Idempotent
      const again = await postOnboardingRole(
        new Request("http://localhost/api/v1/onboarding/role", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${signIn.token}`,
          },
          body: JSON.stringify({
            role: "CANDIDATE",
            primaryDomainId,
          }),
        }),
      );
      expect(again.status).toBe(200);
      const againBody = (await again.json()) as { created: boolean };
      expect(againBody.created).toBe(false);

      const meRes = await getMe(
        new Request("http://localhost/api/v1/me", {
          headers: { authorization: `Bearer ${signIn.token}` },
        }),
      );
      expect(meRes.status).toBe(200);
      const me = (await meRes.json()) as {
        user: { role: string; email: string };
        onboardingComplete: boolean;
        features: { socialLogin: boolean };
        candidateProfile: { primaryDomainId: string } | null;
      };
      expect(me.user.role).toBe("CANDIDATE");
      expect(me.user.email).toBe(email);
      expect(me.onboardingComplete).toBe(true);
      expect(me.features.socialLogin).toBe(false);
      expect(me.candidateProfile?.primaryDomainId).toBe(primaryDomainId);
    } finally {
      await cleanupUserByEmail(email);
    }
  });

  it("refuse un mot de passe sans chiffre avec VALIDATION_ERROR", async () => {
    const email = uniqueEmail("weak-pwd");
    try {
      await expect(
        auth.api.signUpEmail({
          body: {
            email,
            password: "abcdefghi",
            name: "Test User",
            intendedRole: "CANDIDATE",
          } as never,
        }),
      ).rejects.toMatchObject({
        body: {
          code: "VALIDATION_ERROR",
          message: PASSWORD_POLICY_MESSAGE,
        },
      });
    } finally {
      await cleanupUserByEmail(email);
    }
  });

  it("refuse intendedRole ADMIN à l'inscription", async () => {
    const email = uniqueEmail("admin-attempt");
    try {
      await expect(
        auth.api.signUpEmail({
          body: {
            email,
            password: "Secret123",
            name: "Hacker Admin",
            intendedRole: "ADMIN",
          } as never,
        }),
      ).rejects.toMatchObject({
        body: {
          code: "VALIDATION_ERROR",
        },
      });
    } finally {
      await cleanupUserByEmail(email);
    }
  });

  it("GET /me avec bearer → 200 ; sans token → 401", async () => {
    const email = uniqueEmail("bearer-me");
    const password = "Bearer123";

    try {
      await auth.api.signUpEmail({
        body: {
          email,
          password,
          name: "Bearer User",
          intendedRole: "CANDIDATE",
        } as never,
      });

      const otp = requireOtpFromInbox(email);
      await auth.api.verifyEmailOTP({ body: { email, otp } });

      const signIn = await auth.api.signInEmail({ body: { email, password } });

      const ok = await getMe(
        new Request("http://localhost/api/v1/me", {
          headers: { authorization: `Bearer ${signIn.token}` },
        }),
      );
      expect(ok.status).toBe(200);

      const unauthorized = await getMe(new Request("http://localhost/api/v1/me"));
      expect(unauthorized.status).toBe(401);
      const body = (await unauthorized.json()) as { error: { code: string } };
      expect(body.error.code).toBe("UNAUTHENTICATED");
    } finally {
      await cleanupUserByEmail(email);
    }
  });

  it("compte SUSPENDED → 403 ACCOUNT_SUSPENDED", async () => {
    const email = uniqueEmail("suspended");
    const password = "Suspend123";

    try {
      await auth.api.signUpEmail({
        body: {
          email,
          password,
          name: "Suspended User",
          intendedRole: "CANDIDATE",
        } as never,
      });
      const otp = requireOtpFromInbox(email);
      await auth.api.verifyEmailOTP({ body: { email, otp } });
      const signIn = await auth.api.signInEmail({ body: { email, password } });

      await prisma.user.update({
        where: { email },
        data: { status: "SUSPENDED" },
      });

      const res = await getMe(
        new Request("http://localhost/api/v1/me", {
          headers: { authorization: `Bearer ${signIn.token}` },
        }),
      );
      expect(res.status).toBe(403);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("ACCOUNT_SUSPENDED");
    } finally {
      await cleanupUserByEmail(email);
    }
  });
});
