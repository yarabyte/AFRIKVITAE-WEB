import { z } from "zod";

import {
  adminCsvExportSchema,
  adminOffsetPaginated,
  adminOffsetQuerySchema,
} from "@/schemas/admin-common";

export const offerStatusSchema = z.enum([
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "SUSPENDED",
  "CLOSED",
  "EXPIRED",
]);

export const adminOffersListQuerySchema = adminOffsetQuerySchema.extend({
  status: offerStatusSchema.optional(),
  sort: z.enum(["createdAt", "publishedAt", "title"]).default("createdAt"),
});

export type AdminOffersListQuery = z.infer<typeof adminOffersListQuerySchema>;

export const adminOfferListItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  organizationId: z.string(),
  organizationName: z.string(),
  status: offerStatusSchema,
  diffusionMode: z.enum(["PUBLIC_TARGETED", "CONFIDENTIAL"]),
  domainLabel: z.string().nullable(),
  countryLabel: z.string().nullable(),
  applicationsCount: z.number().int(),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
});

export const adminOffersListResponseSchema = adminOffsetPaginated(adminOfferListItemSchema);

export type AdminOffersListResponse = z.infer<typeof adminOffersListResponseSchema>;

export const adminOfferDetailSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  opportunityType: z.string(),
  status: offerStatusSchema,
  diffusionMode: z.enum(["PUBLIC_TARGETED", "CONFIDENTIAL"]),
  organizationId: z.string(),
  organizationName: z.string(),
  createdById: z.string(),
  createdByName: z.string(),
  domainLabel: z.string().nullable(),
  cityLabel: z.string().nullable(),
  countryLabel: z.string().nullable(),
  remote: z.boolean(),
  experienceMin: z.number().int(),
  experienceMax: z.number().int().nullable(),
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  applicationsCount: z.number().int(),
  applications: z.array(
    z.object({
      id: z.string(),
      candidateName: z.string(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
});

export type AdminOfferDetail = z.infer<typeof adminOfferDetailSchema>;

export const adminOffersExportSchema = adminCsvExportSchema;
