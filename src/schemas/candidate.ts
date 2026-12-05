import { z } from "zod";

export const availabilitySchema = z.enum(["IMMEDIATE", "NOTICE", "UNAVAILABLE", "TO_DEFINE"]);

export const mobilityScopeSchema = z.enum(["LOCAL", "NATIONAL", "AFRICA", "INTERNATIONAL"]);

export const opportunityTypeSchema = z.enum([
  "EMPLOYMENT",
  "MISSION",
  "CONSULTING",
  "PROJECT",
  "FREELANCE",
  "PARTNERSHIP",
]);

export const cvVisibilitySchema = z.enum(["HIDDEN", "PREMIUM_RECRUITERS", "ON_ACCEPTED_CONTACT"]);

export const languageLevelSchema = z.enum(["BASIC", "INTERMEDIATE", "FLUENT", "NATIVE"]);

export const updateCandidateProfileInputSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    headline: z.string().trim().max(160).nullable().optional(),
    primaryDomainId: z.string().min(1).nullable().optional(),
    yearsExperience: z.number().int().min(0).max(60).optional(),
    summary: z.string().trim().max(5000).nullable().optional(),
    countryId: z.string().min(1).nullable().optional(),
    cityId: z.string().min(1).nullable().optional(),
    availability: availabilitySchema.optional(),
    noticePeriodDays: z.number().int().min(0).max(365).nullable().optional(),
    availableFrom: z.string().datetime().nullable().optional(),
    mobilityScope: mobilityScopeSchema.optional(),
    opportunityTypes: z.array(opportunityTypeSchema).optional(),
  })
  .strict();

export type UpdateCandidateProfileInput = z.infer<typeof updateCandidateProfileInputSchema>;

export const experienceBodySchema = z.object({
  title: z.string().trim().min(1).max(160),
  company: z.string().trim().min(1).max(160),
  location: z.string().trim().max(160).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().nullable().optional(),
  isCurrent: z.boolean().optional(),
});

export const experiencePatchSchema = experienceBodySchema.partial();

export const educationBodySchema = z.object({
  school: z.string().trim().min(1).max(160),
  degree: z.string().trim().min(1).max(160),
  field: z.string().trim().max(160).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
});

export const educationPatchSchema = educationBodySchema.partial();

export const certificationBodySchema = z.object({
  name: z.string().trim().min(1).max(160),
  issuer: z.string().trim().min(1).max(160),
  issuedAt: z.string().datetime(),
  expiresAt: z.string().datetime().nullable().optional(),
  credentialUrl: z.string().url().nullable().optional(),
});

export const certificationPatchSchema = certificationBodySchema.partial();

export const replaceSkillsBodySchema = z.object({
  skills: z
    .array(
      z.object({
        skillId: z.string().min(1).optional(),
        name: z.string().trim().min(1).max(80).optional(),
        isTop: z.boolean().optional(),
      }),
    )
    .max(40),
});

export const replaceLanguagesBodySchema = z.object({
  languages: z
    .array(
      z.object({
        languageId: z.string().min(1),
        level: languageLevelSchema,
      }),
    )
    .max(20),
});

export const replaceMobilityBodySchema = z.object({
  countryIds: z.array(z.string().min(1)).max(30),
  secondaryDomainIds: z.array(z.string().min(1)).max(5).optional(),
});

export const photoBodySchema = z.object({
  key: z.string().min(3),
});

export const cvUploadBodySchema = z.object({
  key: z.string().min(3),
  fileName: z.string().trim().min(1).max(200),
});

export const visibilityBodySchema = z
  .object({
    isActive: z.boolean().optional(),
    isSearchable: z.boolean().optional(),
    hideExactCity: z.boolean().optional(),
    cvVisibility: cvVisibilitySchema.optional(),
  })
  .strict();

export const accountDeleteBodySchema = z
  .object({
    password: z.string().min(8).optional(),
    otp: z.string().length(6).optional(),
  })
  .refine((v) => Boolean(v.password) || Boolean(v.otp), {
    message: "Indiquez votre mot de passe ou un code OTP.",
  });

export const idParamsSchema = z.object({
  id: z.string().min(1),
});

const labeledRef = z.object({
  id: z.string(),
  code: z.string().optional(),
  nameFr: z.string(),
  nameEn: z.string().optional(),
});

export const completenessSchema = z.object({
  score: z.number().int().min(0).max(100),
  missing: z.array(
    z.object({
      block: z.string(),
      weight: z.number().int(),
      hintFr: z.string(),
    }),
  ),
  topHintFr: z.string().nullable(),
});

export const experienceSchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  location: z.string().nullable(),
  description: z.string().nullable(),
  startDate: z.string(),
  endDate: z.string().nullable(),
  isCurrent: z.boolean(),
});

export const educationSchema = z.object({
  id: z.string(),
  school: z.string(),
  degree: z.string(),
  field: z.string().nullable(),
  description: z.string().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
});

export const certificationSchema = z.object({
  id: z.string(),
  name: z.string(),
  issuer: z.string(),
  issuedAt: z.string(),
  expiresAt: z.string().nullable(),
  credentialUrl: z.string().nullable(),
});

export const candidateProfileResponseSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  headline: z.string().nullable(),
  photoUrl: z.string().nullable(),
  yearsExperience: z.number().int(),
  summary: z.string().nullable(),
  availability: availabilitySchema,
  noticePeriodDays: z.number().int().nullable(),
  availableFrom: z.string().nullable(),
  mobilityScope: mobilityScopeSchema,
  opportunityTypes: z.array(opportunityTypeSchema),
  primaryDomain: labeledRef.nullable(),
  country: labeledRef.nullable(),
  city: labeledRef.nullable(),
  secondaryDomains: z.array(labeledRef),
  skills: z.array(
    z.object({
      id: z.string(),
      skillId: z.string(),
      nameFr: z.string(),
      nameEn: z.string(),
      isTop: z.boolean(),
      isApproved: z.boolean(),
    }),
  ),
  languages: z.array(
    z.object({
      id: z.string(),
      languageId: z.string(),
      code: z.string(),
      nameFr: z.string(),
      level: languageLevelSchema,
    }),
  ),
  mobilityCountries: z.array(labeledRef),
  experiences: z.array(experienceSchema),
  educations: z.array(educationSchema),
  certifications: z.array(certificationSchema),
  badges: z.array(
    z.object({
      kind: z.enum(["IDENTITY", "DIPLOMA", "CERTIFICATION", "EXPERIENCE"]),
      awardedAt: z.string(),
    }),
  ),
  cv: z
    .object({
      fileName: z.string(),
      sizeBytes: z.number().int(),
      uploadedAt: z.string(),
      uploadedAtLabel: z.string(),
    })
    .nullable(),
  completeness: completenessSchema,
  moderationStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  isActive: z.boolean(),
  isSearchable: z.boolean(),
  hideExactCity: z.boolean(),
  cvVisibility: cvVisibilitySchema,
});

export const visibilityResponseSchema = z.object({
  isActive: z.boolean(),
  isSearchable: z.boolean(),
  hideExactCity: z.boolean(),
  cvVisibility: cvVisibilitySchema,
});

export const cvResponseSchema = z.object({
  fileName: z.string(),
  sizeBytes: z.number().int(),
  mimeType: z.string(),
  uploadedAt: z.string(),
  uploadedAtLabel: z.string(),
  versionCount: z.number().int(),
});

export const cvDownloadResponseSchema = z.object({
  downloadUrl: z.string(),
  expiresIn: z.number().int(),
  fileName: z.string(),
});

export const photoResponseSchema = z.object({
  photoUrl: z.string(),
  key: z.string(),
});

export const candidateHomeResponseSchema = z.object({
  identity: z.object({
    firstName: z.string(),
    lastName: z.string(),
    photoUrl: z.string().nullable(),
    availability: availabilitySchema,
    availabilityLabelFr: z.string(),
    city: z.string().nullable(),
    country: z.string().nullable(),
    locationLine: z.string(),
    mobilityScope: mobilityScopeSchema,
    mobilityLabelFr: z.string(),
  }),
  completeness: completenessSchema,
  stats: z.object({
    profileViews30d: z.object({
      count: z.number().int(),
      changePercent: z.number().nullable(),
    }),
    searchAppearances30d: z.object({
      count: z.number().int().nullable(),
      locked: z.boolean(),
    }),
  }),
  unreadNotificationsCount: z.number().int(),
  compatibleOffers: z.array(
    z.object({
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
    }),
  ),
});

export const candidateStatsResponseSchema = z.object({
  profileViews30d: z.object({
    count: z.number().int(),
    changePercent: z.number().nullable(),
  }),
  searchAppearances30d: z.object({
    count: z.number().int().nullable(),
    locked: z.boolean(),
  }),
  days: z.array(
    z.object({
      date: z.string(),
      views: z.number().int(),
      appearances: z.number().int().nullable(),
    }),
  ),
});

export const accountActionResponseSchema = z.object({
  status: z.enum(["ACTIVE", "DEACTIVATED", "DELETED"]),
  message: z.string(),
});

export const okIdSchema = z.object({ id: z.string() });
export const okDeletedSchema = z.object({ deleted: z.literal(true) });
export const listExperiencesSchema = z.object({ items: z.array(experienceSchema) });
export const listEducationsSchema = z.object({ items: z.array(educationSchema) });
export const listCertificationsSchema = z.object({
  items: z.array(certificationSchema),
});
