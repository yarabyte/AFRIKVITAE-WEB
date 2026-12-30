import { z } from "zod";

import { languageLevelSchema } from "@/schemas/candidate";

/** Accord explicite du candidat, exigé avant tout envoi du CV au fournisseur d'IA. */
export const cvAnalyzeBodySchema = z.object({
  consent: z.literal(true, "Votre accord est nécessaire pour analyser le CV."),
});

const partialMonth = z
  .string()
  .nullable()
  .describe("`AAAA-MM`, ou `AAAA` si le CV ne précise pas le mois, ou null si absent.");

const partialDay = z
  .string()
  .nullable()
  .describe("`AAAA-MM-JJ`, `AAAA-MM` ou `AAAA` selon la précision du CV, ou null si absent.");

/**
 * Propositions issues du CV, à faire valider par le candidat.
 * `title`, `company`, `school`… peuvent être vides quand le CV ne les donne pas.
 */
export const cvSuggestionsSchema = z.object({
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  headline: z.string().nullable(),
  summary: z.string().nullable(),
  yearsExperience: z.number().int().min(0).max(60).nullable(),
  primaryDomainId: z.string().nullable(),
  countryId: z.string().nullable(),
  cityId: z.string().nullable(),
  skills: z.array(z.object({ skillId: z.string().nullable(), name: z.string() })),
  languages: z.array(z.object({ languageId: z.string(), level: languageLevelSchema.nullable() })),
  experiences: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      location: z.string().nullable(),
      description: z.string().nullable(),
      startMonth: partialMonth,
      endMonth: partialMonth,
      isCurrent: z.boolean(),
    }),
  ),
  educations: z.array(
    z.object({
      school: z.string(),
      degree: z.string(),
      field: z.string().nullable(),
      startMonth: partialMonth,
      endMonth: partialMonth,
    }),
  ),
  certifications: z.array(
    z.object({
      name: z.string(),
      issuer: z.string(),
      issuedOn: partialDay,
      expiresOn: partialDay,
    }),
  ),
});

export type CvSuggestions = z.infer<typeof cvSuggestionsSchema>;

export const cvAnalysisResponseSchema = z.object({
  status: z.enum(["READY", "UNREADABLE", "UNAVAILABLE"]),
  suggestions: cvSuggestionsSchema.nullable(),
});

export type CvAnalysisResponse = z.infer<typeof cvAnalysisResponseSchema>;
