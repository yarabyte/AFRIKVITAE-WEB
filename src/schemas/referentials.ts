import { z } from "zod";

import { labeledEnumSchema } from "@/schemas/common";

const subDomainSchema = z.object({
  id: z.string(),
  code: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  sortOrder: z.number().int(),
});

const domainSchema = z.object({
  id: z.string(),
  code: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  sortOrder: z.number().int(),
  subDomains: z.array(subDomainSchema),
});

const citySchema = z.object({
  id: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
});

const countrySchema = z.object({
  id: z.string(),
  iso2: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  currency: z.string(),
  zone: z.enum(["CEMAC", "UEMOA", "OTHER_AFRICA", "INTERNATIONAL"]),
  phonePrefix: z.string(),
  cities: z.array(citySchema),
});

const languageSchema = z.object({
  id: z.string(),
  code: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
});

export const referentialsResponseSchema = z.object({
  domains: z.array(domainSchema),
  countries: z.array(countrySchema),
  languages: z.array(languageSchema),
  enums: z.object({
    availability: z.array(labeledEnumSchema),
    mobilityScope: z.array(labeledEnumSchema),
    opportunityType: z.array(labeledEnumSchema),
    languageLevel: z.array(labeledEnumSchema),
    applicationStatusCandidate: z.array(labeledEnumSchema),
    reportReason: z.array(labeledEnumSchema),
    cvVisibility: z.array(labeledEnumSchema),
  }),
});

export const skillsQuerySchema = z.object({
  query: z.string().optional(),
  domainId: z.string().optional(),
});

export const skillItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  isApproved: z.boolean(),
  subDomainId: z.string().nullable(),
});

export const skillsResponseSchema = z.object({
  items: z.array(skillItemSchema),
});
