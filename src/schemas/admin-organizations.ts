import { z } from "zod";

import {
  adminCsvExportSchema,
  adminOffsetPaginated,
  adminOffsetQuerySchema,
} from "@/schemas/admin-common";

export const orgVerificationStatusSchema = z.enum(["PENDING", "VERIFIED", "REJECTED"]);

export const adminOrganizationsListQuerySchema = adminOffsetQuerySchema.extend({
  verificationStatus: orgVerificationStatusSchema.optional(),
  sort: z.enum(["createdAt", "name"]).default("createdAt"),
});

export type AdminOrganizationsListQuery = z.infer<typeof adminOrganizationsListQuerySchema>;

export const adminOrganizationListItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  sectorLabel: z.string().nullable(),
  countryLabel: z.string().nullable(),
  verificationStatus: orgVerificationStatusSchema,
  planCode: z.string().nullable(),
  planNameFr: z.string().nullable(),
  membersCount: z.number().int(),
  offersCount: z.number().int(),
  createdAt: z.string(),
});

export const adminOrganizationsListResponseSchema = adminOffsetPaginated(
  adminOrganizationListItemSchema,
);

export type AdminOrganizationsListResponse = z.infer<typeof adminOrganizationsListResponseSchema>;

export const adminOrganizationDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  website: z.string().nullable(),
  description: z.string().nullable(),
  professionalEmailDomain: z.string().nullable(),
  sectorLabel: z.string().nullable(),
  countryLabel: z.string().nullable(),
  cityLabel: z.string().nullable(),
  verificationStatus: orgVerificationStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  members: z.array(
    z.object({
      userId: z.string(),
      name: z.string(),
      email: z.string(),
      role: z.enum(["OWNER", "MEMBER"]),
      status: z.string(),
    }),
  ),
  subscription: z
    .object({
      id: z.string(),
      status: z.string(),
      planCode: z.string(),
      planNameFr: z.string(),
      currentPeriodStart: z.string(),
      currentPeriodEnd: z.string(),
      cancelAtPeriodEnd: z.boolean(),
    })
    .nullable(),
  payments: z.array(
    z.object({
      id: z.string(),
      amount: z.number().int(),
      currency: z.string(),
      status: z.string(),
      paidAt: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
  offers: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
  quotas: z.array(
    z.object({
      key: z.string(),
      limit: z.number().int(),
      used: z.number().int(),
    }),
  ),
  contactStats: z.object({
    total: z.number().int(),
    accepted: z.number().int(),
    acceptanceRate: z.number().nullable(),
  }),
  reports: z.array(
    z.object({
      id: z.string(),
      reason: z.string(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
  recruiterPlans: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      nameFr: z.string(),
      interval: z.enum(["MONTH", "YEAR", "ONE_TIME", "NONE"]),
    }),
  ),
});

export type AdminOrganizationDetail = z.infer<typeof adminOrganizationDetailSchema>;

export const adminGrantSubscriptionBodySchema = z.object({
  planId: z.string().min(1),
  reason: z.string().trim().min(3).max(1000),
  extendDays: z.coerce.number().int().min(1).max(366).optional(),
});

export const adminOrganizationsExportSchema = adminCsvExportSchema;
