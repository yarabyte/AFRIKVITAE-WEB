import { Suspense } from "react";

import { RecruiterFavoritesPanel } from "@/components/recruiter/favorites-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { favoritesListQuerySchema } from "@/schemas/recruiter";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getEntitlements, hasFeature } from "@/server/policies/entitlements";
import {
  countFavorites,
  listFavoriteListNames,
  listFavorites,
} from "@/server/services/favorites.service";

export const instant = false;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function FavoritesBody({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["RECRUITER"]);
  const listName = firstParam(searchParams.listName)?.trim() || undefined;

  const query = favoritesListQuerySchema.parse({
    listName,
    cursor: firstParam(searchParams.cursor),
    limit: firstParam(searchParams.limit),
  });

  const [data, entitlements, listNames, totalCount] = await Promise.all([
    listFavorites(viewer, query),
    getEntitlements(viewer),
    listFavoriteListNames(viewer),
    countFavorites(viewer, listName),
  ]);

  return (
    <RecruiterFavoritesPanel
      items={data.items}
      nextCursor={data.nextCursor}
      totalCount={totalCount}
      listNames={listNames}
      listNameFilter={listName ?? ""}
      entitlements={entitlements}
      canContact={hasFeature(entitlements, "MESSAGING")}
    />
  );
}

function FavoritesFallback() {
  return (
    <div className="flex w-full flex-col gap-4">
      <Skeleton className="h-8 w-64 rounded-lg" />
      <Skeleton className="h-14 w-full rounded-lg" />
      <div className="grid gap-3 lg:grid-cols-2">
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
      </div>
    </div>
  );
}

export default async function RecruiterFavoritesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense fallback={<FavoritesFallback />}>
      <FavoritesBody searchParams={params} />
    </Suspense>
  );
}
