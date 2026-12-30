import { z } from "zod";

export const offerCompatibilityVerdictSchema = z.enum([
  "RECOMMENDED",
  "POSSIBLE",
  "NOT_RECOMMENDED",
]);

/** `consent: true` est exigé tant que l'accord n'est pas déjà enregistré. */
export const offerCompatibilityBodySchema = z.object({
  consent: z.literal(true).optional(),
});

export const offerCompatibilityResponseSchema = z.object({
  status: z.enum(["READY", "CONSENT_REQUIRED", "UNAVAILABLE"]),
  score: z.number().int().min(0).max(100).nullable(),
  verdict: offerCompatibilityVerdictSchema.nullable(),
  summary: z.string().nullable(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
});

export type OfferCompatibilityBody = z.infer<typeof offerCompatibilityBodySchema>;
export type OfferCompatibilityResponse = z.infer<typeof offerCompatibilityResponseSchema>;
export type OfferCompatibilityVerdict = z.infer<typeof offerCompatibilityVerdictSchema>;
