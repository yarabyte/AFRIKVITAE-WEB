/**
 * Unique sortie des données candidat vers un tiers — docs/regles-metier.md §4.
 * Les champs email / phone ne sont jamais inclus.
 */

import type {
  TalentCard,
  TalentFull,
  TalentLimited,
  TalentProjection,
  ProjectionLevel,
} from "@/schemas/talent";
import type { Entitlements } from "@/server/policies/entitlements-types";
import { hasFeature } from "@/server/policies/entitlements-types";

export type ProjectableSkill = {
  skillId: string;
  isTop: boolean;
  sortOrder: number;
  skill: { id: string; nameFr: string; nameEn: string };
};

export type ProjectableExperience = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  description: string | null;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
};

export type ProjectableEducation = {
  id: string;
  school: string;
  degree: string;
  field: string | null;
  description: string | null;
  startDate: Date | null;
  endDate: Date | null;
};

export type ProjectableCertification = {
  id: string;
  name: string;
  issuer: string;
  issuedAt: Date;
  expiresAt: Date | null;
  credentialUrl: string | null;
};

export type ProjectableLanguage = {
  languageId: string;
  level: "BASIC" | "INTERMEDIATE" | "FLUENT" | "NATIVE";
  language: { id: string; nameFr: string; nameEn: string };
};

export type ProjectableCandidate = {
  id: string;
  firstName: string;
  lastName: string;
  headline: string | null;
  photoKey: string | null;
  yearsExperience: number;
  summary: string | null;
  availability: "IMMEDIATE" | "NOTICE" | "UNAVAILABLE" | "TO_DEFINE";
  mobilityScope: "LOCAL" | "NATIONAL" | "AFRICA" | "INTERNATIONAL";
  opportunityTypes: Array<
    "EMPLOYMENT" | "MISSION" | "CONSULTING" | "PROJECT" | "FREELANCE" | "PARTNERSHIP"
  >;
  hideExactCity: boolean;
  cvVisibility: "HIDDEN" | "PREMIUM_RECRUITERS" | "ON_ACCEPTED_CONTACT";
  primaryDomain: { id: string; nameFr: string; nameEn: string } | null;
  country: { nameFr: string; iso2: string } | null;
  city: { nameFr: string } | null;
  skills: ProjectableSkill[];
  experiences: ProjectableExperience[];
  educations: ProjectableEducation[];
  certifications: ProjectableCertification[];
  languages: ProjectableLanguage[];
  documents?: Array<{ kind: string; isCurrent: boolean }>;
};

export type ProjectCandidateOptions = {
  level: ProjectionLevel;
  viewerEntitlements?: Entitlements | null;
  hasAcceptedContact?: boolean;
  /** URL signée ou publique de la photo (générée en amont). */
  photoUrl?: string | null;
  matchScore?: number | null;
  matchReasons?: string[];
};

function mapSkill(s: ProjectableSkill) {
  return {
    id: s.skill.id,
    nameFr: s.skill.nameFr,
    nameEn: s.skill.nameEn,
    isTop: s.isTop,
  };
}

function sortedSkills(skills: ProjectableSkill[]) {
  return [...skills].sort((a, b) => {
    if (a.isTop !== b.isTop) return a.isTop ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });
}

function locationOf(candidate: ProjectableCandidate) {
  const hide = candidate.hideExactCity;
  return {
    cityNameFr: hide ? null : (candidate.city?.nameFr ?? null),
    countryNameFr: candidate.country?.nameFr ?? null,
    countryIso2: candidate.country?.iso2 ?? null,
    hideExactCity: hide,
  };
}

function baseFields(
  candidate: ProjectableCandidate,
  options: ProjectCandidateOptions,
): Omit<TalentCard, "level" | "skills"> {
  return {
    id: candidate.id,
    firstName: candidate.firstName,
    lastName: candidate.lastName,
    photoUrl: options.photoUrl ?? null,
    headline: candidate.headline,
    primaryDomain: candidate.primaryDomain,
    yearsExperience: candidate.yearsExperience,
    location: locationOf(candidate),
    availability: candidate.availability,
    matchScore: options.matchScore ?? null,
    matchReasons: options.matchReasons,
  };
}

function hasCurrentCv(candidate: ProjectableCandidate): boolean {
  return (candidate.documents ?? []).some((d) => d.kind === "CV" && d.isCurrent);
}

function canExposeCv(candidate: ProjectableCandidate, options: ProjectCandidateOptions): boolean {
  if (options.level !== "FULL") return false;
  if (!options.viewerEntitlements || !hasFeature(options.viewerEntitlements, "CV_DOWNLOAD")) {
    return false;
  }
  switch (candidate.cvVisibility) {
    case "HIDDEN":
      return false;
    case "PREMIUM_RECRUITERS":
      return true;
    case "ON_ACCEPTED_CONTACT":
      return options.hasAcceptedContact === true;
    default:
      return false;
  }
}

function projectCard(
  candidate: ProjectableCandidate,
  options: ProjectCandidateOptions,
): TalentCard {
  const skills = sortedSkills(candidate.skills).slice(0, 3).map(mapSkill);
  return {
    ...baseFields(candidate, options),
    level: "CARD",
    skills,
  };
}

function projectLimited(
  candidate: ProjectableCandidate,
  options: ProjectCandidateOptions,
): TalentLimited {
  return {
    ...baseFields(candidate, options),
    level: "LIMITED",
    summary: candidate.summary,
    skills: sortedSkills(candidate.skills).map(mapSkill),
    languages: candidate.languages.map((l) => ({
      id: l.language.id,
      nameFr: l.language.nameFr,
      nameEn: l.language.nameEn,
      level: l.level,
    })),
    mobilityScope: candidate.mobilityScope,
    opportunityTypes: candidate.opportunityTypes,
    experiences: candidate.experiences.map((e) => ({
      id: e.id,
      title: e.title,
      company: e.company,
    })),
    educations: candidate.educations.map((e) => ({
      id: e.id,
      school: e.school,
      degree: e.degree,
    })),
    certifications: candidate.certifications.map((c) => ({
      id: c.id,
      name: c.name,
      issuer: c.issuer,
    })),
    hasCv: false,
  };
}

function projectFull(
  candidate: ProjectableCandidate,
  options: ProjectCandidateOptions,
): TalentFull {
  const exposeCv = canExposeCv(candidate, options);
  return {
    ...baseFields(candidate, options),
    level: "FULL",
    summary: candidate.summary,
    skills: sortedSkills(candidate.skills).map(mapSkill),
    languages: candidate.languages.map((l) => ({
      id: l.language.id,
      nameFr: l.language.nameFr,
      nameEn: l.language.nameEn,
      level: l.level,
    })),
    mobilityScope: candidate.mobilityScope,
    opportunityTypes: candidate.opportunityTypes,
    experiences: candidate.experiences.map((e) => ({
      id: e.id,
      title: e.title,
      company: e.company,
      location: e.location,
      description: e.description,
      startDate: e.startDate.toISOString(),
      endDate: e.endDate?.toISOString() ?? null,
      isCurrent: e.isCurrent,
    })),
    educations: candidate.educations.map((e) => ({
      id: e.id,
      school: e.school,
      degree: e.degree,
      field: e.field,
      description: e.description,
      startDate: e.startDate?.toISOString() ?? null,
      endDate: e.endDate?.toISOString() ?? null,
    })),
    certifications: candidate.certifications.map((c) => ({
      id: c.id,
      name: c.name,
      issuer: c.issuer,
      issuedAt: c.issuedAt.toISOString(),
      expiresAt: c.expiresAt?.toISOString() ?? null,
      credentialUrl: c.credentialUrl,
    })),
    hasCv: exposeCv && hasCurrentCv(candidate),
    cvVisibility: candidate.cvVisibility,
  };
}

/**
 * Projette un candidat selon le niveau CARD | LIMITED | FULL.
 * Ne renvoie jamais email ni phone.
 */
export function projectCandidate(
  candidate: ProjectableCandidate,
  options: ProjectCandidateOptions,
): TalentProjection {
  switch (options.level) {
    case "CARD":
      return projectCard(candidate, options);
    case "LIMITED":
      return projectLimited(candidate, options);
    case "FULL":
      return projectFull(candidate, options);
    default: {
      const _exhaustive: never = options.level;
      return _exhaustive;
    }
  }
}

/** Indique si le CV est téléchargeable pour ce viewer (hors projection). */
export function canDownloadCandidateCv(
  candidate: Pick<ProjectableCandidate, "cvVisibility"> & { hasCurrentCv?: boolean },
  entitlements: Entitlements,
  hasAcceptedContact: boolean,
): boolean {
  if (!hasFeature(entitlements, "CV_DOWNLOAD")) return false;
  if (candidate.hasCurrentCv === false) return false;
  switch (candidate.cvVisibility) {
    case "HIDDEN":
      return false;
    case "PREMIUM_RECRUITERS":
      return true;
    case "ON_ACCEPTED_CONTACT":
      return hasAcceptedContact;
    default:
      return false;
  }
}
