import { z } from "zod";

export const meResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    name: z.string(),
    emailVerified: z.boolean(),
    role: z.enum(["CANDIDATE", "RECRUITER", "MODERATOR", "ADMIN", "SUPER_ADMIN"]).nullable(),
    status: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED", "DELETED"]),
    locale: z.string(),
    image: z.string().nullable(),
  }),
  candidateProfile: z
    .object({
      id: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      completeness: z.number().int(),
      primaryDomainId: z.string().nullable(),
    })
    .nullable(),
  organization: z
    .object({
      id: z.string(),
      name: z.string(),
      verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]),
      memberRole: z.enum(["OWNER", "MEMBER"]),
    })
    .nullable(),
  entitlements: z.object({
    planCode: z.string().nullable(),
    planNameFr: z.string().nullable(),
    quotas: z.record(z.string(), z.number()),
  }),
  unreadNotificationsCount: z.number().int().nonnegative(),
  features: z.object({
    socialLogin: z.literal(false),
  }),
  onboardingComplete: z.boolean(),
});

export type MeResponse = z.infer<typeof meResponseSchema>;
