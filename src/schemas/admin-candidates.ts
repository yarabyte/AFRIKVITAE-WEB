import { z } from "zod";

import {
  adminCsvExportSchema,
  adminOffsetPaginated,
  adminOffsetQuerySchema,
} from "@/schemas/admin-common";

export const moderationStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]);
export const cvVisibilitySchema = z.enum(["HIDDEN", "PREMIUM_RECRUITERS", "ON_ACCEPTED_CONTACT"]);

export const adminCandidatesListQuerySchema = adminOffsetQuerySchema.extend({
  moderationStatus: moderationStatusSchema.optional(),
  sort: z.enum(["createdAt", "completeness", "lastName", "moderationStatus"]).default("createdAt"),
});

export type AdminCandidatesListQuery = z.infer<typeof adminCandidatesListQuerySchema>;

export const adminCandidateListItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  headline: z.string().nullable(),
  domainLabel: z.string().nullable(),
  cityLabel: z.string().nullable(),
  countryLabel: z.string().nullable(),
  completeness: z.number().int(),
  moderationStatus: moderationStatusSchema,
  isSearchable: z.boolean(),
  cvVisibility: cvVisibilitySchema,
  badges: z.array(z.string()),
  createdAt: z.string(),
});

export const adminCandidatesListResponseSchema = adminOffsetPaginated(adminCandidateListItemSchema);

export type AdminCandidatesListResponse = z.infer<typeof adminCandidatesListResponseSchema>;

export const adminCandidateDetailSchema = z.object({
  id: z.string(),
  userId: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  headline: z.string().nullable(),
  summary: z.string().nullable(),
  yearsExperience: z.number().int(),
  completeness: z.number().int(),
  moderationStatus: moderationStatusSchema,
  moderationNote: z.string().nullable(),
  isActive: z.boolean(),
  isSearchable: z.boolean(),
  cvVisibility: cvVisibilitySchema,
  hideExactCity: z.boolean(),
  availability: z.string(),
  domainLabel: z.string().nullable(),
  cityLabel: z.string().nullable(),
  countryLabel: z.string().nullable(),
  badges: z.array(
    z.object({
      kind: z.string(),
      awardedAt: z.string(),
    }),
  ),
  hasCurrentCv: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  applications: z.array(
    z.object({
      id: z.string(),
      offerTitle: z.string(),
      organizationName: z.string(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
  contactRequests: z.array(
    z.object({
      id: z.string(),
      organizationName: z.string(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
  reports: z.array(
    z.object({
      id: z.string(),
      reason: z.string(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
});

export type AdminCandidateDetail = z.infer<typeof adminCandidateDetailSchema>;

export const adminCandidateCvResponseSchema = z.object({
  downloadUrl: z.string().url(),
  expiresIn: z.number().int(),
  fileName: z.string(),
});

export const adminCandidatesExportSchema = adminCsvExportSchema;
