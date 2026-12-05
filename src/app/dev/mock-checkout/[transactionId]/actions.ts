"use server";

import { redirect } from "next/navigation";

import { env } from "@/env";
import { prisma } from "@/server/db";
import {
  buildMockIpnBody,
  setMockPaymentOutcome,
  signMockIpn,
} from "@/server/payments/mock.provider";
import { fulfillVerifiedPayment } from "@/server/services/billing-fulfillment.service";

export async function simulateMockPayment(
  transactionId: string,
  outcome: "ACCEPTED" | "REFUSED",
): Promise<void> {
  if (env.CINETPAY_MODE === "live" || env.NODE_ENV === "production") {
    throw new Error("Mock checkout indisponible.");
  }

  const payment = await prisma.payment.findUnique({ where: { transactionId } });
  if (!payment) throw new Error("Paiement introuvable.");

  setMockPaymentOutcome(transactionId, outcome);
  const body = buildMockIpnBody(transactionId, payment.amount);
  if (outcome === "REFUSED") body.cpm_error_message = "FAILED";
  // Token généré pour coller au flux IPN (utilisé si on postait au webhook)
  void signMockIpn(body);

  await fulfillVerifiedPayment(transactionId, { webhookBody: body });
  redirect(`/paiement/retour?tx=${encodeURIComponent(transactionId)}`);
}
