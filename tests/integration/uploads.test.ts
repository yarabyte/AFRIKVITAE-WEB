import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { POST as presignUpload } from "@/app/api/v1/uploads/presign/route";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import {
  clearCapturedMails,
  extractOtpFromMail,
  getCapturedMails,
} from "@/server/notifications/captured-mails";
import { confirmUpload, putObjectForTests } from "@/server/storage";

function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
}

async function cleanupUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  await prisma.user.delete({ where: { id: user.id } });
}

async function createVerifiedBearer(email: string, password: string): Promise<string> {
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: "Upload Tester",
      intendedRole: "CANDIDATE",
    } as never,
  });
  const mail = getCapturedMails({ to: email, subjectIncludes: "vérification" })[0];
  if (!mail) throw new Error("OTP mail missing");
  const otp = extractOtpFromMail(mail);
  if (!otp) throw new Error("OTP missing");
  await auth.api.verifyEmailOTP({ body: { email, otp } });
  const signIn = await auth.api.signInEmail({ body: { email, password } });
  if (!signIn.token) throw new Error("token missing");
  return signIn.token;
}

describe("uploads storage", () => {
  let token: string;
  let email: string;

  beforeAll(async () => {
    email = uniqueEmail("upload");
    token = await createVerifiedBearer(email, "Upload123");
  });

  afterAll(async () => {
    await cleanupUserByEmail(email);
    await prisma.$disconnect();
  });

  it("presign → PUT MinIO → confirm OK pour un vrai PDF", async () => {
    const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n", "utf8");

    const res = await presignUpload(
      new Request("http://localhost/api/v1/uploads/presign", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kind: "CV",
          mimeType: "application/pdf",
          sizeBytes: pdf.byteLength,
        }),
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { key: string; uploadUrl: string };
    expect(body.key.startsWith("cv/")).toBe(true);
    expect(body.uploadUrl).toContain("http");

    // Écriture directe (équivalent PUT pré-signé) pour fiabiliser le test local.
    await putObjectForTests({
      key: body.key,
      body: pdf,
      contentType: "application/pdf",
    });

    const session = await auth.api.getSession({
      headers: new Headers({ authorization: `Bearer ${token}` }),
    });
    const userId = session?.user.id;
    if (!userId) throw new Error("user missing");

    const confirmed = await confirmUpload(body.key, userId);
    expect(confirmed.contentType).toBe("application/pdf");
    expect(confirmed.sizeBytes).toBe(pdf.byteLength);
  });

  it("refuse un faux PDF (texte renommé)", async () => {
    const fake = Buffer.from("ceci n'est pas un pdf", "utf8");
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const key = `cv/${user.id}/${randomUUID()}.pdf`;

    await putObjectForTests({
      key,
      body: fake,
      contentType: "application/pdf",
    });

    await expect(confirmUpload(key, user.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});
