import type { TalentSearchQuery, TalentSearchResponse } from "@/schemas/recruiter";
import { BASIC_SEARCH_FILTER_KEYS } from "@/schemas/recruiter";
import type { Viewer } from "@/server/auth/viewer";
import { getEntitlements, requireFeature, searchResultsMax } from "@/server/policies/entitlements";
import { projectCandidate } from "@/server/policies/project-candidate";
import { searchTalentFacets, searchTalents } from "@/server/repositories/talent-search.repository";
import { incrementSearchAppearances } from "@/server/services/candidate-stats.service";
import {
  DEFAULT_MATCHING_WEIGHTS,
  scoreCandidate,
  type MatchingWeights,
} from "@/server/services/matching.service";
import {
  loadCandidatesByIds,
  requireOrganizationId,
  resolvePhotoUrl,
  toMatchingCandidate,
  toProjectable,
} from "@/server/services/recruiter-helpers";
import { getAppSetting } from "@/server/services/settings";

function hasAdvancedFilters(query: TalentSearchQuery): boolean {
  for (const [key, value] of Object.entries(query)) {
    if (BASIC_SEARCH_FILTER_KEYS.has(key)) continue;
    if (value === undefined || value === null) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    return true;
  }
  return false;
}

export async function searchRecruiterTalents(
  viewer: Viewer,
  query: TalentSearchQuery,
): Promise<TalentSearchResponse> {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);

  if (hasAdvancedFilters(query)) {
    requireFeature(
      entitlements,
      "ADVANCED_FILTERS",
      "Les filtres avancés nécessitent une formule PME ou Pro.",
    );
  }

  const maxResults = searchResultsMax(entitlements);
  const pageLimit = query.limit;
  const offset = query.cursor ? Number.parseInt(query.cursor, 10) || 0 : 0;

  const filters = {
    q: query.q,
    domainId: query.domainId,
    subDomainId: query.subDomainId,
    skillIds: query.skillIds,
    experienceRange: query.experienceRange,
    countryId: query.countryId,
    cityId: query.cityId,
    mobility: query.mobility,
    availability: query.availability,
    languageIds: query.languageIds,
    opportunityTypes: query.opportunityTypes,
    hasCertification: query.hasCertification,
    educationLevel: query.educationLevel,
    sort: query.sort,
    limit: pageLimit,
    offset,
  };

  const [{ rows, total }, facets] = await Promise.all([
    searchTalents(organizationId, filters),
    searchTalentFacets(organizationId, filters),
  ]);

  const truncated = maxResults !== null && total > maxResults;
  const visibleCap = maxResults ?? total;

  // Troncature freemium : ne pas dépasser l'offset + page au-delà de SEARCH_RESULTS_MAX
  let pageRows = rows;
  if (maxResults !== null) {
    if (offset >= maxResults) {
      pageRows = [];
    } else if (offset + pageRows.length > maxResults) {
      pageRows = pageRows.slice(0, Math.max(0, maxResults - offset));
    }
  }

  const ids = pageRows.map((r) => r.id);
  const loaded = await loadCandidatesByIds(ids);
  const byId = new Map(loaded.map((c) => [c.id, c]));

  const weights = await getAppSetting<MatchingWeights>(
    "matching.weights",
    DEFAULT_MATCHING_WEIGHTS,
  );

  const matchCriteria = {
    domainId: query.domainId,
    skillIds: query.skillIds,
    experienceRange: query.experienceRange,
    countryId: query.countryId,
    cityId: query.cityId,
    languageIds: query.languageIds,
    availability: query.availability,
  };

  const items = [];
  for (const row of pageRows) {
    const candidate = byId.get(row.id);
    if (!candidate) continue;
    const match = scoreCandidate(toMatchingCandidate(candidate), matchCriteria, weights);
    const photoUrl = await resolvePhotoUrl(candidate.photoKey);
    items.push(
      projectCandidate(toProjectable(candidate), {
        level: "CARD",
        viewerEntitlements: entitlements,
        photoUrl,
        matchScore: match.score,
        matchReasons: match.reasons,
      }),
    );
  }

  void incrementSearchAppearances(ids);

  const nextOffset = offset + pageRows.length;
  const hasMore = pageRows.length > 0 && nextOffset < visibleCap && pageRows.length === pageLimit;

  return {
    items: items as TalentSearchResponse["items"],
    nextCursor: hasMore ? String(nextOffset) : null,
    total,
    truncated,
    facets: [
      {
        domainId: null,
        domainNameFr: "Tous",
        count: total,
      },
      ...facets.filter((f) => f.domainId !== null),
    ],
  };
}
