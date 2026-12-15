import { z } from "zod";

import { mobilityScopeSchema, opportunityTypeSchema } from "@/schemas/candidate";
import { talentCardSchema } from "@/schemas/talent";

export const offerStatusSchema = z.enum([
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "SUSPENDED",
  "CLOSED",
  "EXPIRED",
]);

export const offerDiffusionModeSchema = z.enum(["PUBLIC_TARGETED", "CONFIDENTIAL"]);

export const applicationStatusSchema = z.enum([
  "SUBMITTED",
  "IN_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "HIRED",
  "WITHDRAWN",
]);

export const offerSkillInputSchema = z.object({
  skillId: z.string().min(1),
  isMandatory: z.boolean().optional().default(false),
});

export const offerLanguageInputSchema = z.object({
  languageId: z.string().min(1),
  isMandatory: z.boolean().optional().default(false),
});

export const createOfferBodySchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(20_000),
    opportunityType: opportunityTypeSchema,
    domainId: z.string().min(1).nullable().optional(),
    experienceMin: z.number().int().min(0).max(60).optional().default(0),
    experienceMax: z.number().int().min(0).max(60).nullable().optional(),
    qualifications: z.string().trim().max(5000).nullable().optional(),
    countryId: z.string().min(1).nullable().optional(),
    cityId: z.string().min(1).nullable().optional(),
    remote: z.boolean().optional().default(false),
    mobilityScope: mobilityScopeSchema.nullable().optional(),
    startDate: z.string().datetime().nullable().optional(),
    deadline: z.string().datetime().nullable().optional(),
    requiredDocuments: z
      .array(z.enum(["CV", "COVER_LETTER", "PORTFOLIO", "DIPLOMA", "OTHER"]))
      .optional()
      .default(["CV"]),
    diffusionMode: offerDiffusionModeSchema.optional().default("PUBLIC_TARGETED"),
    earlyAccessPremium: z.boolean().optional().default(false),
    skills: z.array(offerSkillInputSchema).optional().default([]),
    languages: z.array(offerLanguageInputSchema).optional().default([]),
  })
  .strict();

export const updateOfferBodySchema = createOfferBodySchema.partial().strict();

export type CreateOfferBody = z.infer<typeof createOfferBodySchema>;
export type UpdateOfferBody = z.infer<typeof updateOfferBodySchema>;

const offerSkillSchema = z.object({
  skillId: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  isMandatory: z.boolean(),
});

const offerLanguageSchema = z.object({
  languageId: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  isMandatory: z.boolean(),
});

export const offerDetailSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  opportunityType: opportunityTypeSchema,
  domainId: z.string().nullable(),
  domainNameFr: z.string().nullable(),
  experienceMin: z.number().int(),
  experienceMax: z.number().int().nullable(),
  qualifications: z.string().nullable(),
  countryId: z.string().nullable(),
  countryNameFr: z.string().nullable(),
  cityId: z.string().nullable(),
  cityNameFr: z.string().nullable(),
  remote: z.boolean(),
  mobilityScope: mobilityScopeSchema.nullable(),
  startDate: z.string().nullable(),
  deadline: z.string().nullable(),
  requiredDocuments: z.array(z.string()),
  diffusionMode: offerDiffusionModeSchema,
  status: offerStatusSchema,
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  earlyAccessPremium: z.boolean(),
  paidByPaymentId: z.string().nullable(),
  organizationId: z.string(),
  organizationName: z.string(),
  skills: z.array(offerSkillSchema),
  languages: z.array(offerLanguageSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type OfferDetail = z.infer<typeof offerDetailSchema>;

export const recruiterOfferListItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: offerStatusSchema,
  diffusionMode: offerDiffusionModeSchema,
  badge: z.enum([
    "Active",
    "Confidentielle",
    "Brouillon",
    "En validation",
    "Suspendue",
    "Clôturée",
    "Expirée",
  ]),
  applicationsCount: z.number().int(),
  highMatchCount: z.number().int(),
  confidentialShortlistCount: z.number().int(),
  cityNameFr: z.string().nullable(),
  expiresAt: z.string().nullable(),
  expiresInDays: z.number().int().nullable(),
  publishedAt: z.string().nullable(),
  opportunityType: opportunityTypeSchema,
});

export type RecruiterOfferListItem = z.infer<typeof recruiterOfferListItemSchema>;

export const recruiterOffersListResponseSchema = z.object({
  items: z.array(recruiterOfferListItemSchema),
  nextCursor: z.string().nullable(),
});

export type RecruiterOffersListResponse = z.infer<typeof recruiterOffersListResponseSchema>;

export const recruiterOffersQuerySchema = z.object({
  status: offerStatusSchema.optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const offerActionResponseSchema = z.object({
  id: z.string(),
  status: offerStatusSchema,
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
});

/** Vue candidat / publique d'une offre (sans données sensibles org). */
export const publicOfferDetailSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  opportunityType: opportunityTypeSchema,
  domainId: z.string().nullable(),
  domainNameFr: z.string().nullable(),
  experienceMin: z.number().int(),
  experienceMax: z.number().int().nullable(),
  qualifications: z.string().nullable(),
  countryNameFr: z.string().nullable(),
  cityNameFr: z.string().nullable(),
  remote: z.boolean(),
  mobilityScope: mobilityScopeSchema.nullable(),
  startDate: z.string().nullable(),
  deadline: z.string().nullable(),
  requiredDocuments: z.array(z.string()),
  earlyAccessPremium: z.boolean(),
  publishedAt: z.string().nullable(),
  organizationName: z.string(),
  organizationVerified: z.boolean(),
  skills: z.array(offerSkillSchema),
  languages: z.array(offerLanguageSchema),
  matchScore: z.number().int().nullable().optional(),
  matchReasons: z.array(z.string()).optional(),
  hasApplied: z.boolean().optional(),
});

export type PublicOfferDetail = z.infer<typeof publicOfferDetailSchema>;

export const candidateOfferCardSchema = z.object({
  id: z.string(),
  title: z.string(),
  organizationName: z.string(),
  cityNameFr: z.string().nullable(),
  opportunityType: opportunityTypeSchema,
  domainNameFr: z.string().nullable(),
  excerpt: z.string(),
  publishedAt: z.string().nullable(),
  publishedAgoFr: z.string().nullable(),
  matchScore: z.number().int(),
  matchReasons: z.array(z.string()),
  earlyAccessPremium: z.boolean(),
  action: z.enum(["apply", "view"]),
});

export const candidateOffersQuerySchema = z.object({
  tab: z.enum(["targeted"]).optional().default("targeted"),
  opportunityType: opportunityTypeSchema.optional(),
  domainId: z.string().optional(),
  cityId: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const candidateOffersListResponseSchema = z.object({
  items: z.array(candidateOfferCardSchema),
  nextCursor: z.string().nullable(),
  total: z.number().int(),
});

export const applyOfferBodySchema = z.object({
  coverMessage: z.string().trim().max(5000).nullable().optional(),
  attachmentKeys: z.array(z.string().min(1)).optional().default([]),
});

export const applyOfferResponseSchema = z.object({
  applicationId: z.string(),
  status: applicationStatusSchema,
  matchScore: z.number().int().nullable(),
});

export const applicationEventSchema = z.object({
  id: z.string(),
  type: z.enum(["STATUS_CHANGE", "CV_VIEWED", "MESSAGE_RECEIVED", "FORWARDED", "NOTE"]),
  fromStatus: applicationStatusSchema.nullable(),
  toStatus: applicationStatusSchema.nullable(),
  labelFr: z.string(),
  createdAt: z.string(),
});

export const candidateApplicationListItemSchema = z.object({
  id: z.string(),
  offerId: z.string(),
  offerTitle: z.string(),
  organizationName: z.string(),
  domainNameFr: z.string().nullable(),
  cityNameFr: z.string().nullable(),
  opportunityType: opportunityTypeSchema,
  status: applicationStatusSchema,
  statusLabelFr: z.string(),
  matchScore: z.number().int().nullable(),
  submittedAt: z.string(),
  eventSubtitleFr: z.string().nullable(),
  hasRecruiterReply: z.boolean(),
});

export const candidateApplicationsListResponseSchema = z.object({
  items: z.array(candidateApplicationListItemSchema),
  nextCursor: z.string().nullable(),
  total: z.number().int(),
});

export const candidateApplicationDetailSchema = candidateApplicationListItemSchema.extend({
  coverMessage: z.string().nullable(),
  matchReasons: z.array(z.string()),
  events: z.array(applicationEventSchema),
  offer: publicOfferDetailSchema.omit({ matchScore: true, matchReasons: true, hasApplied: true }),
});

export const recruiterApplicationsQuerySchema = z.object({
  status: applicationStatusSchema.optional(),
  minScore: z.coerce.number().int().min(0).max(100).optional(),
  sort: z.enum(["score", "recent"]).optional().default("score"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const recruiterApplicationItemSchema = z.object({
  id: z.string(),
  status: applicationStatusSchema,
  matchScore: z.number().int().nullable(),
  matchReasons: z.array(z.string()),
  coverMessage: z.string().nullable(),
  recruiterNote: z.string().nullable(),
  submittedAt: z.string(),
  talent: talentCardSchema,
});

export const recruiterApplicationsListResponseSchema = z.object({
  items: z.array(recruiterApplicationItemSchema),
  nextCursor: z.string().nullable(),
});

export const patchApplicationBodySchema = z
  .object({
    status: applicationStatusSchema.optional(),
    recruiterNote: z.string().trim().max(5000).nullable().optional(),
  })
  .strict()
  .refine((v) => v.status !== undefined || v.recruiterNote !== undefined, {
    message: "Indiquez un statut ou une note.",
  });

export const patchApplicationResponseSchema = z.object({
  id: z.string(),
  status: applicationStatusSchema,
  recruiterNote: z.string().nullable(),
  /** W07 : ouvrir une conversation si passage en INTERVIEW. */
  suggestOpenConversation: z.boolean(),
});

export const confidentialShortlistItemSchema = z.object({
  id: z.string(),
  candidateId: z.string(),
  status: z.enum(["PROPOSED", "CANDIDATE_ACCEPTED", "CANDIDATE_DECLINED", "SHARED_WITH_RECRUITER"]),
  note: z.string().nullable(),
  talent: talentCardSchema.nullable(),
  createdAt: z.string(),
});

export const confidentialShortlistResponseSchema = z.object({
  items: z.array(confidentialShortlistItemSchema),
  pendingCount: z.number().int(),
  summaryFr: z.string(),
});

export const compatibleOfferTeaserSchema = z.object({
  id: z.string(),
  title: z.string(),
  organizationName: z.string(),
  cityLabel: z.string().nullable(),
  opportunityType: opportunityTypeSchema,
  domainNameFr: z.string().nullable(),
  excerpt: z.string(),
  publishedAt: z.string().nullable(),
  publishedAgoFr: z.string().nullable(),
  matchPercent: z.number().int(),
  action: z.enum(["apply", "view"]),
});

export const publicOffersListResponseSchema = z.object({
  items: z.array(
    publicOfferDetailSchema
      .omit({
        description: true,
        qualifications: true,
        matchScore: true,
        matchReasons: true,
        hasApplied: true,
        skills: true,
        languages: true,
      })
      .extend({
        excerpt: z.string(),
      }),
  ),
  nextCursor: z.string().nullable(),
});
