"use client";

import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  ExperienceRange,
  TalentSearchFiltersDraft,
} from "@/components/recruiter/search-types";

const EXPERIENCE_OPTIONS: Array<{ value: ExperienceRange; label: string }> = [
  { value: "1-3", label: "1 - 3 ans" },
  { value: "3-5", label: "3 - 5 ans" },
  { value: "5-10", label: "5 - 10 ans" },
  { value: "10+", label: "10+ ans" },
];

const SORT_OPTIONS = [
  { value: "relevance", label: "Pertinence professionnelle" },
  { value: "experience", label: "Années d'expérience" },
  { value: "availability", label: "Disponibilité immédiate" },
] as const;

export type SearchFilterOption = { id: string; label: string };

export type SearchFiltersPanelProps = {
  draft: TalentSearchFiltersDraft;
  onChange: (patch: Partial<TalentSearchFiltersDraft>) => void;
  onReset: () => void;
  onApply: () => void;
  resultCount: number;
  canUseAdvancedFilters: boolean;
  domains: SearchFilterOption[];
  countries: SearchFilterOption[];
  cities: SearchFilterOption[];
  languages: SearchFilterOption[];
  mobilityOptions: SearchFilterOption[];
  className?: string;
};

export function SearchFiltersPanel({
  draft,
  onChange,
  onReset,
  onApply,
  resultCount,
  canUseAdvancedFilters,
  domains,
  countries,
  cities,
  languages,
  mobilityOptions,
  className,
}: SearchFiltersPanelProps) {
  function toggleLanguage(id: string) {
    if (!canUseAdvancedFilters) return;
    const current = draft.languageIds ?? [];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    onChange({ languageIds: next.length > 0 ? next : undefined });
  }

  function toggleExperience(value: ExperienceRange) {
    if (!canUseAdvancedFilters) return;
    onChange({ experienceRange: draft.experienceRange === value ? undefined : value });
  }

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <div className="border-outline-variant flex items-center justify-between gap-2 border-b px-1 pb-3">
        <h2 className="font-heading text-on-surface text-lg font-semibold">
          Filtres multicritères
        </h2>
        <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={onReset}>
          Réinitialiser
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto py-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-domain">Domaine d&apos;expertise</Label>
          <Select
            value={draft.domainId ?? "__all__"}
            onValueChange={(value) =>
              onChange({ domainId: value === "__all__" ? undefined : value })
            }
          >
            <SelectTrigger id="filter-domain" className="w-full">
              <SelectValue placeholder="Tous les domaines" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Tous les domaines</SelectItem>
              {domains.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-on-surface mb-1 flex items-center gap-1.5 text-sm font-medium">
            Années d&apos;expérience
            {!canUseAdvancedFilters ? (
              <Lock className="text-secondary size-3.5" aria-label="Réservé Premium" />
            ) : null}
          </legend>
          <div
            className={cn(
              "grid grid-cols-2 gap-2",
              !canUseAdvancedFilters && "pointer-events-none opacity-50",
            )}
          >
            {EXPERIENCE_OPTIONS.map((opt) => {
              const selected = draft.experienceRange === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={!canUseAdvancedFilters}
                  onClick={() => toggleExperience(opt.value)}
                  className={cn(
                    "rounded-md border px-2 py-2 text-xs font-semibold transition-colors duration-100",
                    selected
                      ? "border-primary bg-primary text-on-primary"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filter-country">Pays de résidence</Label>
            <Select
              value={draft.countryId ?? "__all__"}
              onValueChange={(value) =>
                onChange({
                  countryId: value === "__all__" ? undefined : value,
                  cityId: undefined,
                })
              }
            >
              <SelectTrigger id="filter-country" className="w-full">
                <SelectValue placeholder="Tous les pays" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tous les pays</SelectItem>
                {countries.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filter-mobility" className="flex items-center gap-1.5">
              Mobilité
              {!canUseAdvancedFilters ? (
                <Lock className="text-secondary size-3.5" aria-label="Réservé Premium" />
              ) : null}
            </Label>
            <Select
              value={draft.mobility?.[0] ?? "__all__"}
              disabled={!canUseAdvancedFilters}
              onValueChange={(value) =>
                onChange({
                  mobility: value === "__all__" ? undefined : [value],
                })
              }
            >
              <SelectTrigger id="filter-mobility" className="w-full">
                <SelectValue placeholder="Toutes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Toutes</SelectItem>
                {mobilityOptions.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {cities.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filter-city" className="flex items-center gap-1.5">
              Ville
              {!canUseAdvancedFilters ? (
                <Lock className="text-secondary size-3.5" aria-label="Réservé Premium" />
              ) : null}
            </Label>
            <Select
              value={draft.cityId ?? "__all__"}
              disabled={!canUseAdvancedFilters || !draft.countryId}
              onValueChange={(value) =>
                onChange({ cityId: value === "__all__" ? undefined : value })
              }
            >
              <SelectTrigger id="filter-city" className="w-full">
                <SelectValue placeholder="Toutes les villes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Toutes les villes</SelectItem>
                {cities.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <legend className="text-on-surface mb-1 flex items-center gap-1.5 text-sm font-medium">
            Langues maîtrisées
            {!canUseAdvancedFilters ? (
              <Lock className="text-secondary size-3.5" aria-label="Réservé Premium" />
            ) : null}
          </legend>
          <div
            className={cn(
              "flex flex-wrap gap-2",
              !canUseAdvancedFilters && "pointer-events-none opacity-50",
            )}
          >
            {languages.map((lang) => {
              const selected = draft.languageIds?.includes(lang.id) ?? false;
              return (
                <button
                  key={lang.id}
                  type="button"
                  disabled={!canUseAdvancedFilters}
                  onClick={() => toggleLanguage(lang.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-100",
                    selected
                      ? "bg-primary text-on-primary"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface border",
                  )}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-sort">Trier les résultats par</Label>
          <Select
            value={draft.sort ?? "relevance"}
            onValueChange={(value) =>
              onChange({
                sort: value as TalentSearchFiltersDraft["sort"],
              })
            }
          >
            <SelectTrigger id="filter-sort" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!canUseAdvancedFilters ? (
          <p className="bg-secondary-container/30 text-on-secondary-container ring-secondary/20 rounded-md px-3 py-2 text-sm ring-1">
            Les filtres avancés (expérience, mobilité, ville, langues) sont réservés aux formules
            PME et Pro.
          </p>
        ) : null}
      </div>

      <div className="border-outline-variant border-t pt-4">
        <Button type="button" className="w-full" onClick={onApply}>
          Afficher {resultCount.toLocaleString("fr-FR")} talent
          {resultCount > 1 ? "s" : ""} compatible{resultCount > 1 ? "s" : ""}
        </Button>
      </div>
    </div>
  );
}
