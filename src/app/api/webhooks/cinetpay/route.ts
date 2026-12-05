import { NextResponse } from "next/server";

import { createRequestId, logger } from "@/server/logger";
import { getPaymentProvider } from "@/server/payments/provider";
import { fulfillVerifiedPayment } from "@/server/services/billing-fulfillment.service";

export const runtime = "nodejs";

/** Ping GET (CinetPay vérifie la disponibilité). */
export async function GET() {
  return new NextResponse("OK", { status: 200 });
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  const log = logger.child({ requestId, path: "/api/webhooks/cinetpay" });

  try {
    // Cloner pour pouvoir relire / logger
    const cloned = request.clone();
    const provider = getPaymentProvider();
    const verified = await provider.verifyNotification(request);

    if (!verified) {
      log.warn("cinetpay.webhook_rejected_hmac");
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    log.info(
      { transactionId: verified.transactionId, payload: verified.rawBody },
      "cinetpay.webhook_received",
    );

    await fulfillVerifiedPayment(verified.transactionId, {
      webhookBody: verified.rawBody,
      request: cloned,
    });
  } catch (error) {
    log.error({ err: error }, "cinetpay.webhook_error");
  }

  // Toujours 200 rapidement
  return NextResponse.json({ ok: true }, { status: 200 });
}
