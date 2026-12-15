import { z } from "zod";

import {
  availabilitySchema,
  mobilityScopeSchema,
  opportunityTypeSchema,
} from "@/schemas/candidate";
import { talentCardSchema, talentFullSchema, talentLimitedSchema } from "@/schemas/talent";

export const entitlementsResponseSchema = z.object({
  planCode: z.string(),
  planName: z.string(),
  status: z.string(),
  periodEnd: z.string().nullable(),
  features: z.record(z.string(), z.boolean()),
  quotas: z.record(
    z.string(),
    z.object({
      limit: z.number().int(),
      used: z.number().int(),
      remaining: z.number().int().nullable(),
    }),
  ),
});

export type EntitlementsResponse = z.infer<typeof entitlementsResponseSchema>;

export const experienceRangeSchema = z.enum(["1-3", "3-5", "5-10", "10+"]);

export const talentSearchQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  domainId: z.string().min(1).optional(),
  subDomainId: z.string().min(1).optional(),
  skillIds: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      return Array.isArray(v)
        ? v
        : v
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }),
  experienceRange: experienceRangeSchema.optional(),
  countryId: z.string().min(1).optional(),
  cityId: z.string().min(1).optional(),
  mobility: z
    .union([z.string(), z.array(mobilityScopeSchema)])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      const arr = Array.isArray(v) ? v : v.split(",").map((s) => s.trim());
      return arr.filter(Boolean) as Array<z.infer<typeof mobilityScopeSchema>>;
    }),
  availability: z
    .union([z.string(), z.array(availabilitySchema)])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      const arr = Array.isArray(v) ? v : v.split(",").map((s) => s.trim());
      return arr.filter(Boolean) as Array<z.infer<typeof availabilitySchema>>;
    }),
  languageIds: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      return Array.isArray(v)
        ? v
        : v
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }),
  opportunityTypes: z
    .union([z.string(), z.array(opportunityTypeSchema)])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      const arr = Array.isArray(v) ? v : v.split(",").map((s) => s.trim());
      return arr.filter(Boolean) as Array<z.infer<typeof opportunityTypeSchema>>;
    }),
  hasCertification: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      return v === true || v === "true";
    }),
  educationLevel: z.string().trim().max(80).optional(),
  sort: z.enum(["relevance", "experience", "availability"]).optional().default("relevance"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export type TalentSearchQuery = z.infer<typeof talentSearchQuerySchema>;

/** Filtres de base autorisés sans ADVANCED_FILTERS. */
export const BASIC_SEARCH_FILTER_KEYS = new Set([
  "q",
  "domainId",
  "availability",
  "countryId",
  "sort",
  "cursor",
  "limit",
]);

export const talentSearchFacetSchema = z.object({
  domainId: z.string().nullable(),
  domainNameFr: z.string().nullable(),
  count: z.number().int(),
});

export const talentSearchResponseSchema = z.object({
  items: z.array(talentCardSchema),
  nextCursor: z.string().nullable(),
  total: z.number().int(),
  truncated: z.boolean(),
  facets: z.array(talentSearchFacetSchema),
});

export type TalentSearchResponse = z.infer<typeof talentSearchResponseSchema>;

export const talentActionsSchema = z.object({
  canDownloadCv: z.boolean(),
  canContact: z.boolean(),
  isFavorite: z.boolean(),
  contactStatus: z.enum(["PENDING", "ACCEPTED", "IGNORED", "BLOCKED", "EXPIRED"]).nullable(),
});

export const talentProfileResponseSchema = z.object({
  talent: z.union([talentLimitedSchema, talentFullSchema]),
  actions: talentActionsSchema,
});

export type TalentProfileResponse = z.infer<typeof talentProfileResponseSchema>;

export const talentCvResponseSchema = z.object({
  downloadUrl: z.string().url(),
  expiresIn: z.number().int(),
  fileName: z.string(),
});

export type TalentCvResponse = z.infer<typeof talentCvResponseSchema>;

export const viewedTalentItemSchema = talentCardSchema.extend({
  viewedAt: z.string(),
  viewLevel: z.enum(["LIMITED", "FULL"]),
});

export const viewedTalentsResponseSchema = z.object({
  items: z.array(viewedTalentItemSchema),
  nextCursor: z.string().nullable(),
});

export const favoriteBodySchema = z.object({
  candidateId: z.string().min(1),
  note: z.string().trim().max(500).nullable().optional(),
  listName: z.string().trim().min(1).max(80).optional().default("Shortlist"),
});

export const favoritesListQuerySchema = z.object({
  listName: z.string().trim().max(80).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const favoritesListResponseSchema = z.object({
  items: z.array(
    talentCardSchema.extend({
      note: z.string().nullable(),
      listName: z.string(),
      favoritedAt: z.string(),
    }),
  ),
  nextCursor: z.string().nullable(),
});

export const organizationResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  sectorDomainId: z.string().nullable(),
  sectorDomainNameFr: z.string().nullable(),
  countryId: z.string().nullable(),
  countryNameFr: z.string().nullable(),
  cityId: z.string().nullable(),
  cityNameFr: z.string().nullable(),
  website: z.string().nullable(),
  description: z.string().nullable(),
  logoUrl: z.string().nullable(),
  verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]),
  memberRole: z.enum(["OWNER", "MEMBER"]),
});

export type OrganizationResponse = z.infer<typeof organizationResponseSchema>;

export const updateOrganizationBodySchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    sectorDomainId: z.string().min(1).nullable().optional(),
    countryId: z.string().min(1).nullable().optional(),
    cityId: z.string().min(1).nullable().optional(),
    website: z.string().url().nullable().optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    logoKey: z.string().min(1).nullable().optional(),
  })
  .strict();

export const teamMemberSchema = z.object({
  userId: z.string(),
  email: z.string().email(),
  name: z.string(),
  role: z.enum(["OWNER", "MEMBER"]),
  createdAt: z.string(),
});

export const teamListResponseSchema = z.object({
  items: z.array(teamMemberSchema),
});

export const inviteTeamBodySchema = z.object({
  email: z.string().email(),
  name: z.string().trim().min(1).max(120).optional(),
});

export const savedSearchCriteriaSchema = z.record(z.string(), z.unknown());

export const savedSearchBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  criteria: savedSearchCriteriaSchema,
  alertEnabled: z.boolean().optional().default(true),
});

export const savedSearchSchema = z.object({
  id: z.string(),
  name: z.string(),
  criteria: savedSearchCriteriaSchema,
  alertEnabled: z.boolean(),
  lastRunAt: z.string().nullable(),
  createdAt: z.string(),
});

export const savedSearchesListResponseSchema = z.object({
  items: z.array(savedSearchSchema),
});
