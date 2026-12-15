import { z } from "zod";

export const checkoutChannelSchema = z.enum(["MOBILE_MONEY", "CARD"]);

export const checkoutBodySchema = z
  .object({
    planCode: z.string().min(1),
    channel: checkoutChannelSchema,
    phone: z.string().trim().optional(),
    offerId: z.string().min(1).optional(),
    promoCode: z.string().trim().min(3).max(32).optional(),
  })
  .strict();

export const checkoutResponseSchema = z.object({
  paymentId: z.string(),
  transactionId: z.string(),
  paymentUrl: z.string().url(),
});

export const paymentStatusSchema = z.enum([
  "PENDING",
  "SUCCEEDED",
  "FAILED",
  "CANCELED",
  "EXPIRED",
]);

export const paymentDetailSchema = z.object({
  id: z.string(),
  transactionId: z.string(),
  status: paymentStatusSchema,
  amount: z.number().int(),
  currency: z.string(),
  channel: z.enum(["MOBILE_MONEY", "CARD", "UNKNOWN"]),
  planCode: z.string(),
  planNameFr: z.string(),
  paidAt: z.string().nullable(),
  failureReason: z.string().nullable(),
  invoiceNumber: z.string().nullable(),
  createdAt: z.string(),
});

export const paymentHistoryItemSchema = z.object({
  id: z.string(),
  labelFr: z.string(),
  monthLabelFr: z.string(),
  meansFr: z.string(),
  invoiceId: z.string().nullable(),
  invoiceNumber: z.string().nullable(),
  amount: z.number().int(),
  currency: z.string(),
  amountFormatted: z.string(),
  status: paymentStatusSchema,
  statusBadgeFr: z.string(),
  paidAt: z.string().nullable(),
});

export const paymentsListSchema = z.object({
  items: z.array(paymentHistoryItemSchema),
  nextCursor: z.string().nullable(),
});

export const paymentsQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const subscriptionStatusSchema = z.enum([
  "PENDING_PAYMENT",
  "ACTIVE",
  "EXPIRED",
  "CANCELED",
  "SUSPENDED",
]);

export const subscriptionResponseSchema = z.object({
  id: z.string().nullable(),
  planCode: z.string(),
  planNameFr: z.string(),
  priceAmount: z.number().int(),
  priceFormatted: z.string(),
  interval: z.enum(["NONE", "MONTH", "YEAR", "ONE_TIME"]),
  status: subscriptionStatusSchema,
  currentPeriodEnd: z.string().nullable(),
  renewalLabelFr: z.string().nullable(),
  cancelAtPeriodEnd: z.boolean(),
  disclaimerFr: z.string(),
});

export type PaymentHistoryItem = z.infer<typeof paymentHistoryItemSchema>;
export type SubscriptionResponse = z.infer<typeof subscriptionResponseSchema>;
export type PaymentsList = z.infer<typeof paymentsListSchema>;

export const cancelSubscriptionResponseSchema = z.object({
  id: z.string(),
  cancelAtPeriodEnd: z.literal(true),
  currentPeriodEnd: z.string(),
});

export const invoicePdfResponseSchema = z.object({
  invoiceId: z.string(),
  number: z.string(),
  downloadUrl: z.string(),
  expiresIn: z.number().int(),
});

export const planAudienceSchema = z.enum(["CANDIDATE", "RECRUITER"]);

export const plansQuerySchema = z.object({
  audience: planAudienceSchema.optional(),
});

export const planItemSchema = z.object({
  code: z.string(),
  audience: planAudienceSchema,
  nameFr: z.string(),
  descriptionFr: z.string(),
  priceAmount: z.number().int(),
  priceFormatted: z.string(),
  interval: z.enum(["NONE", "MONTH", "YEAR", "ONE_TIME"]),
  intervalLabelFr: z.string(),
  benefitsFr: z.array(z.string()),
  disclaimerFr: z.string(),
  isDefaultFree: z.boolean(),
  sortOrder: z.number().int(),
});

export const plansListSchema = z.object({
  items: z.array(planItemSchema),
});

export const DISCLAIMER_FR = "L'abonnement ne garantit ni entretien ni recrutement.";
