import { z } from "zod";

import { userRoleSchema, userStatusSchema } from "@/schemas/admin-users";

export const adminStaffRoleSchema = z.enum(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

export const adminTeamMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: adminStaffRoleSchema,
  status: userStatusSchema,
  emailVerified: z.boolean(),
  createdAt: z.string(),
  lastSeenAt: z.string().nullable(),
});

export const adminTeamListResponseSchema = z.object({
  items: z.array(adminTeamMemberSchema),
});

export type AdminTeamListResponse = z.infer<typeof adminTeamListResponseSchema>;

export const adminInviteBodySchema = z.object({
  email: z.string().trim().email().max(255),
  name: z.string().trim().min(1).max(120).optional(),
  role: z.enum(["MODERATOR", "ADMIN"]),
});

export const adminChangeStaffRoleBodySchema = z.object({
  role: adminStaffRoleSchema,
});

export { userRoleSchema };
