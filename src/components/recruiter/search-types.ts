import type { z } from "zod";

import type { experienceRangeSchema, talentSearchQuerySchema } from "@/schemas/recruiter";

export type ExperienceRange = z.infer<typeof experienceRangeSchema>;

/** Sous-ensemble de filtres gérés par l'UI recherche (brouillon → URL). */
export type TalentSearchFiltersDraft = {
  q?: string;
  domainId?: string;
  experienceRange?: ExperienceRange;
  countryId?: string;
  cityId?: string;
  mobility?: string[];
  availability?: string[];
  languageIds?: string[];
  sort?: z.infer<typeof talentSearchQuerySchema>["sort"];
};

export function draftFromQuery(
  query: z.infer<typeof talentSearchQuerySchema>,
): TalentSearchFiltersDraft {
  return {
    q: query.q,
    domainId: query.domainId,
    experienceRange: query.experienceRange,
    countryId: query.countryId,
    cityId: query.cityId,
    mobility: query.mobility,
    availability: query.availability,
    languageIds: query.languageIds,
    sort: query.sort,
  };
}

export function draftToSearchParams(draft: TalentSearchFiltersDraft): URLSearchParams {
  const params = new URLSearchParams();
  if (draft.q?.trim()) params.set("q", draft.q.trim());
  if (draft.domainId) params.set("domainId", draft.domainId);
  if (draft.experienceRange) params.set("experienceRange", draft.experienceRange);
  if (draft.countryId) params.set("countryId", draft.countryId);
  if (draft.cityId) params.set("cityId", draft.cityId);
  if (draft.mobility?.length) params.set("mobility", draft.mobility.join(","));
  if (draft.availability?.length) params.set("availability", draft.availability.join(","));
  if (draft.languageIds?.length) params.set("languageIds", draft.languageIds.join(","));
  if (draft.sort && draft.sort !== "relevance") params.set("sort", draft.sort);
  return params;
}

export function criteriaFromDraft(draft: TalentSearchFiltersDraft): Record<string, unknown> {
  const criteria: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(draft)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    criteria[key] = value;
  }
  return criteria;
}
