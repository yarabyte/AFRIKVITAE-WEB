import { z } from "zod";

export const PLAN_INTERVALS = ["NONE", "MONTH", "YEAR", "ONE_TIME"] as const;
export const PLAN_AUDIENCES = ["CANDIDATE", "RECRUITER"] as const;

/** Clés quotas / features — docs/regles-metier.md §3. */
export const RECRUITER_PLAN_KEYS = [
  "PROFILE_VIEWS_PER_MONTH",
  "SEARCH_RESULTS_MAX",
  "ADVANCED_FILTERS",
  "CV_DOWNLOAD",
  "MESSAGING",
  "CONTACT_REQUESTS_PER_MONTH",
  "FAVORITES_MAX",
  "SAVED_SEARCH_ALERTS",
  "JOB_POSTS_ACTIVE_MAX",
  "TEAM_MEMBERS_MAX",
  "PRIORITY_SUPPORT",
] as const;

export const CANDIDATE_PLAN_KEYS = [
  "APPLY_TO_OFFERS",
  "VISIBILITY_STATS",
  "INSTANT_ALERTS",
  "PROFILE_DIAGNOSIS",
  "EARLY_ACCESS_OFFERS",
] as const;

export const BOOLEAN_PLAN_KEYS = new Set<string>([
  "ADVANCED_FILTERS",
  "CV_DOWNLOAD",
  "MESSAGING",
  "PRIORITY_SUPPORT",
  "APPLY_TO_OFFERS",
  "VISIBILITY_STATS",
  "INSTANT_ALERTS",
  "PROFILE_DIAGNOSIS",
  "EARLY_ACCESS_OFFERS",
]);

export const QUOTA_KEY_LABELS_FR: Record<string, string> = {
  PROFILE_VIEWS_PER_MONTH: "Fiches talent / mois",
  SEARCH_RESULTS_MAX: "Résultats max par recherche",
  ADVANCED_FILTERS: "Filtres avancés",
  CV_DOWNLOAD: "Téléchargement CV",
  MESSAGING: "Messagerie",
  CONTACT_REQUESTS_PER_MONTH: "Sollicitations / mois",
  FAVORITES_MAX: "Favoris max",
  SAVED_SEARCH_ALERTS: "Alertes de recherche",
  JOB_POSTS_ACTIVE_MAX: "Offres actives max",
  TEAM_MEMBERS_MAX: "Membres d'équipe max",
  PRIORITY_SUPPORT: "Support prioritaire",
  APPLY_TO_OFFERS: "Candidature aux offres",
  VISIBILITY_STATS: "Stats de visibilité",
  INSTANT_ALERTS: "Alertes immédiates",
  PROFILE_DIAGNOSIS: "Diagnostic de profil",
  EARLY_ACCESS_OFFERS: "Accès anticipé aux offres",
};

export function quotaKeysForAudience(audience: "CANDIDATE" | "RECRUITER"): readonly string[] {
  return audience === "CANDIDATE" ? CANDIDATE_PLAN_KEYS : RECRUITER_PLAN_KEYS;
}

const quotaValueSchema = z.number().int().min(-1);

export const adminPlanQuotaSchema = z.object({
  key: z.string().min(1),
  value: quotaValueSchema,
});

export const adminPlanUpsertSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2)
      .max(64)
      .regex(/^[A-Z][A-Z0-9_]*$/, "Code en MAJUSCULES_AVEC_UNDERSCORES."),
    audience: z.enum(PLAN_AUDIENCES),
    nameFr: z.string().trim().min(2).max(120),
    nameEn: z.string().trim().min(2).max(120),
    descriptionFr: z.string().trim().min(2).max(2000),
    priceAmount: z
      .number()
      .int()
      .min(0)
      .refine((n) => n % 5 === 0, "Le prix XAF doit être un multiple de 5."),
    interval: z.enum(PLAN_INTERVALS),
    isActive: z.boolean(),
    sortOrder: z.number().int().min(0).max(9999),
    isDefaultFree: z.boolean(),
    quotas: z.array(adminPlanQuotaSchema).min(1),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const adminPlanUpdateSchema = adminPlanUpsertSchema
  .omit({ code: true, audience: true })
  .extend({
    id: z.string().min(1),
  })
  .strict();

export const adminPromoCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3)
      .max(32)
      .transform((v) => v.toUpperCase()),
    discountType: z.enum(["PERCENT", "AMOUNT"]),
    discountValue: z.number().int().positive(),
    planId: z.string().min(1).nullable().optional(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    maxRedemptions: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.discountType === "PERCENT" && val.discountValue > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: "Un pourcentage ne peut pas dépasser 100.",
      });
    }
    if (val.discountType === "AMOUNT" && val.discountValue % 5 !== 0) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: "Le montant XAF doit être un multiple de 5.",
      });
    }
    if (new Date(val.endsAt) <= new Date(val.startsAt)) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "La date de fin doit être après la date de début.",
      });
    }
  });

export type AdminPlanUpsertInput = z.infer<typeof adminPlanUpsertSchema>;
export type AdminPlanUpdateInput = z.infer<typeof adminPlanUpdateSchema>;
export type AdminPromoCreateInput = z.infer<typeof adminPromoCreateSchema>;
