"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { EmptyState } from "@/components/afrikvitae/empty-state";
import { QuotaBanner } from "@/components/afrikvitae/quota-banner";
import { FavoriteCard, type FavoriteItem } from "@/components/recruiter/favorite-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EntitlementsResponse } from "@/schemas/recruiter";

export type RecruiterFavoritesPanelProps = {
  items: FavoriteItem[];
  nextCursor: string | null;
  totalCount: number;
  listNames: string[];
  listNameFilter: string;
  entitlements: EntitlementsResponse;
  canContact: boolean;
};

export function RecruiterFavoritesPanel({
  items,
  nextCursor,
  totalCount,
  listNames,
  listNameFilter,
  entitlements,
  canContact,
}: RecruiterFavoritesPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const favoritesQuota = entitlements.quotas.FAVORITES_MAX;
  const showQuota =
    favoritesQuota !== undefined && favoritesQuota.limit >= 0 && favoritesQuota.remaining !== null;

  function setListName(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("cursor");
    if (value) params.set("listName", value);
    else params.delete("listName");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  const countLabel = totalCount <= 1 ? `${totalCount} profil` : `${totalCount} profils`;

  return (
    <div className="flex w-full flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-primary text-xs font-semibold tracking-wide uppercase">
            Espace Recruteur
          </p>
          <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
            Favoris & Shortlist
          </h1>
        </div>
        <span className="bg-surface-container-low text-on-surface shrink-0 rounded-full px-3 py-1 text-xs font-semibold tabular-nums">
          {countLabel}
        </span>
      </header>

      {showQuota && favoritesQuota ? (
        <QuotaBanner
          planLabel={entitlements.planName}
          used={favoritesQuota.used}
          limit={favoritesQuota.limit}
          unitLabel="favoris"
          ctaHref="/tarifs"
          ctaLabel="Premium"
        />
      ) : null}

      {listNames.length > 1 ? (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <ListChip active={!listNameFilter} label="Toutes" onClick={() => setListName("")} />
          {listNames.map((name) => (
            <ListChip
              key={name}
              active={listNameFilter === name}
              label={name}
              onClick={() => setListName(name)}
            />
          ))}
        </div>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="Aucun favori pour le moment"
          description="Ajoutez des talents depuis la recherche pour constituer votre shortlist."
          action={
            <Button asChild>
              <Link href="/espace-recruteur">Rechercher des talents</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {items.map((item) => (
            <li key={`${item.listName}-${item.id}`}>
              <FavoriteCard item={item} canContact={canContact} />
            </li>
          ))}
        </ul>
      )}

      {nextCursor ? (
        <div className="flex justify-center pt-2">
          <Button asChild variant="secondary">
            <Link href={loadMoreHref(pathname, searchParams, nextCursor)}>Afficher plus</Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ListChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-100",
        active
          ? "bg-primary text-on-primary"
          : "border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container border",
      )}
    >
      {label}
    </button>
  );
}

function loadMoreHref(pathname: string, searchParams: URLSearchParams, cursor: string): string {
  const params = new URLSearchParams(searchParams.toString());
  params.set("cursor", cursor);
  return `${pathname}?${params.toString()}`;
}
