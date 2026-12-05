import { env } from "@/env";
import { verifyCinetPayToken } from "@/server/payments/hmac";
import type { PaymentProvider } from "@/server/payments/provider";
import type {
  InitPaymentInput,
  InitPaymentResult,
  NotificationVerifyResult,
  VerifiedStatus,
} from "@/server/payments/types";
import { logger } from "@/server/logger";

const INIT_URL = "https://api-checkout.cinetpay.com/v2/payment";
const CHECK_URL = "https://api-checkout.cinetpay.com/v2/payment/check";

export class CinetPayProvider implements PaymentProvider {
  async initPayment(input: InitPaymentInput): Promise<InitPaymentResult> {
    const channels = input.channel === "CARD" ? "CREDIT_CARD" : "MOBILE_MONEY";
    const body: Record<string, unknown> = {
      apikey: env.CINETPAY_API_KEY,
      site_id: env.CINETPAY_SITE_ID,
      transaction_id: input.transactionId,
      amount: input.amount,
      currency: input.currency,
      description: input.description.replace(/[#/$_&]/g, " "),
      notify_url: input.notifyUrl,
      return_url: input.returnUrl,
      channels,
      lang: "fr",
      metadata: input.metadata ?? input.transactionId,
      customer_id: input.customer.id,
      customer_name: input.customer.name,
      customer_surname: input.customer.name,
      customer_email: input.customer.email,
    };

    if (input.customer.phone) {
      body.customer_phone_number = input.customer.phone.replace(/^\+/, "");
      body.lock_phone_number = true;
    }

    const res = await fetch(INIT_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as {
      code?: string;
      message?: string;
      data?: { payment_url?: string; payment_token?: string };
    };

    if (!res.ok || (json.code !== "201" && json.code !== "00") || !json.data?.payment_url) {
      logger.error({ code: json.code, message: json.message }, "cinetpay.init_failed");
      throw new Error(json.message ?? "Échec d'initialisation CinetPay.");
    }

    return {
      paymentUrl: json.data.payment_url,
      providerRef: json.data.payment_token ?? null,
    };
  }

  async verifyPayment(transactionId: string): Promise<VerifiedStatus> {
    const res = await fetch(CHECK_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        apikey: env.CINETPAY_API_KEY,
        site_id: env.CINETPAY_SITE_ID,
        transaction_id: transactionId,
      }),
    });
    const json = (await res.json()) as {
      code?: string;
      message?: string;
      data?: {
        status?: string;
        amount?: string | number;
        currency?: string;
        payment_method?: string;
      };
    };

    const status = (json.data?.status ?? "").toUpperCase();
    if (json.code === "00" && status === "ACCEPTED") {
      return {
        status: "ACCEPTED",
        amount: json.data?.amount != null ? Number(json.data.amount) : undefined,
        currency: json.data?.currency,
        paymentMethod: json.data?.payment_method,
        raw: json,
      };
    }
    if (status === "PENDING" || status === "WAITING" || json.code === "662") {
      return { status: "PENDING", raw: json };
    }
    return {
      status: "REFUSED",
      reason: json.message ?? json.data?.status ?? "Paiement refusé",
      raw: json,
    };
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
      logger.warn({ transactionId: body.cpm_trans_id }, "cinetpay.hmac_invalid");
      return null;
    }

    const transactionId = String(body.cpm_trans_id ?? "");
    if (!transactionId) return null;
    return { transactionId, rawBody: body };
  }
}
