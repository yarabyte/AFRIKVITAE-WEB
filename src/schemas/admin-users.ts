import { z } from "zod";

import {
  adminCsvExportSchema,
  adminOffsetPaginated,
  adminOffsetQuerySchema,
} from "@/schemas/admin-common";

export const userRoleSchema = z.enum([
  "CANDIDATE",
  "RECRUITER",
  "MODERATOR",
  "ADMIN",
  "SUPER_ADMIN",
]);

export const userStatusSchema = z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED", "DELETED"]);

export const adminUsersListQuerySchema = adminOffsetQuerySchema.extend({
  role: userRoleSchema.optional(),
  status: userStatusSchema.optional(),
  createdFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  createdTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  sort: z.enum(["createdAt", "email", "name", "lastSeenAt"]).default("createdAt"),
});

export type AdminUsersListQuery = z.infer<typeof adminUsersListQuerySchema>;

export const adminUserListItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema.nullable(),
  status: userStatusSchema,
  emailVerified: z.boolean(),
  createdAt: z.string(),
  lastSeenAt: z.string().nullable(),
});

export const adminUsersListResponseSchema = adminOffsetPaginated(adminUserListItemSchema);

export type AdminUsersListResponse = z.infer<typeof adminUsersListResponseSchema>;

export const adminUserDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema.nullable(),
  status: userStatusSchema,
  emailVerified: z.boolean(),
  locale: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastSeenAt: z.string().nullable(),
  deletedAt: z.string().nullable(),
  candidateProfileId: z.string().nullable(),
  organizationMemberships: z.array(
    z.object({
      organizationId: z.string(),
      organizationName: z.string(),
      role: z.enum(["OWNER", "MEMBER"]),
    }),
  ),
  sessions: z.array(
    z.object({
      id: z.string(),
      expiresAt: z.string(),
      ipAddress: z.string().nullable(),
      userAgent: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
  notifications: z.array(
    z.object({
      id: z.string(),
      type: z.string(),
      title: z.string(),
      body: z.string(),
      createdAt: z.string(),
      readAt: z.string().nullable(),
    }),
  ),
  auditLogs: z.array(
    z.object({
      id: z.string(),
      action: z.string(),
      entityType: z.string(),
      entityId: z.string().nullable(),
      createdAt: z.string(),
      actorId: z.string().nullable(),
    }),
  ),
});

export type AdminUserDetail = z.infer<typeof adminUserDetailSchema>;

export const adminChangeRoleBodySchema = z.object({
  role: userRoleSchema,
});

export const adminUsersExportSchema = adminCsvExportSchema;
