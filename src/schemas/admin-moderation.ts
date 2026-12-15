import { z } from "zod";

import {
  adminOffsetPaginated,
  adminOffsetQuerySchema,
  adminReasonBodySchema,
} from "@/schemas/admin-common";

export const adminModerationOverviewSchema = z.object({
  pendingProfiles: z.number().int().nonnegative(),
  pendingOffers: z.number().int().nonnegative(),
  openReports: z.number().int().nonnegative(),
});

export type AdminModerationOverview = z.infer<typeof adminModerationOverviewSchema>;

export const adminModerationProfilesQuerySchema = adminOffsetQuerySchema.extend({
  sort: z.enum(["createdAt", "completeness", "updatedAt"]).default("createdAt"),
});

export type AdminModerationProfilesQuery = z.infer<typeof adminModerationProfilesQuerySchema>;

export const adminModerationProfileItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  headline: z.string().nullable(),
  email: z.string(),
  domainLabel: z.string().nullable(),
  completeness: z.number().int(),
  moderationNote: z.string().nullable(),
  updatedAt: z.string(),
  createdAt: z.string(),
});

export const adminModerationProfilesResponseSchema = adminOffsetPaginated(
  adminModerationProfileItemSchema,
);

export type AdminModerationProfilesResponse = z.infer<typeof adminModerationProfilesResponseSchema>;

export const adminModerationOffersQuerySchema = adminOffsetQuerySchema.extend({
  sort: z.enum(["createdAt", "title"]).default("createdAt"),
});

export type AdminModerationOffersQuery = z.infer<typeof adminModerationOffersQuerySchema>;

export const adminModerationOfferItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  organizationId: z.string(),
  organizationName: z.string(),
  orgVerified: z.boolean(),
  domainLabel: z.string().nullable(),
  createdAt: z.string(),
});

export const adminModerationOffersResponseSchema = adminOffsetPaginated(
  adminModerationOfferItemSchema,
);

export const adminModerationReportsQuerySchema = adminOffsetQuerySchema.extend({
  status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "DISMISSED"]).optional(),
  sort: z.enum(["createdAt"]).default("createdAt"),
});

export type AdminModerationReportsQuery = z.infer<typeof adminModerationReportsQuerySchema>;

export const adminModerationReportItemSchema = z.object({
  id: z.string(),
  targetType: z.enum(["CANDIDATE", "ORGANIZATION", "OFFER", "MESSAGE"]),
  targetId: z.string(),
  reason: z.string(),
  details: z.string().nullable(),
  status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "DISMISSED"]),
  reporterEmail: z.string(),
  createdAt: z.string(),
  handledAt: z.string().nullable(),
});

export const adminModerationReportsResponseSchema = adminOffsetPaginated(
  adminModerationReportItemSchema,
);

export type AdminModerationReportsResponse = z.infer<typeof adminModerationReportsResponseSchema>;

export const adminModerationReasonSchema = adminReasonBodySchema;

export const PROFILE_REJECTION_PRESETS = [
  "Informations incomplètes ou incohérentes",
  "Contenu inapproprié",
  "Soupçon de faux profil",
  "CV ou pièces non conformes",
] as const;
