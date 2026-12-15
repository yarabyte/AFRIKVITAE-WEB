"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { BookmarkPlus, Search, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

import { saveCurrentSearchAction } from "@/app/(recruiter)/espace-recruteur/actions";
import { EmptyState } from "@/components/afrikvitae/empty-state";
import { QuotaBanner } from "@/components/afrikvitae/quota-banner";
import {
  SearchFiltersPanel,
  type SearchFilterOption,
} from "@/components/recruiter/search-filters-panel";
import {
  criteriaFromDraft,
  draftFromQuery,
  draftToSearchParams,
  type TalentSearchFiltersDraft,
} from "@/components/recruiter/search-types";
import { TalentResultCard } from "@/components/recruiter/talent-result-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type {
  EntitlementsResponse,
  TalentSearchQuery,
  TalentSearchResponse,
} from "@/schemas/recruiter";

type CountryWithCities = SearchFilterOption & {
  cities: SearchFilterOption[];
};

export type RecruiterSearchDashboardProps = {
  results: TalentSearchResponse;
  query: TalentSearchQuery;
  entitlements: EntitlementsResponse;
  favoriteIds: string[];
  canUseAdvancedFilters: boolean;
  canSaveSearch: boolean;
  domains: SearchFilterOption[];
  countries: CountryWithCities[];
  languages: SearchFilterOption[];
  mobilityOptions: SearchFilterOption[];
};

export function RecruiterSearchDashboard({
  results,
  query,
  entitlements,
  favoriteIds,
  canUseAdvancedFilters,
  canSaveSearch,
  domains,
  countries,
  languages,
  mobilityOptions,
}: RecruiterSearchDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<TalentSearchFiltersDraft>(() => draftFromQuery(query));
  const [qInput, setQInput] = useState(query.q ?? "");

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const cities = useMemo(() => {
    const countryId = draft.countryId;
    if (!countryId) return [];
    return countries.find((c) => c.id === countryId)?.cities ?? [];
  }, [countries, draft.countryId]);

  const viewsQuota = entitlements.quotas.PROFILE_VIEWS_PER_MONTH;
  const showQuotaBanner =
    viewsQuota !== undefined && viewsQuota.limit >= 0 && viewsQuota.remaining !== null;

  const availabilityImmediate =
    draft.availability?.length === 1 && draft.availability[0] === "IMMEDIATE";

  function navigate(nextDraft: TalentSearchFiltersDraft, options?: { keepCursor?: boolean }) {
    const params = draftToSearchParams(nextDraft);
    if (options?.keepCursor && query.cursor) {
      params.set("cursor", query.cursor);
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  }

  function patchDraft(patch: Partial<TalentSearchFiltersDraft>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function applyFilters() {
    navigate({ ...draft, q: qInput.trim() || undefined });
    setFiltersOpen(false);
  }

  function resetFilters() {
    const next: TalentSearchFiltersDraft = { sort: "relevance" };
    setDraft(next);
    setQInput("");
    navigate(next);
    setFiltersOpen(false);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    navigate({ ...draft, q: qInput.trim() || undefined });
  }

  function selectDomain(domainId: string | undefined) {
    const next = { ...draft, q: qInput.trim() || undefined, domainId };
    setDraft(next);
    navigate(next);
  }

  function toggleImmediate() {
    const nextAvailability = availabilityImmediate ? undefined : (["IMMEDIATE"] as string[]);
    const next = {
      ...draft,
      q: qInput.trim() || undefined,
      availability: nextAvailability,
    };
    setDraft(next);
    navigate(next);
  }

  async function onSaveSearch() {
    const name = saveName.trim();
    if (!name) {
      toast.error("Indiquez un nom pour cette recherche.");
      return;
    }
    setSaving(true);
    try {
      const result = await saveCurrentSearchAction({
        name,
        criteria: criteriaFromDraft({ ...draft, q: qInput.trim() || undefined }),
      });
      if (result.ok) {
        toast.success(result.message ?? "Recherche enregistrée.");
        setSaveOpen(false);
        setSaveName("");
      } else {
        toast.error(result.message);
      }
    } finally {
      setSaving(false);
    }
  }

  const filtersPanel = (
    <SearchFiltersPanel
      draft={draft}
      onChange={patchDraft}
      onReset={resetFilters}
      onApply={applyFilters}
      resultCount={results.total}
      canUseAdvancedFilters={canUseAdvancedFilters}
      domains={domains}
      countries={countries}
      cities={cities}
      languages={languages}
      mobilityOptions={mobilityOptions}
    />
  );

  return (
    <div className={cn("flex w-full flex-col gap-4", pending && "opacity-90")}>
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-primary text-xs font-semibold tracking-wide uppercase">
              Espace Recruteur
            </p>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Rechercher des talents
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {canSaveSearch ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => setSaveOpen(true)}
              >
                <BookmarkPlus className="size-4" aria-hidden />
                Enregistrer
              </Button>
            ) : null}

            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Filtres avancés"
                >
                  <SlidersHorizontal className="size-5" aria-hidden />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-full max-w-md overflow-y-auto p-4">
                <SheetHeader className="sr-only">
                  <SheetTitle>Filtres</SheetTitle>
                </SheetHeader>
                {filtersPanel}
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <form onSubmit={submitSearch} className="relative">
          <Search
            className="text-outline pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="Ex. Data Scientist, BTP, Yaoundé…"
            className="border-outline-variant bg-surface-container-lowest h-11 rounded-md pr-4 pl-10"
            aria-label="Rechercher des talents"
          />
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <FacetChip
            active={!draft.domainId && !availabilityImmediate}
            onClick={() => {
              const next = {
                ...draft,
                q: qInput.trim() || undefined,
                domainId: undefined,
                availability: undefined,
              };
              setDraft(next);
              navigate(next);
            }}
            label={`Tous (${results.facets[0]?.count ?? results.total})`}
          />
          {results.facets
            .filter((f) => f.domainId)
            .slice(0, 8)
            .map((facet) => (
              <FacetChip
                key={facet.domainId}
                active={draft.domainId === facet.domainId}
                onClick={() =>
                  selectDomain(
                    draft.domainId === facet.domainId ? undefined : (facet.domainId ?? undefined),
                  )
                }
                label={`${facet.domainNameFr ?? "Domaine"} (${facet.count})`}
              />
            ))}
          <FacetChip active={availabilityImmediate} onClick={toggleImmediate} label="Disponible" />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {showQuotaBanner && viewsQuota ? (
            <QuotaBanner
              planLabel={entitlements.planName}
              used={viewsQuota.used}
              limit={viewsQuota.limit}
              unitLabel="vues profil ce mois"
              ctaHref="/tarifs"
              ctaLabel="Premium"
            />
          ) : null}

          {results.truncated ? (
            <p className="border-outline-variant bg-surface-container-low text-on-surface-variant rounded-md border px-3 py-2 text-sm">
              Votre formule limite le nombre de résultats visibles.{" "}
              <Link href="/tarifs" className="text-primary font-semibold hover:underline">
                Passer à une formule supérieure
              </Link>{" "}
              pour afficher tous les talents compatibles.
            </p>
          ) : null}

          {canSaveSearch ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-fit sm:hidden"
              onClick={() => setSaveOpen(true)}
            >
              <BookmarkPlus className="size-4" aria-hidden />
              Enregistrer cette recherche
            </Button>
          ) : null}

          {results.items.length === 0 ? (
            <EmptyState
              title="Aucun talent trouvé"
              description="Modifiez vos filtres ou élargissez votre recherche."
              action={
                <Button type="button" variant="secondary" onClick={resetFilters}>
                  Réinitialiser
                </Button>
              }
            />
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-2">
              {results.items.map((talent) => (
                <li key={talent.id}>
                  <TalentResultCard talent={talent} isFavorite={favoriteSet.has(talent.id)} />
                </li>
              ))}
            </ul>
          )}

          {results.nextCursor ? (
            <div className="flex justify-center pt-2">
              <Button asChild variant="secondary">
                <Link href={loadMoreHref(pathname, draft, qInput, results.nextCursor)}>
                  Afficher plus
                </Link>
              </Button>
            </div>
          ) : null}
        </div>

        <aside className="hidden lg:block">
          <div className="border-outline-variant bg-surface-container-lowest sticky top-20 rounded-lg border p-4 shadow-sm">
            {filtersPanel}
          </div>
        </aside>
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enregistrer cette recherche</DialogTitle>
            <DialogDescription>
              Recevez une alerte lorsque de nouveaux talents correspondent à ces critères.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="save-search-name">Nom de la recherche</Label>
            <Input
              id="save-search-name"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Ex. Data Douala disponible"
              maxLength={120}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setSaveOpen(false)}>
              Annuler
            </Button>
            <Button type="button" disabled={saving} onClick={onSaveSearch}>
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function loadMoreHref(
  pathname: string,
  draft: TalentSearchFiltersDraft,
  qInput: string,
  cursor: string,
): string {
  const params = draftToSearchParams({
    ...draft,
    q: qInput.trim() || undefined,
  });
  params.set("cursor", cursor);
  return `${pathname}?${params.toString()}`;
}

function FacetChip({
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
