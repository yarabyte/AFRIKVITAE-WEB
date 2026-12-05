/**
 * Projections candidat vers un tiers (CARD / LIMITED / FULL).
 * Jamais d'e-mail ni de téléphone.
 */

import { z } from "zod";

import {
  availabilitySchema,
  mobilityScopeSchema,
  opportunityTypeSchema,
} from "@/schemas/candidate";

export const projectionLevelSchema = z.enum(["CARD", "LIMITED", "FULL"]);
export type ProjectionLevel = z.infer<typeof projectionLevelSchema>;

const skillRefSchema = z.object({
  id: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  isTop: z.boolean(),
});

const locationSchema = z.object({
  cityNameFr: z.string().nullable(),
  countryNameFr: z.string().nullable(),
  countryIso2: z.string().nullable(),
  hideExactCity: z.boolean(),
});

const domainRefSchema = z
  .object({
    id: z.string(),
    nameFr: z.string(),
    nameEn: z.string(),
  })
  .nullable();

/** Base commune aux trois niveaux. */
const talentBaseSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  photoUrl: z.string().nullable(),
  headline: z.string().nullable(),
  primaryDomain: domainRefSchema,
  yearsExperience: z.number().int(),
  location: locationSchema,
  availability: availabilitySchema,
  matchScore: z.number().int().min(0).max(100).nullable().optional(),
  matchReasons: z.array(z.string()).optional(),
});

export const talentCardSchema = talentBaseSchema.extend({
  level: z.literal("CARD"),
  skills: z.array(skillRefSchema).max(3),
});

export type TalentCard = z.infer<typeof talentCardSchema>;

const experienceLimitedSchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
});

const experienceFullSchema = experienceLimitedSchema.extend({
  location: z.string().nullable(),
  description: z.string().nullable(),
  startDate: z.string(),
  endDate: z.string().nullable(),
  isCurrent: z.boolean(),
});

const educationLimitedSchema = z.object({
  id: z.string(),
  school: z.string(),
  degree: z.string(),
});

const educationFullSchema = educationLimitedSchema.extend({
  field: z.string().nullable(),
  description: z.string().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
});

const certificationLimitedSchema = z.object({
  id: z.string(),
  name: z.string(),
  issuer: z.string(),
});

const certificationFullSchema = certificationLimitedSchema.extend({
  issuedAt: z.string(),
  expiresAt: z.string().nullable(),
  credentialUrl: z.string().nullable(),
});

const languageRefSchema = z.object({
  id: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  level: z.enum(["BASIC", "INTERMEDIATE", "FLUENT", "NATIVE"]),
});

export const talentLimitedSchema = talentBaseSchema.extend({
  level: z.literal("LIMITED"),
  summary: z.string().nullable(),
  skills: z.array(skillRefSchema),
  languages: z.array(languageRefSchema),
  mobilityScope: mobilityScopeSchema,
  opportunityTypes: z.array(opportunityTypeSchema),
  experiences: z.array(experienceLimitedSchema),
  educations: z.array(educationLimitedSchema),
  certifications: z.array(certificationLimitedSchema),
  hasCv: z.literal(false),
});

export type TalentLimited = z.infer<typeof talentLimitedSchema>;

export const talentFullSchema = talentBaseSchema.extend({
  level: z.literal("FULL"),
  summary: z.string().nullable(),
  skills: z.array(skillRefSchema),
  languages: z.array(languageRefSchema),
  mobilityScope: mobilityScopeSchema,
  opportunityTypes: z.array(opportunityTypeSchema),
  experiences: z.array(experienceFullSchema),
  educations: z.array(educationFullSchema),
  certifications: z.array(certificationFullSchema),
  hasCv: z.boolean(),
  cvVisibility: z.enum(["HIDDEN", "PREMIUM_RECRUITERS", "ON_ACCEPTED_CONTACT"]),
});

export type TalentFull = z.infer<typeof talentFullSchema>;

export const talentProjectionSchema = z.discriminatedUnion("level", [
  talentCardSchema,
  talentLimitedSchema,
  talentFullSchema,
]);

export type TalentProjection = z.infer<typeof talentProjectionSchema>;
