import { formatDateDouala, formatXAF } from "@/lib/format";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";
import { fulfillVerifiedPayment } from "@/server/services/billing-fulfillment.service";

function meansFr(
  channel: "MOBILE_MONEY" | "CARD" | "UNKNOWN",
  operator: "MTN" | "ORANGE" | "OTHER" | null,
): string {
  if (channel === "CARD") return "Carte bancaire";
  if (operator === "ORANGE") return "Orange Money";
  if (operator === "MTN") return "MTN Mobile Money";
  if (channel === "MOBILE_MONEY") return "Mobile Money";
  return "—";
}

function statusBadgeFr(status: string): string {
  switch (status) {
    case "SUCCEEDED":
      return "Payé";
    case "PENDING":
      return "En cours";
    case "FAILED":
      return "Échoué";
    case "EXPIRED":
      return "Expiré";
    case "CANCELED":
      return "Annulé";
    default:
      return status;
  }
}

export async function getPayment(viewer: Viewer, paymentId: string) {
  let payment = await prisma.payment.findFirst({
    where: { id: paymentId, payerUserId: viewer.user.id },
    include: {
      plan: { select: { code: true, nameFr: true } },
      invoice: { select: { number: true } },
    },
  });
  if (!payment) throw new NotFoundError("Paiement introuvable.");

  // Polling : si PENDING > 2 min, relancer verify
  if (payment.status === "PENDING") {
    const ageMs = Date.now() - payment.createdAt.getTime();
    if (ageMs > 2 * 60_000) {
      await fulfillVerifiedPayment(payment.transactionId);
      payment = await prisma.payment.findFirstOrThrow({
        where: { id: paymentId },
        include: {
          plan: { select: { code: true, nameFr: true } },
          invoice: { select: { number: true } },
        },
      });
    }
  }

  return {
    id: payment.id,
    transactionId: payment.transactionId,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
    channel: payment.channel,
    planCode: payment.plan.code,
    planNameFr: payment.plan.nameFr,
    paidAt: payment.paidAt?.toISOString() ?? null,
    failureReason: payment.failureReason,
    invoiceNumber: payment.invoice?.number ?? null,
    createdAt: payment.createdAt.toISOString(),
  };
}

export async function listPayments(viewer: Viewer, query: { cursor?: string; limit?: number }) {
  const limit = query.limit ?? 20;
  const rows = await prisma.payment.findMany({
    where: {
      payerUserId: viewer.user.id,
      ...(query.cursor ? { id: { lt: query.cursor } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    include: {
      plan: { select: { nameFr: true } },
      invoice: { select: { id: true, number: true } },
    },
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: page.map((p) => {
      const when = p.paidAt ?? p.createdAt;
      return {
        id: p.id,
        labelFr: p.plan.nameFr,
        monthLabelFr: formatDateDouala(when, { month: "long", year: "numeric" }),
        meansFr: meansFr(p.channel, p.operator),
        invoiceId: p.invoice?.id ?? null,
        invoiceNumber: p.invoice?.number ?? null,
        amount: p.amount,
        currency: p.currency,
        amountFormatted: formatXAF(p.amount),
        status: p.status,
        statusBadgeFr: statusBadgeFr(p.status),
        paidAt: p.paidAt?.toISOString() ?? null,
      };
    }),
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}
