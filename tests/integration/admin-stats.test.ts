import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { GET as getAdminStats } from "@/app/api/v1/admin/stats/route";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import {
  clearCapturedMails,
  extractOtpFromMail,
  getCapturedMails,
} from "@/server/notifications/captured-mails";

const TEST_TIMEOUT_MS = 30_000;

function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
}

async function cleanupUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  await prisma.user.delete({ where: { id: user.id } }).catch(() => undefined);
}

async function createStaff(role: "MODERATOR" | "ADMIN", prefix: string) {
  const email = uniqueEmail(prefix);
  const password = "Secret123";
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: role === "ADMIN" ? "Admin Test" : "Mod Test",
      intendedRole: "CANDIDATE",
    } as never,
  });
  const mail = getCapturedMails({ to: email, subjectIncludes: "vérification" })[0];
  if (!mail) throw new Error("OTP missing");
  const otp = extractOtpFromMail(mail);
  if (!otp) throw new Error("OTP code missing");
  await auth.api.verifyEmailOTP({ body: { email, otp } });
  await prisma.user.update({ where: { email }, data: { role } });
  const signIn = await auth.api.signInEmail({ body: { email, password } });
  if (!signIn.token) throw new Error("token missing");
  return { email, token: signIn.token };
}

describe("GET /api/v1/admin/stats", () => {
  const emails: string[] = [];

  beforeAll(async () => {
    await prisma.$queryRaw`SELECT 1`;
  });

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
  });

  it(
    "refuse un candidat",
    async () => {
      const email = uniqueEmail("admin.stats.cand");
      emails.push(email);
      clearCapturedMails();
      await auth.api.signUpEmail({
        body: {
          email,
          password: "Secret123",
          name: "Cand Stats",
          intendedRole: "CANDIDATE",
        } as never,
      });
      const mail = getCapturedMails({ to: email, subjectIncludes: "vérification" })[0];
      if (!mail) throw new Error("OTP missing");
      const otp = extractOtpFromMail(mail);
      if (!otp) throw new Error("OTP code missing");
      await auth.api.verifyEmailOTP({ body: { email, otp } });
      const signIn = await auth.api.signInEmail({
        body: { email, password: "Secret123" },
      });
      if (!signIn.token) throw new Error("token missing");

      const res = await getAdminStats(
        new Request("http://localhost/api/v1/admin/stats?preset=7d", {
          headers: { authorization: `Bearer ${signIn.token}` },
        }),
      );
      expect(res.status).toBe(403);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "MODERATOR reçoit les KPI sans revenus",
    async () => {
      const mod = await createStaff("MODERATOR", "admin.stats.mod");
      emails.push(mod.email);

      const res = await getAdminStats(
        new Request("http://localhost/api/v1/admin/stats?preset=30d", {
          headers: { authorization: `Bearer ${mod.token}` },
        }),
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        canViewRevenue: boolean;
        tiles: { revenue: unknown; candidateSignups: number };
        charts: { revenueByMonth: unknown };
      };
      expect(body.canViewRevenue).toBe(false);
      expect(body.tiles.revenue).toBeNull();
      expect(body.charts.revenueByMonth).toBeNull();
      expect(typeof body.tiles.candidateSignups).toBe("number");
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "ADMIN reçoit les tuiles de revenus",
    async () => {
      const admin = await createStaff("ADMIN", "admin.stats.adm");
      emails.push(admin.email);

      const res = await getAdminStats(
        new Request("http://localhost/api/v1/admin/stats?preset=7d", {
          headers: { authorization: `Bearer ${admin.token}` },
        }),
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        canViewRevenue: boolean;
        tiles: {
          revenue: {
            total: number;
            currency: string;
            recruiters: number;
            candidates: number;
            publications: number;
          } | null;
        };
        charts: { revenueByMonth: unknown[] | null };
      };
      expect(body.canViewRevenue).toBe(true);
      expect(body.tiles.revenue).not.toBeNull();
      expect(body.tiles.revenue?.currency).toBe("XAF");
      expect(Array.isArray(body.charts.revenueByMonth)).toBe(true);
    },
    TEST_TIMEOUT_MS,
  );
});
