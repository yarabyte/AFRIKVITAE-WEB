/**
 * Matching simple et explicable — docs/regles-metier.md §7.
 * Fonction pure : les poids sont injectés (lus depuis AppSetting en amont).
 */

export type MatchingWeights = {
  domain: number;
  skills: number;
  experience: number;
  location: number;
  availability: number;
  languages: number;
  mandatoryCap: number;
};

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  domain: 25,
  skills: 30,
  experience: 15,
  location: 15,
  availability: 10,
  languages: 5,
  mandatoryCap: 40,
};

export type ExperienceRange = "1-3" | "3-5" | "5-10" | "10+";

export type MatchingCriteria = {
  domainId?: string | null;
  skillIds?: string[];
  experienceRange?: ExperienceRange | null;
  experienceMin?: number | null;
  experienceMax?: number | null;
  countryId?: string | null;
  cityId?: string | null;
  languageIds?: string[];
  availability?: Array<"IMMEDIATE" | "NOTICE" | "UNAVAILABLE" | "TO_DEFINE"> | null;
  /** Critères obligatoires : si non satisfaits → score plafonné. */
  mandatory?: Array<"domain" | "skills" | "experience" | "location" | "availability" | "languages">;
};

export type MatchingCandidate = {
  primaryDomainId: string | null;
  secondaryDomainIds?: string[];
  skillIds: string[];
  yearsExperience: number;
  countryId: string | null;
  cityId: string | null;
  mobilityCountryIds?: string[];
  mobilityScope?: "LOCAL" | "NATIONAL" | "AFRICA" | "INTERNATIONAL";
  availability: "IMMEDIATE" | "NOTICE" | "UNAVAILABLE" | "TO_DEFINE";
  languageIds: string[];
};

export type MatchResult = {
  score: number;
  reasons: string[];
};

const EXPERIENCE_BANDS: Array<{ code: ExperienceRange; min: number; max: number }> = [
  { code: "1-3", min: 1, max: 3 },
  { code: "3-5", min: 3, max: 5 },
  { code: "5-10", min: 5, max: 10 },
  { code: "10+", min: 10, max: 99 },
];

function bandIndex(years: number): number {
  if (years >= 10) return 3;
  if (years >= 5) return 2;
  if (years >= 3) return 1;
  if (years >= 1) return 0;
  return -1;
}

function rangeToBandIndex(range: ExperienceRange): number {
  return EXPERIENCE_BANDS.findIndex((b) => b.code === range);
}

function scoreDomain(
  candidate: MatchingCandidate,
  criteria: MatchingCriteria,
  weight: number,
): { points: number; reason: string | null; ok: boolean } {
  if (!criteria.domainId) return { points: weight, reason: null, ok: true };
  if (candidate.primaryDomainId === criteria.domainId) {
    return { points: weight, reason: "Domaine principal identique", ok: true };
  }
  if (candidate.secondaryDomainIds?.includes(criteria.domainId)) {
    return {
      points: Math.round(weight * 0.48),
      reason: "Domaine secondaire correspondant",
      ok: true,
    };
  }
  return { points: 0, reason: null, ok: false };
}

function scoreSkills(
  candidate: MatchingCandidate,
  criteria: MatchingCriteria,
  weight: number,
): { points: number; reason: string | null; ok: boolean } {
  const required = criteria.skillIds ?? [];
  if (required.length === 0) return { points: weight, reason: null, ok: true };
  const set = new Set(candidate.skillIds);
  const matched = required.filter((id) => set.has(id)).length;
  const ratio = matched / required.length;
  const points = Math.round(weight * ratio);
  const reason =
    matched > 0
      ? `${matched}/${required.length} compétence${required.length > 1 ? "s" : ""}`
      : null;
  return { points, reason, ok: matched === required.length };
}

function scoreExperience(
  candidate: MatchingCandidate,
  criteria: MatchingCriteria,
  weight: number,
): { points: number; reason: string | null; ok: boolean } {
  let targetBand: number | null = null;
  if (criteria.experienceRange) {
    targetBand = rangeToBandIndex(criteria.experienceRange);
  } else if (criteria.experienceMin != null || criteria.experienceMax != null) {
    const mid =
      ((criteria.experienceMin ?? 0) + (criteria.experienceMax ?? criteria.experienceMin ?? 0)) / 2;
    targetBand = bandIndex(mid);
  } else {
    return { points: weight, reason: null, ok: true };
  }

  if (targetBand < 0) return { points: 0, reason: null, ok: false };

  const candBand = bandIndex(candidate.yearsExperience);
  if (candBand === targetBand) {
    return { points: weight, reason: "Expérience dans la fourchette", ok: true };
  }
  if (Math.abs(candBand - targetBand) === 1) {
    return {
      points: Math.round(weight * (7 / 15)),
      reason: "Expérience proche de la fourchette",
      ok: true,
    };
  }
  return { points: 0, reason: null, ok: false };
}

function scoreLocation(
  candidate: MatchingCandidate,
  criteria: MatchingCriteria,
  weight: number,
): { points: number; reason: string | null; ok: boolean } {
  if (!criteria.cityId && !criteria.countryId) {
    return { points: weight, reason: null, ok: true };
  }
  if (criteria.cityId && candidate.cityId === criteria.cityId) {
    return { points: weight, reason: "Même ville", ok: true };
  }
  if (criteria.countryId && candidate.countryId === criteria.countryId) {
    return { points: Math.round(weight * (10 / 15)), reason: "Même pays", ok: true };
  }
  if (criteria.countryId && candidate.mobilityCountryIds?.includes(criteria.countryId)) {
    return {
      points: Math.round(weight * (8 / 15)),
      reason: "Pays dans la mobilité",
      ok: true,
    };
  }
  return { points: 0, reason: null, ok: false };
}

function scoreAvailability(
  candidate: MatchingCandidate,
  criteria: MatchingCriteria,
  weight: number,
): { points: number; reason: string | null; ok: boolean } {
  const wanted = criteria.availability;
  if (!wanted || wanted.length === 0) {
    // Score intrinsèque selon disponibilité
    const intrinsic: Record<string, number> = {
      IMMEDIATE: 1,
      NOTICE: 0.6,
      TO_DEFINE: 0.3,
      UNAVAILABLE: 0,
    };
    const ratio = intrinsic[candidate.availability] ?? 0;
    const points = Math.round(weight * ratio);
    const reason =
      candidate.availability === "IMMEDIATE"
        ? "Disponible immédiatement"
        : candidate.availability === "NOTICE"
          ? "Sous préavis"
          : null;
    return { points, reason, ok: candidate.availability !== "UNAVAILABLE" };
  }
  if (wanted.includes(candidate.availability)) {
    const intrinsic: Record<string, number> = {
      IMMEDIATE: 1,
      NOTICE: 0.6,
      TO_DEFINE: 0.3,
      UNAVAILABLE: 0,
    };
    return {
      points: Math.round(weight * (intrinsic[candidate.availability] ?? 0)),
      reason:
        candidate.availability === "IMMEDIATE"
          ? "Disponible immédiatement"
          : "Disponibilité compatible",
      ok: true,
    };
  }
  return { points: 0, reason: null, ok: false };
}

function scoreLanguages(
  candidate: MatchingCandidate,
  criteria: MatchingCriteria,
  weight: number,
): { points: number; reason: string | null; ok: boolean } {
  const required = criteria.languageIds ?? [];
  if (required.length === 0) return { points: weight, reason: null, ok: true };
  const set = new Set(candidate.languageIds);
  const all = required.every((id) => set.has(id));
  if (all) {
    return { points: weight, reason: "Langues requises présentes", ok: true };
  }
  const matched = required.filter((id) => set.has(id)).length;
  return {
    points: Math.round(weight * (matched / required.length)),
    reason: matched > 0 ? `${matched}/${required.length} langue(s)` : null,
    ok: false,
  };
}

/**
 * Calcule le score de pertinence (0–100) et les raisons affichables.
 */
export function scoreCandidate(
  candidate: MatchingCandidate,
  criteria: MatchingCriteria,
  weights: MatchingWeights = DEFAULT_MATCHING_WEIGHTS,
): MatchResult {
  const parts = {
    domain: scoreDomain(candidate, criteria, weights.domain),
    skills: scoreSkills(candidate, criteria, weights.skills),
    experience: scoreExperience(candidate, criteria, weights.experience),
    location: scoreLocation(candidate, criteria, weights.location),
    availability: scoreAvailability(candidate, criteria, weights.availability),
    languages: scoreLanguages(candidate, criteria, weights.languages),
  };

  let score = Object.values(parts).reduce((sum, p) => sum + p.points, 0);
  const reasons = Object.values(parts)
    .map((p) => p.reason)
    .filter((r): r is string => Boolean(r));

  const mandatory = criteria.mandatory ?? [];
  for (const key of mandatory) {
    if (!parts[key].ok) {
      score = Math.min(score, weights.mandatoryCap);
      reasons.push(`Critère obligatoire non satisfait : ${key}`);
      break;
    }
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    reasons,
  };
}
