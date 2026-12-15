import { z } from "zod";

export const onboardingRoleBodySchema = z
  .object({
    role: z.enum(["CANDIDATE", "RECRUITER"]),
    primaryDomainId: z.string().min(1).optional(),
    organizationName: z.string().trim().min(2).max(120).optional(),
    sectorDomainId: z.string().min(1).optional(),
    countryId: z.string().min(1).optional(),
    cityId: z.string().min(1).optional(),
    website: z.string().trim().max(200).optional(),
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.role === "CANDIDATE" && !value.primaryDomainId) {
      ctx.addIssue({
        code: "custom",
        path: ["primaryDomainId"],
        message: "Le domaine d'expertise principal est requis pour un candidat.",
      });
    }
    if (value.role === "RECRUITER" && !value.organizationName) {
      ctx.addIssue({
        code: "custom",
        path: ["organizationName"],
        message: "Le nom de l'organisation est requis pour un recruteur.",
      });
    }
  });

export const onboardingRoleResponseSchema = z.object({
  role: z.enum(["CANDIDATE", "RECRUITER"]),
  candidateProfileId: z.string().nullable(),
  organizationId: z.string().nullable(),
  created: z.boolean(),
});

export type OnboardingRoleBody = z.infer<typeof onboardingRoleBodySchema>;
