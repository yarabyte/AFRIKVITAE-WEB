import { Suspense } from "react";

import { RecruiterSearchDashboard } from "@/components/recruiter/search-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BASIC_SEARCH_FILTER_KEYS,
  talentSearchQuerySchema,
  type TalentSearchQuery,
} from "@/schemas/recruiter";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getEntitlements, hasFeature } from "@/server/policies/entitlements";
import { listFavoriteCandidateIds } from "@/server/services/favorites.service";
import { getReferentials } from "@/server/services/referentials";
import { searchRecruiterTalents } from "@/server/services/talent-search.service";

export const instant = false;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function stripAdvancedFilters(query: TalentSearchQuery): TalentSearchQuery {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (!BASIC_SEARCH_FILTER_KEYS.has(key)) continue;
    next[key] = value;
  }
  return talentSearchQuerySchema.parse(next);
}

function parseQuery(
  searchParams: Record<string, string | string[] | undefined>,
): TalentSearchQuery {
  const parsed = talentSearchQuerySchema.safeParse(searchParams);
  if (parsed.success) return parsed.data;
  return talentSearchQuerySchema.parse({});
}

async function SearchBody({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["RECRUITER"]);
  const entitlements = await getEntitlements(viewer);
  const canUseAdvancedFilters = hasFeature(entitlements, "ADVANCED_FILTERS");
  const canSaveSearch = hasFeature(entitlements, "SAVED_SEARCH_ALERTS");

  let query = parseQuery(searchParams);
  if (!canUseAdvancedFilters) {
    query = stripAdvancedFilters(query);
  }

  const [results, referentials] = await Promise.all([
    searchRecruiterTalents(viewer, query),
    getReferentials(),
  ]);

  const favoriteIds = await listFavoriteCandidateIds(
    viewer,
    results.items.map((item) => item.id),
  );

  const dashboardKey = [
    query.q ?? "",
    query.domainId ?? "",
    query.experienceRange ?? "",
    query.countryId ?? "",
    query.cityId ?? "",
    query.mobility?.join(",") ?? "",
    query.availability?.join(",") ?? "",
    query.languageIds?.join(",") ?? "",
    query.sort ?? "",
    query.cursor ?? "",
  ].join("|");

  return (
    <RecruiterSearchDashboard
      key={dashboardKey}
      results={results}
      query={query}
      entitlements={entitlements}
      favoriteIds={favoriteIds}
      canUseAdvancedFilters={canUseAdvancedFilters}
      canSaveSearch={canSaveSearch}
      domains={referentials.domains.map((d) => ({
        id: d.id,
        label: `${d.code} — ${d.nameFr}`,
      }))}
      countries={referentials.countries.map((c) => ({
        id: c.id,
        label: c.nameFr,
        cities: c.cities.map((city) => ({ id: city.id, label: city.nameFr })),
      }))}
      languages={referentials.languages.map((l) => ({
        id: l.id,
        label: l.nameFr,
      }))}
      mobilityOptions={referentials.enums.mobilityScope.map((m) => ({
        id: m.code,
        label: m.labelFr,
      }))}
    />
  );
}

function SearchFallback() {
  return (
    <div className="flex w-full flex-col gap-4">
      <Skeleton className="h-8 w-64 rounded-lg" />
      <Skeleton className="h-11 w-full rounded-md" />
      <div className="flex gap-2">
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="h-7 w-28 rounded-full" />
        <Skeleton className="h-7 w-24 rounded-full" />
      </div>
      <Skeleton className="h-16 w-full rounded-lg" />
      <div className="grid gap-3 md:grid-cols-2">
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
      </div>
    </div>
  );
}

export default async function RecruiterSearchPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchBody searchParams={params} />
    </Suspense>
  );
}
