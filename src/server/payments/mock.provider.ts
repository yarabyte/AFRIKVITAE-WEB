import { env } from "@/env";
import { computeCinetPayToken, verifyCinetPayToken } from "@/server/payments/hmac";
import type { PaymentProvider } from "@/server/payments/provider";
import type {
  InitPaymentInput,
  InitPaymentResult,
  NotificationVerifyResult,
  VerifiedStatus,
} from "@/server/payments/types";
import { logger } from "@/server/logger";

type MockOutcome = "ACCEPTED" | "REFUSED" | "PENDING";

const outcomes = new Map<string, MockOutcome>();

export function setMockPaymentOutcome(transactionId: string, outcome: MockOutcome): void {
  outcomes.set(transactionId, outcome);
}

export function getMockPaymentOutcome(transactionId: string): MockOutcome {
  return outcomes.get(transactionId) ?? "PENDING";
}

export function clearMockPaymentOutcomes(): void {
  outcomes.clear();
}

/** Construit un corps IPN mock signé pour les tests / page dev. */
export function buildMockIpnBody(transactionId: string, amount: number): Record<string, string> {
  const body: Record<string, string> = {
    cpm_site_id: env.CINETPAY_SITE_ID,
    cpm_trans_id: transactionId,
    cpm_trans_date: new Date().toISOString().replace("T", " ").slice(0, 19),
    cpm_amount: String(amount),
    cpm_currency: "XAF",
    signature: "mock-signature",
    payment_method: "MTN MOBILE MONEY",
    cel_phone_num: "699000000",
    cpm_phone_prefixe: "237",
    cpm_language: "fr",
    cpm_version: "V4",
    cpm_payment_config: "Single",
    cpm_page_action: "Payment",
    cpm_custom: transactionId,
    cpm_designation: "AFRIKVITAE",
    cpm_error_message: "SUCCESS",
  };
  return body;
}

export function signMockIpn(body: Record<string, string>): string {
  return computeCinetPayToken(body, env.CINETPAY_SECRET_KEY);
}

export class MockPaymentProvider implements PaymentProvider {
  async initPayment(input: InitPaymentInput): Promise<InitPaymentResult> {
    outcomes.set(input.transactionId, "PENDING");
    return {
      paymentUrl: `${env.APP_URL}/dev/mock-checkout/${encodeURIComponent(input.transactionId)}`,
      providerRef: `mock-${input.transactionId}`,
    };
  }

  async verifyPayment(transactionId: string): Promise<VerifiedStatus> {
    const outcome = getMockPaymentOutcome(transactionId);
    if (outcome === "ACCEPTED") {
      return {
        status: "ACCEPTED",
        paymentMethod: "MTN MOBILE MONEY",
        raw: { mock: true, outcome },
      };
    }
    if (outcome === "REFUSED") {
      return {
        status: "REFUSED",
        reason: "Paiement simulé refusé",
        raw: { mock: true, outcome },
      };
    }
    return { status: "PENDING", raw: { mock: true, outcome } };
  }

  async verifyNotification(request: Request): Promise<NotificationVerifyResult | null> {
    const contentType = request.headers.get("content-type") ?? "";
    let body: Record<string, unknown>;

    if (contentType.includes("application/json")) {
      body = (await request.json()) as Record<string, unknown>;
    } else {
      const form = await request.formData();
      body = {};
      for (const [k, v] of form.entries()) {
        body[k] = typeof v === "string" ? v : v.name;
      }
    }

    const token = request.headers.get("x-token");
    if (!verifyCinetPayToken(body, token, env.CINETPAY_SECRET_KEY)) {
      logger.warn({ transactionId: body.cpm_trans_id }, "mock.hmac_invalid");
      return null;
    }

    const transactionId = String(body.cpm_trans_id ?? "");
    if (!transactionId) return null;

    // Si le corps indique un échec simulé, enregistrer REFUSED avant verify
    const err = String(body.cpm_error_message ?? "").toUpperCase();
    if (err === "FAILED" || err === "REFUSED") {
      setMockPaymentOutcome(transactionId, "REFUSED");
    } else if (err === "SUCCESS" || err === "ACCEPTED") {
      setMockPaymentOutcome(transactionId, "ACCEPTED");
    }

    return { transactionId, rawBody: body };
  }
}
