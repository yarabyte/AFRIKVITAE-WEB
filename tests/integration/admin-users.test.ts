import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { GET as listUsers } from "@/app/api/v1/admin/users/route";
import { GET as exportUsers } from "@/app/api/v1/admin/users/export/route";
import { GET as listOrgs } from "@/app/api/v1/admin/organizations/route";
import { hasUtf8Bom } from "@/lib/csv";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import {
  clearCapturedMails,
  extractOtpFromMail,
  getCapturedMails,
} from "@/server/notifications/captured-mails";
import { assertAdminPlus, assertSuperAdmin } from "@/server/services/admin-guards";
import { ForbiddenError } from "@/server/http/errors";
import type { Viewer } from "@/server/auth/viewer";

const TEST_TIMEOUT_MS = 30_000;

function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
}

async function cleanupUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  await prisma.user.delete({ where: { id: user.id } }).catch(() => undefined);
}

async function createStaff(role: "MODERATOR" | "ADMIN" | "SUPER_ADMIN", prefix: string) {
  const email = uniqueEmail(prefix);
  const password = "Secret123";
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: `${role} Test`,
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

function fakeViewer(role: "MODERATOR" | "ADMIN" | "SUPER_ADMIN"): Viewer {
  return {
    user: {
      id: "x",
      email: "x@test.local",
      name: "X",
      emailVerified: true,
      image: null,
      role,
      status: "ACTIVE",
      locale: "fr",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    session: {
      id: "s",
      token: "t",
      userId: "x",
      expiresAt: new Date(Date.now() + 3600_000),
    },
    role,
  };
}

describe("Admin users / orgs / gates", () => {
  const emails: string[] = [];

  beforeAll(async () => {
    await prisma.$queryRaw`SELECT 1`;
  });

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
  });

  it("assertSuperAdmin refuse MODERATOR", () => {
    expect(() => assertSuperAdmin(fakeViewer("MODERATOR"))).toThrow(ForbiddenError);
  });

  it("assertAdminPlus refuse MODERATOR", () => {
    expect(() => assertAdminPlus(fakeViewer("MODERATOR"))).toThrow(ForbiddenError);
  });

  it(
    "MODERATOR peut lister les utilisateurs et exporter CSV avec BOM",
    async () => {
      const staff = await createStaff("MODERATOR", "admin.users.mod");
      emails.push(staff.email);

      const listRes = await listUsers(
        new Request("http://localhost/api/v1/admin/users?limit=5", {
          headers: { authorization: `Bearer ${staff.token}` },
        }),
      );
      expect(listRes.status).toBe(200);
      const listBody = (await listRes.json()) as {
        items: unknown[];
        total: number;
        page: number;
      };
      expect(listBody.page).toBe(1);
      expect(Array.isArray(listBody.items)).toBe(true);

      const exportRes = await exportUsers(
        new Request("http://localhost/api/v1/admin/users/export?limit=5", {
          headers: { authorization: `Bearer ${staff.token}` },
        }),
      );
      expect(exportRes.status).toBe(200);
      const exportBody = (await exportRes.json()) as { csv: string; fileName: string };
      expect(hasUtf8Bom(exportBody.csv)).toBe(true);
      expect(exportBody.fileName).toMatch(/\.csv$/);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "MODERATOR peut lister les organisations",
    async () => {
      const staff = await createStaff("MODERATOR", "admin.orgs.mod");
      emails.push(staff.email);

      const res = await listOrgs(
        new Request("http://localhost/api/v1/admin/organizations?limit=5", {
          headers: { authorization: `Bearer ${staff.token}` },
        }),
      );
      expect(res.status).toBe(200);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "candidat est refusé sur /admin/users",
    async () => {
      const email = uniqueEmail("admin.users.cand");
      emails.push(email);
      clearCapturedMails();
      await auth.api.signUpEmail({
        body: {
          email,
          password: "Secret123",
          name: "Cand",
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

      const res = await listUsers(
        new Request("http://localhost/api/v1/admin/users", {
          headers: { authorization: `Bearer ${signIn.token}` },
        }),
      );
      expect(res.status).toBe(403);
    },
    TEST_TIMEOUT_MS,
  );
});
