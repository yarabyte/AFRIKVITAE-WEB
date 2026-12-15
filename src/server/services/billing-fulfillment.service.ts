import type { PaymentOperator, PlanInterval, Prisma } from "@/generated/prisma/client";

import { deepLinkBilling } from "@/lib/deep-link";
import { formatDateDouala } from "@/lib/format";
import { prisma } from "@/server/db";
import { logger } from "@/server/logger";
import { notify } from "@/server/notifications/dispatch";
import { getPaymentProvider } from "@/server/payments/provider";
import { incrementPromoRedemption } from "@/server/services/admin-plans.service";
import { audit } from "@/server/services/audit";
import { createInvoiceForPayment } from "@/server/services/billing-invoice.service";

function addInterval(from: Date, interval: PlanInterval): Date {
  const d = new Date(from);
  if (interval === "YEAR") {
    d.setUTCFullYear(d.getUTCFullYear() + 1);
    return d;
  }
  if (interval === "MONTH" || interval === "ONE_TIME") {
    d.setUTCMonth(d.getUTCMonth() + 1);
    return d;
  }
  d.setUTCFullYear(d.getUTCFullYear() + 100);
  return d;
}

function detectOperator(paymentMethod?: string): PaymentOperator | null {
  const m = (paymentMethod ?? "").toUpperCase();
  if (m.includes("ORANGE")) return "ORANGE";
  if (m.includes("MTN")) return "MTN";
  if (m.includes("MOBILE")) return "OTHER";
  return null;
}

type Payload = Record<string, unknown>;

function asPayload(value: unknown): Payload {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Payload;
  }
  return {};
}

type FulfillResult = {
  applied: boolean;
  status: string;
  paymentId?: string;
  payerUserId?: string;
  planCode?: string;
  planNameFr?: string;
  offerId?: string | null;
  failureReason?: string;
  periodEnd?: string | null;
};

/**
 * Traite un paiement après vérification autoritative du provider.
 * Idempotent : si déjà final, no-op.
 */
export async function fulfillVerifiedPayment(
  transactionId: string,
  options?: { webhookBody?: Record<string, unknown>; request?: Request },
): Promise<FulfillResult> {
  const verified = await getPaymentProvider().verifyPayment(transactionId);

  const result = await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "Payment" WHERE "transactionId" = ${transactionId} FOR UPDATE
    `;
    const paymentId = rows[0]?.id;
    if (!paymentId) {
      logger.warn({ transactionId }, "payment.not_found_for_fulfillment");
      return { applied: false, status: "NOT_FOUND" } satisfies FulfillResult;
    }

    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      include: {
        plan: true,
        subscription: true,
        invoice: true,
      },
    });

    const prevPayload = asPayload(payment.providerPayload);
    const webhookLogs = Array.isArray(prevPayload.webhookLogs)
      ? [...(prevPayload.webhookLogs as unknown[])]
      : [];
    if (options?.webhookBody) {
      webhookLogs.push({ at: new Date().toISOString(), body: options.webhookBody });
    }

    if (
      payment.status === "SUCCEEDED" ||
      payment.status === "FAILED" ||
      payment.status === "CANCELED" ||
      payment.status === "EXPIRED"
    ) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          providerPayload: {
            ...prevPayload,
            webhookLogs,
            lastVerify: verified.raw,
          } as Prisma.InputJsonValue,
        },
      });
      return {
        applied: false,
        status: payment.status,
        paymentId: payment.id,
      } satisfies FulfillResult;
    }

    if (verified.status === "PENDING") {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          providerPayload: {
            ...prevPayload,
            webhookLogs,
            lastVerify: verified.raw,
          } as Prisma.InputJsonValue,
        },
      });
      return { applied: false, status: "PENDING", paymentId: payment.id };
    }

    if (verified.status === "REFUSED") {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          failureReason: verified.reason,
          providerPayload: {
            ...prevPayload,
            webhookLogs,
            lastVerify: verified.raw,
          } as Prisma.InputJsonValue,
        },
      });

      if (payment.subscriptionId) {
        await tx.subscription.updateMany({
          where: { id: payment.subscriptionId, status: "PENDING_PAYMENT" },
          data: { status: "CANCELED" },
        });
      }

      return {
        applied: true,
        status: "FAILED",
        paymentId: payment.id,
        payerUserId: payment.payerUserId,
        failureReason: verified.reason,
      } satisfies FulfillResult;
    }

    const now = new Date();
    const operator = detectOperator(verified.paymentMethod);
    let periodEnd: Date | null = null;

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "SUCCEEDED",
        paidAt: now,
        operator,
        failureReason: null,
        providerPayload: {
          ...prevPayload,
          webhookLogs,
          lastVerify: verified.raw,
        } as Prisma.InputJsonValue,
      },
    });

    if (payment.plan.code === "JOB_POST_SINGLE" && payment.offerId) {
      await tx.offer.update({
        where: { id: payment.offerId },
        data: { paidByPaymentId: payment.id },
      });
    } else if (payment.subscriptionId && payment.subscription) {
      const sub = payment.subscription;
      const base = sub.currentPeriodEnd > now ? sub.currentPeriodEnd : now;
      const periodStart =
        sub.status === "PENDING_PAYMENT" || sub.status === "EXPIRED" ? now : sub.currentPeriodStart;
      periodEnd = addInterval(sub.status === "ACTIVE" ? base : now, payment.plan.interval);

      if (sub.organizationId) {
        await tx.subscription.updateMany({
          where: {
            organizationId: sub.organizationId,
            status: "ACTIVE",
            id: { not: sub.id },
          },
          data: { status: "CANCELED", cancelAtPeriodEnd: false },
        });
      }
      if (sub.candidateUserId) {
        await tx.subscription.updateMany({
          where: {
            candidateUserId: sub.candidateUserId,
            status: "ACTIVE",
            id: { not: sub.id },
          },
          data: { status: "CANCELED", cancelAtPeriodEnd: false },
        });
      }

      await tx.subscription.update({
        where: { id: sub.id },
        data: {
          status: "ACTIVE",
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
        },
      });
    }

    return {
      applied: true,
      status: "SUCCEEDED",
      paymentId: payment.id,
      payerUserId: payment.payerUserId,
      planCode: payment.plan.code,
      planNameFr: payment.plan.nameFr,
      offerId: payment.offerId,
      periodEnd: periodEnd?.toISOString() ?? null,
    } satisfies FulfillResult;
  });

  if (result.status === "FAILED" && result.applied && result.payerUserId) {
    await notify(result.payerUserId, "PAYMENT_FAILED", {
      title: "Échec de paiement",
      body: result.failureReason || "Le paiement n'a pas abouti. Vous pouvez réessayer.",
      data: {
        deepLink: deepLinkBilling(transactionId),
        paymentId: result.paymentId,
        transactionId,
      },
    });
  }

  if (result.status === "SUCCEEDED" && result.applied && result.paymentId && result.payerUserId) {
    const paid = await prisma.payment.findUnique({
      where: { id: result.paymentId },
      select: { providerPayload: true },
    });
    const payload =
      paid?.providerPayload && typeof paid.providerPayload === "object"
        ? (paid.providerPayload as Record<string, unknown>)
        : {};
    const promoId = typeof payload.promoId === "string" ? payload.promoId : null;
    if (promoId) {
      await incrementPromoRedemption(promoId);
    }

    await createInvoiceForPayment(result.paymentId);

    await notify(result.payerUserId, "SUBSCRIPTION_RENEWED", {
      title: result.planCode === "JOB_POST_SINGLE" ? "Paiement reçu" : "Abonnement activé",
      body:
        result.planCode === "JOB_POST_SINGLE"
          ? `Publication unitaire « ${result.planNameFr} » confirmée.`
          : `Votre formule ${result.planNameFr} est active${
              result.periodEnd ? ` jusqu'au ${formatDateDouala(result.periodEnd)}` : ""
            }.`,
      data: {
        deepLink: deepLinkBilling(transactionId),
        paymentId: result.paymentId,
        planCode: result.planCode,
        offerId: result.offerId,
      },
    });

    await audit(
      { request: options?.request },
      "SUBSCRIPTION_ACTIVATED",
      { type: "Payment", id: result.paymentId },
      { transactionId, planCode: result.planCode },
    );
  }

  return result;
}

export async function expireStalePendingPayment(transactionId: string): Promise<void> {
  await prisma.payment.updateMany({
    where: { transactionId, status: "PENDING" },
    data: { status: "EXPIRED", failureReason: "Délai de paiement dépassé" },
  });
}
