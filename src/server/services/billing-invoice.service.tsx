import { randomUUID } from "node:crypto";

import { renderToBuffer } from "@react-pdf/renderer";

import { formatDateDouala, formatXAF } from "@/lib/format";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";
import { InvoicePdfDocument } from "@/server/payments/invoice-pdf";
import { DEFAULT_BILLING_LEGAL, type BillingLegal } from "@/server/payments/invoice-types";
import { getAppSetting } from "@/server/services/settings";
import { createDownloadUrl, putObjectBytes } from "@/server/storage/uploads";

export type { BillingLegal };

function meansLabelFr(
  channel: "MOBILE_MONEY" | "CARD" | "UNKNOWN",
  operator: "MTN" | "ORANGE" | "OTHER" | null,
): string {
  if (channel === "CARD") return "Carte bancaire";
  if (operator === "ORANGE") return "Orange Money";
  if (operator === "MTN") return "MTN Mobile Money";
  if (channel === "MOBILE_MONEY") return "Mobile Money";
  return "Paiement en ligne";
}

async function nextInvoiceNumber(issuedAt: Date): Promise<string> {
  const rows = await prisma.$queryRaw<Array<{ next_invoice_number: string }>>`
    SELECT next_invoice_number(${issuedAt}::timestamptz) AS next_invoice_number
  `;
  const number = rows[0]?.next_invoice_number;
  if (!number) throw new Error("Impossible d'attribuer un numéro de facture.");
  return number;
}

export async function createInvoiceForPayment(paymentId: string): Promise<{
  id: string;
  number: string;
}> {
  const existing = await prisma.invoice.findUnique({ where: { paymentId } });
  if (existing) return { id: existing.id, number: existing.number };

  const payment = await prisma.payment.findUniqueOrThrow({
    where: { id: paymentId },
    include: {
      payer: { select: { id: true, name: true, email: true } },
      plan: { select: { nameFr: true, code: true } },
      subscription: {
        select: { currentPeriodStart: true, currentPeriodEnd: true },
      },
    },
  });

  const issuedAt = payment.paidAt ?? new Date();
  const number = await nextInvoiceNumber(issuedAt);
  const legal = await getAppSetting<BillingLegal>("billing.legal", DEFAULT_BILLING_LEGAL);
  const vatRate = await getAppSetting<number>("billing.vatRate", 0);

  let clientName = payment.payer.name;
  const clientEmail = payment.payer.email;
  let clientAddress: string | null = null;

  const orgMembership = await prisma.organizationMember.findFirst({
    where: { userId: payment.payerUserId },
    include: {
      organization: {
        include: {
          city: { select: { nameFr: true } },
          country: { select: { nameFr: true } },
        },
      },
    },
  });
  if (orgMembership) {
    clientName = orgMembership.organization.name;
    const city = orgMembership.organization.city?.nameFr;
    const country = orgMembership.organization.country?.nameFr;
    clientAddress = [city, country].filter(Boolean).join(", ") || null;
  } else {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: payment.payerUserId },
      include: {
        city: { select: { nameFr: true } },
        country: { select: { nameFr: true } },
      },
    });
    if (profile) {
      clientName = `${profile.firstName} ${profile.lastName}`.trim() || clientName;
      clientAddress =
        [profile.city?.nameFr, profile.country?.nameFr].filter(Boolean).join(", ") || null;
    }
  }

  const periodLabel = payment.subscription
    ? `${formatDateDouala(payment.subscription.currentPeriodStart)} — ${formatDateDouala(payment.subscription.currentPeriodEnd)}`
    : formatDateDouala(issuedAt);

  const meansFr = meansLabelFr(payment.channel, payment.operator);
  const amountTtc = payment.amount;
  const amountHt = vatRate > 0 ? Math.round(amountTtc / (1 + vatRate / 100)) : amountTtc;
  const amountVat = amountTtc - amountHt;
  const lineDescription = `${payment.plan.nameFr} · ${periodLabel}`;

  const pdfBuffer = await renderToBuffer(
    <InvoicePdfDocument
      number={number}
      issuedAtLabel={formatDateDouala(issuedAt)}
      legal={legal}
      clientName={clientName}
      clientEmail={clientEmail}
      clientAddress={clientAddress}
      lineDescription={lineDescription}
      meansFr={meansFr}
      amountHt={amountHt}
      amountVat={amountVat}
      amountTtc={amountTtc}
      vatRate={vatRate}
      currency={payment.currency}
      amountTtcFormatted={formatXAF(amountTtc)}
      amountHtFormatted={formatXAF(amountHt)}
      amountVatFormatted={formatXAF(amountVat)}
    />,
  );

  const pdfKey = `invoice/${payment.payerUserId}/${randomUUID()}.pdf`;
  await putObjectBytes({
    key: pdfKey,
    body: Buffer.from(pdfBuffer),
    contentType: "application/pdf",
  });

  const invoice = await prisma.invoice.create({
    data: {
      number,
      paymentId: payment.id,
      pdfKey,
      issuedAt,
      clientName,
      clientEmail,
      clientAddress,
      amount: payment.amount,
      currency: payment.currency,
      lineDescription,
    },
  });

  return { id: invoice.id, number: invoice.number };
}

export async function getInvoicePdfUrl(viewer: Viewer, invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payment: { select: { payerUserId: true } } },
  });
  if (!invoice || invoice.payment.payerUserId !== viewer.user.id) {
    throw new NotFoundError("Facture introuvable.");
  }
  if (!invoice.pdfKey) {
    throw new NotFoundError("PDF de facture indisponible.");
  }
  const { downloadUrl, expiresIn } = await createDownloadUrl(invoice.pdfKey);
  return {
    invoiceId: invoice.id,
    number: invoice.number,
    downloadUrl,
    expiresIn,
  };
}
