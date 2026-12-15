import { z } from "zod";

export const adminStatsQuerySchema = z.object({
  preset: z.enum(["7d", "30d", "90d", "custom"]).default("30d"),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

const namedCountSchema = z.object({
  id: z.string().nullable(),
  label: z.string(),
  count: z.number().int().nonnegative(),
});

const dailyCountSchema = z.object({
  date: z.string(),
  count: z.number().int().nonnegative(),
});

const monthlyRevenueSchema = z.object({
  month: z.string(),
  recruiters: z.number().int().nonnegative(),
  candidates: z.number().int().nonnegative(),
  publications: z.number().int().nonnegative(),
});

const activePlanSchema = z.object({
  planCode: z.string(),
  planNameFr: z.string(),
  audience: z.enum(["CANDIDATE", "RECRUITER"]),
  count: z.number().int().nonnegative(),
});

const revenueBreakdownSchema = z.object({
  total: z.number().int().nonnegative(),
  currency: z.literal("XAF"),
  recruiters: z.number().int().nonnegative(),
  candidates: z.number().int().nonnegative(),
  publications: z.number().int().nonnegative(),
});

export const adminStatsResponseSchema = z.object({
  period: z.object({
    preset: z.enum(["7d", "30d", "90d", "custom"]),
    from: z.string(),
    to: z.string(),
  }),
  tiles: z.object({
    candidateSignups: z.number().int().nonnegative(),
    profilesCompleteness80: z.number().int().nonnegative(),
    profilesCompleteness100: z.number().int().nonnegative(),
    activeProfiles: z.number().int().nonnegative(),
    recruiterSignups: z.number().int().nonnegative(),
    verifiedOrganizations: z.number().int().nonnegative(),
    activeSubscriptionsByPlan: z.array(activePlanSchema),
    /** Absent pour MODERATOR. */
    revenue: revenueBreakdownSchema.nullable(),
    conversionRecruiterPercent: z.number().nullable(),
    conversionCandidatePercent: z.number().nullable(),
    searches: z.number().int().nonnegative(),
    profileViews: z.number().int().nonnegative(),
    contactsInitiated: z.number().int().nonnegative(),
    contactAcceptancePercent: z.number().nullable(),
    offersPublished: z.number().int().nonnegative(),
    applicationsPerOffer: z.number().nullable(),
    openReports: z.number().int().nonnegative(),
  }),
  charts: z.object({
    signupsByDay: z.array(dailyCountSchema),
    /** Absent pour MODERATOR. */
    revenueByMonth: z.array(monthlyRevenueSchema).nullable(),
    profilesByDomain: z.array(namedCountSchema),
    profilesByCountry: z.array(namedCountSchema),
  }),
  canViewRevenue: z.boolean(),
});

export type AdminStatsQuery = z.infer<typeof adminStatsQuerySchema>;
export type AdminStatsResponse = z.infer<typeof adminStatsResponseSchema>;
