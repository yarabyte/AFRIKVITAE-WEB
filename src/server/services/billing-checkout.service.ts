import { randomBytes } from "node:crypto";

import type { z } from "zod";

import { env } from "@/env";
import { maskPhone, normalizeCameroonMobile } from "@/lib/phone-cm";
import type { checkoutBodySchema } from "@/schemas/billing";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError, ValidationError } from "@/server/http/errors";
import { getPaymentProvider } from "@/server/payments/provider";
import { applyPromoToAmount } from "@/server/services/admin-plans.service";
import { requireOrganizationId } from "@/server/services/recruiter-helpers";
import { audit } from "@/server/services/audit";

type CheckoutBody = z.infer<typeof checkoutBodySchema>;

function generateTransactionId(): string {
  const ts = Date.now();
  const rand = randomBytes(4).toString("hex");
  return `AV-${ts}-${rand}`;
}

function ensureMultipleOf5(amount: number): number {
  if (amount % 5 === 0) return amount;
  return Math.ceil(amount / 5) * 5;
}

function assertStorePaymentsAllowed(request: Request): void {
  const platform = (request.headers.get("x-platform") ?? "").toLowerCase();
  if (platform === "ios" && !env.PAYMENTS_ENABLED_IOS) {
    throw new ForbiddenError("La souscription se fait sur afrikvitae.com");
  }
  if (platform === "android" && !env.PAYMENTS_ENABLED_ANDROID) {
    throw new ForbiddenError("La souscription se fait sur afrikvitae.com");
  }
}

export async function checkout(viewer: Viewer, body: CheckoutBody, request: Request) {
  assertStorePaymentsAllowed(request);

  const plan = await prisma.plan.findFirst({
    where: { code: body.planCode, isActive: true },
  });
  if (!plan) throw new NotFoundError("Formule introuvable.");
  if (plan.priceAmount <= 0 || plan.isDefaultFree) {
    throw new ValidationError("Cette formule ne nécessite pas de paiement.");
  }

  if (viewer.role === "CANDIDATE" && plan.audience !== "CANDIDATE") {
    throw new ForbiddenError("Cette formule est réservée aux recruteurs.");
  }
  if (viewer.role === "RECRUITER" && plan.audience !== "RECRUITER") {
    throw new ForbiddenError("Cette formule est réservée aux candidats.");
  }

  let phone: string | undefined;
  if (body.channel === "MOBILE_MONEY") {
    if (!body.phone) {
      throw new ValidationError("Le numéro Mobile Money est requis.", {
        phone: ["Indiquez un numéro camerounais (+2376…)."],
      });
    }
    const normalized = normalizeCameroonMobile(body.phone);
    if (!normalized) {
      throw new ValidationError("Numéro Mobile Money invalide.", {
        phone: ["Format attendu : +237 suivi de 9 chiffres commençant par 6."],
      });
    }
    phone = normalized;
  }

  let organizationId: string | null = null;
  if (viewer.role === "RECRUITER") {
    organizationId = requireOrganizationId(viewer);
  }

  if (plan.code === "JOB_POST_SINGLE") {
    if (!body.offerId) {
      throw new ValidationError("Une offre est requise pour la publication unitaire.", {
        offerId: ["Sélectionnez l'offre à publier."],
      });
    }
    if (!organizationId) throw new ForbiddenError();
    const offer = await prisma.offer.findFirst({
      where: { id: body.offerId, organizationId },
    });
    if (!offer) throw new NotFoundError("Offre introuvable.");
  } else if (body.offerId) {
    throw new ValidationError("offerId n'est autorisé que pour JOB_POST_SINGLE.");
  }

  const baseAmount = ensureMultipleOf5(plan.priceAmount);
  const priced = await applyPromoToAmount({
    planId: plan.id,
    amount: baseAmount,
    promoCode: body.promoCode,
  });
  if (priced.amount <= 0) {
    throw new ValidationError(
      "Le montant après réduction est nul. Contactez le support pour activer la formule.",
    );
  }
  const amount = priced.amount;
  const transactionId = generateTransactionId();
  const clientHeader = (request.headers.get("x-client") ?? "web").toLowerCase();
  const client = clientHeader === "mobile" ? "mobile" : "web";
  const platform = (request.headers.get("x-platform") ?? "web").toLowerCase();

  const now = new Date();
  const provisionalEnd = new Date(now);
  provisionalEnd.setUTCMonth(provisionalEnd.getUTCMonth() + 1);

  const payment = await prisma.$transaction(async (tx) => {
    let subscriptionId: string | null = null;

    if (plan.code !== "JOB_POST_SINGLE") {
      const sub = await tx.subscription.create({
        data: {
          organizationId: organizationId,
          candidateUserId: viewer.role === "CANDIDATE" ? viewer.user.id : null,
          planId: plan.id,
          status: "PENDING_PAYMENT",
          currentPeriodStart: now,
          currentPeriodEnd: provisionalEnd,
        },
      });
      subscriptionId = sub.id;
    }

    return tx.payment.create({
      data: {
        provider: env.CINETPAY_MODE === "live" ? "CINETPAY" : "MOCK",
        transactionId,
        subscriptionId,
        offerId: body.offerId ?? null,
        planId: plan.id,
        payerUserId: viewer.user.id,
        amount,
        currency: "XAF",
        channel: body.channel,
        phoneMasked: phone ? maskPhone(phone) : null,
        status: "PENDING",
        providerPayload: {
          client,
          platform,
          listPriceAmount: baseAmount,
          promoId: priced.promoId,
          promoCode: body.promoCode?.trim().toUpperCase() ?? null,
          discountAmount: priced.discountAmount,
        },
      },
    });
  });

  const notifyUrl = `${env.APP_URL}/api/webhooks/cinetpay`;
  const returnUrl = `${env.APP_URL}/paiement/retour?tx=${encodeURIComponent(transactionId)}`;

  const provider = getPaymentProvider();
  let paymentUrl: string;
  try {
    const init = await provider.initPayment({
      transactionId,
      amount,
      currency: "XAF",
      description: `AFRIKVITAE ${plan.nameFr}`,
      notifyUrl,
      returnUrl,
      channel: body.channel,
      customer: {
        id: viewer.user.id,
        name: viewer.user.name,
        email: viewer.user.email,
        phone,
      },
      metadata: payment.id,
    });
    paymentUrl = init.paymentUrl;

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        providerPayload: {
          client,
          platform,
          providerRef: init.providerRef,
        },
      },
    });
  } catch (error) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        failureReason: error instanceof Error ? error.message : "Init paiement échouée",
      },
    });
    throw new ValidationError("Impossible d'initialiser le paiement. Réessayez dans un instant.");
  }

  await audit(
    { viewer, request },
    "CHECKOUT_STARTED",
    { type: "Payment", id: payment.id },
    { planCode: plan.code, channel: body.channel, transactionId },
  );

  return {
    paymentId: payment.id,
    transactionId,
    paymentUrl,
  };
}
