import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import { POST as checkout } from "@/app/api/v1/billing/checkout/route";
import { GET as getPayment } from "@/app/api/v1/billing/payments/[id]/route";
import { GET as getSubscription } from "@/app/api/v1/billing/subscription/route";
import { GET as getEntitlements } from "@/app/api/v1/recruiter/entitlements/route";
import { POST as cinetpayWebhook } from "@/app/api/webhooks/cinetpay/route";
import { env } from "@/env";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import { processSubscriptions } from "@/server/jobs/subscriptions";
import {
  buildMockIpnBody,
  clearMockPaymentOutcomes,
  setMockPaymentOutcome,
  signMockIpn,
} from "@/server/payments/mock.provider";
import { resetPaymentProviderForTests } from "@/server/payments/provider";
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

function authHeaders(token: string, extra?: Record<string, string>): HeadersInit {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
    ...extra,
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
      name: role === "CANDIDATE" ? "Cand Bill" : "Rec Bill",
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

async function postWebhook(transactionId: string, amount: number, validHmac: boolean) {
  const body = buildMockIpnBody(transactionId, amount);
  body.cpm_error_message = "SUCCESS";
  const token = validHmac ? signMockIpn(body) : "invalid-token";
  setMockPaymentOutcome(transactionId, "ACCEPTED");

  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(body)) form.set(k, v);

  return cinetpayWebhook(
    new Request("http://localhost/api/webhooks/cinetpay", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "x-token": token,
      },
      body: form.toString(),
    }),
  );
}

describe("billing W08", () => {
  const emails: string[] = [];

  beforeAll(() => {
    expect(env.CINETPAY_MODE).toBe("mock");
    resetPaymentProviderForTests();
    clearMockPaymentOutcomes();
  });

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
    await prisma.$disconnect();
  });

  it("checkout → webhook succès → SME + facture ; idempotence ; HMAC invalide ; refus ; expiration", async () => {
    const rec = await signUpVerified("RECRUITER", "bill-r");
    emails.push(rec.email);
    const onboard = await postOnboardingRole(
      new Request("http://localhost/api/v1/onboarding/role", {
        method: "POST",
        headers: authHeaders(rec.token),
        body: JSON.stringify({ role: "RECRUITER", organizationName: "Org Billing" }),
      }),
    );
    expect(onboard.status).toBe(200);
    const { organizationId } = (await onboard.json()) as { organizationId: string };

    const checkoutRes = await checkout(
      new Request("http://localhost/api/v1/billing/checkout", {
        method: "POST",
        headers: authHeaders(rec.token, { "x-client": "web", "x-platform": "web" }),
        body: JSON.stringify({
          planCode: "RECRUITER_SME",
          channel: "MOBILE_MONEY",
          phone: "+237670000001",
        }),
      }),
    );
    expect(checkoutRes.status).toBe(201);
    const checkoutBody = (await checkoutRes.json()) as {
      paymentId: string;
      transactionId: string;
      paymentUrl: string;
    };
    expect(checkoutBody.paymentUrl).toContain("/dev/mock-checkout/");
    expect(checkoutBody.transactionId.startsWith("AV-")).toBe(true);

    const payment = await prisma.payment.findUniqueOrThrow({
      where: { id: checkoutBody.paymentId },
    });

    // HMAC invalide → 200 sans effet
    const badWh = await postWebhook(checkoutBody.transactionId, payment.amount, false);
    expect(badWh.status).toBe(200);
    const stillPending = await prisma.payment.findUniqueOrThrow({
      where: { id: payment.id },
    });
    expect(stillPending.status).toBe("PENDING");

    // Succès
    const okWh = await postWebhook(checkoutBody.transactionId, payment.amount, true);
    expect(okWh.status).toBe(200);

    const succeeded = await prisma.payment.findUniqueOrThrow({
      where: { id: payment.id },
      include: { invoice: true, subscription: { include: { plan: true } } },
    });
    expect(succeeded.status).toBe("SUCCEEDED");
    expect(succeeded.invoice).toBeTruthy();
    expect(succeeded.invoice?.number).toMatch(/^AV-\d{4}-\d{6}$/);
    expect(succeeded.subscription?.status).toBe("ACTIVE");
    expect(succeeded.subscription?.plan.code).toBe("RECRUITER_SME");

    // Replay ×3 → une seule facture
    await postWebhook(checkoutBody.transactionId, payment.amount, true);
    await postWebhook(checkoutBody.transactionId, payment.amount, true);
    await postWebhook(checkoutBody.transactionId, payment.amount, true);
    const invoiceCount = await prisma.invoice.count({ where: { paymentId: payment.id } });
    expect(invoiceCount).toBe(1);

    const ent = await getEntitlements(
      new Request("http://localhost/api/v1/recruiter/entitlements", {
        headers: authHeaders(rec.token),
      }),
    );
    expect(ent.status).toBe(200);
    const entBody = (await ent.json()) as { planCode: string; features: { MESSAGING: boolean } };
    expect(entBody.planCode).toBe("RECRUITER_SME");
    expect(entBody.features.MESSAGING).toBe(true);

    const subRes = await getSubscription(
      new Request("http://localhost/api/v1/billing/subscription", {
        headers: authHeaders(rec.token),
      }),
    );
    expect(subRes.status).toBe(200);
    const subBody = (await subRes.json()) as { planCode: string; disclaimerFr: string };
    expect(subBody.planCode).toBe("RECRUITER_SME");
    expect(subBody.disclaimerFr).toContain("ne garantit ni entretien ni recrutement");

    // Refus simulé sur un 2e checkout
    const checkout2 = await checkout(
      new Request("http://localhost/api/v1/billing/checkout", {
        method: "POST",
        headers: authHeaders(rec.token),
        body: JSON.stringify({
          planCode: "RECRUITER_PRO",
          channel: "MOBILE_MONEY",
          phone: "+237670000002",
        }),
      }),
    );
    expect(checkout2.status).toBe(201);
    const c2 = (await checkout2.json()) as { paymentId: string; transactionId: string };
    const p2 = await prisma.payment.findUniqueOrThrow({ where: { id: c2.paymentId } });
    setMockPaymentOutcome(c2.transactionId, "REFUSED");
    const bodyFail = buildMockIpnBody(c2.transactionId, p2.amount);
    bodyFail.cpm_error_message = "FAILED";
    const formFail = new URLSearchParams(bodyFail);
    const failWh = await cinetpayWebhook(
      new Request("http://localhost/api/webhooks/cinetpay", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "x-token": signMockIpn(bodyFail),
        },
        body: formFail.toString(),
      }),
    );
    expect(failWh.status).toBe(200);
    const failed = await prisma.payment.findUniqueOrThrow({ where: { id: c2.paymentId } });
    expect(failed.status).toBe("FAILED");

    // Expiration après grâce (4 jours)
    const periodEnd = new Date();
    periodEnd.setUTCDate(periodEnd.getUTCDate() - 4);
    await prisma.subscription.updateMany({
      where: { organizationId, status: "ACTIVE", plan: { code: "RECRUITER_SME" } },
      data: { currentPeriodEnd: periodEnd },
    });
    const expResult = await processSubscriptions(new Date());
    expect(expResult.expired).toBeGreaterThanOrEqual(1);

    const after = await prisma.subscription.findFirst({
      where: { organizationId, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });
    expect(after?.plan.code).toBe("RECRUITER_DISCOVERY");

    // Polling endpoint
    const payGet = await getPayment(
      new Request(`http://localhost/api/v1/billing/payments/${payment.id}`, {
        headers: authHeaders(rec.token),
      }),
      { params: Promise.resolve({ id: payment.id }) },
    );
    expect(payGet.status).toBe(200);
  });

  it("numérotation factures concurrente sans collision", async () => {
    const numbers = await Promise.all(
      Array.from({ length: 10 }, async () => {
        const rows = await prisma.$queryRaw<Array<{ next_invoice_number: string }>>`
          SELECT next_invoice_number(now()) AS next_invoice_number
        `;
        return rows[0]?.next_invoice_number;
      }),
    );
    const unique = new Set(numbers);
    expect(unique.size).toBe(10);
    for (const n of numbers) {
      expect(n).toMatch(/^AV-\d{4}-\d{6}$/);
    }
  });
});
