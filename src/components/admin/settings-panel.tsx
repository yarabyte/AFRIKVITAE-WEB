"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { updateSettingAction } from "@/app/admin/parametres/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  SETTING_GROUPS,
  type AdminSettingItem,
  type SettingFieldKind,
} from "@/schemas/admin-settings";

type SettingsPanelProps = {
  items: AdminSettingItem[];
  canEdit: boolean;
};

type MatchingWeights = {
  domain: number;
  skills: number;
  experience: number;
  location: number;
  availability: number;
  languages: number;
  mandatoryCap: number;
};

type BillingLegal = {
  companyName: string;
  address: string;
  city: string;
  country: string;
  email: string;
  niu?: string;
  vatLabel?: string;
};

type VisibilityLimited = {
  summary: boolean;
  allSkills: boolean;
  languages: boolean;
  mobility: boolean;
  experienceTitlesOnly: boolean;
  educationTitlesOnly: boolean;
  cv: boolean;
};

const WEIGHT_FIELDS: Array<{ key: keyof MatchingWeights; label: string }> = [
  { key: "domain", label: "Domaine" },
  { key: "skills", label: "Compétences" },
  { key: "experience", label: "Expérience" },
  { key: "location", label: "Localisation" },
  { key: "availability", label: "Disponibilité" },
  { key: "languages", label: "Langues" },
  { key: "mandatoryCap", label: "Plafond critère obligatoire" },
];

const VISIBILITY_FIELDS: Array<{ key: keyof VisibilityLimited; label: string }> = [
  { key: "summary", label: "Résumé professionnel" },
  { key: "allSkills", label: "Toutes les compétences" },
  { key: "languages", label: "Langues" },
  { key: "mobility", label: "Mobilité" },
  { key: "experienceTitlesOnly", label: "Expériences (titres seulement)" },
  { key: "educationTitlesOnly", label: "Formations (titres seulement)" },
  { key: "cv", label: "CV" },
];

function SettingCard({ item, canEdit }: { item: AdminSettingItem; canEdit: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState<unknown>(item.value);

  function save() {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await updateSettingAction({ key: item.key, value: draft });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMessage("Enregistré.");
      router.refresh();
    });
  }

  return (
    <article
      className={cn(
        "border-outline-variant/70 bg-surface-container-lowest rounded-xl border p-4 sm:p-5",
        pending && "opacity-70",
      )}
    >
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <h3 className="font-heading text-on-surface text-base font-semibold">{item.labelFr}</h3>
          <p className="text-on-surface-variant mt-0.5 text-sm">{item.descriptionFr}</p>
          <p className="text-outline mt-1 font-mono text-xs">{item.key}</p>
        </div>
        {item.updatedAt ? (
          <p className="text-on-surface-variant shrink-0 text-xs">
            Modifié le{" "}
            <span className="font-mono tabular-nums">
              {new Date(item.updatedAt).toLocaleString("fr-FR", {
                timeZone: "Africa/Douala",
              })}
            </span>
            {item.updatedByName ? ` · ${item.updatedByName}` : ""}
          </p>
        ) : null}
      </div>

      <SettingEditor
        kind={item.kind}
        value={draft}
        disabled={!canEdit || pending}
        unit={item.unit}
        min={item.min}
        max={item.max}
        onChange={setDraft}
      />

      {canEdit ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" size="sm" disabled={pending} onClick={save}>
            Enregistrer
          </Button>
          {error ? <p className="text-error text-sm">{error}</p> : null}
          {message ? <p className="text-tertiary text-sm">{message}</p> : null}
        </div>
      ) : (
        <p className="text-on-surface-variant mt-4 text-xs">
          Consultation seule — édition réservée au super-administrateur.
        </p>
      )}
    </article>
  );
}

function SettingEditor({
  kind,
  value,
  disabled,
  unit,
  min,
  max,
  onChange,
}: {
  kind: SettingFieldKind;
  value: unknown;
  disabled: boolean;
  unit?: string;
  min?: number;
  max?: number;
  onChange: (next: unknown) => void;
}) {
  if (kind === "boolean") {
    const checked = Boolean(value);
    return (
      <label className="text-on-surface inline-flex items-center gap-2.5 text-sm">
        <Checkbox
          checked={checked}
          disabled={disabled}
          onCheckedChange={(next) => onChange(next === true)}
        />
        {checked ? "Activé" : "Désactivé"}
      </label>
    );
  }

  if (kind === "number") {
    return (
      <div className="flex max-w-xs items-center gap-2">
        <Input
          type="number"
          className="font-mono tabular-nums"
          value={typeof value === "number" ? value : 0}
          min={min}
          max={max}
          disabled={disabled}
          onChange={(e) => onChange(Number.parseInt(e.target.value, 10) || 0)}
        />
        {unit ? <span className="text-on-surface-variant text-sm">{unit}</span> : null}
      </div>
    );
  }

  if (kind === "string-list") {
    const list = Array.isArray(value) ? (value as string[]) : [];
    return (
      <textarea
        className="border-input focus-visible:border-ring focus-visible:ring-ring/50 min-h-28 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
        disabled={disabled}
        value={list.join("\n")}
        placeholder="Un mot par ligne"
        onChange={(e) =>
          onChange(
            e.target.value
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean),
          )
        }
      />
    );
  }

  if (kind === "matching-weights") {
    const weights = (value ?? {}) as MatchingWeights;
    const sum =
      (weights.domain ?? 0) +
      (weights.skills ?? 0) +
      (weights.experience ?? 0) +
      (weights.location ?? 0) +
      (weights.availability ?? 0) +
      (weights.languages ?? 0);
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {WEIGHT_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <Label className="text-on-surface-variant text-xs">{field.label}</Label>
              <Input
                type="number"
                className="font-mono tabular-nums"
                min={0}
                max={100}
                disabled={disabled}
                value={weights[field.key] ?? 0}
                onChange={(e) =>
                  onChange({
                    ...weights,
                    [field.key]: Number.parseInt(e.target.value, 10) || 0,
                  })
                }
              />
            </div>
          ))}
        </div>
        <p className="text-on-surface-variant text-xs">
          Somme des critères (hors plafond) :{" "}
          <span className="text-on-surface font-mono font-semibold tabular-nums">{sum}</span>
          {sum !== 100 ? " — recommandé : 100" : ""}
        </p>
      </div>
    );
  }

  if (kind === "billing-legal") {
    const legal = (value ?? {}) as BillingLegal;
    const fields: Array<{ key: keyof BillingLegal; label: string; type?: string }> = [
      { key: "companyName", label: "Raison sociale" },
      { key: "address", label: "Adresse" },
      { key: "city", label: "Ville" },
      { key: "country", label: "Pays" },
      { key: "email", label: "E-mail facturation", type: "email" },
      { key: "niu", label: "NIU (optionnel)" },
      { key: "vatLabel", label: "Libellé TVA (optionnel)" },
    ];
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.key} className="space-y-1.5">
            <Label className="text-on-surface-variant text-xs">{field.label}</Label>
            <Input
              type={field.type ?? "text"}
              disabled={disabled}
              value={legal[field.key] ?? ""}
              onChange={(e) =>
                onChange({
                  ...legal,
                  [field.key]: e.target.value,
                })
              }
            />
          </div>
        ))}
      </div>
    );
  }

  if (kind === "visibility-limited") {
    const fields = (value ?? {}) as VisibilityLimited;
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {VISIBILITY_FIELDS.map((field) => (
          <label
            key={field.key}
            className="border-outline-variant/60 bg-surface-container-low/50 text-on-surface inline-flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm"
          >
            <Checkbox
              checked={Boolean(fields[field.key])}
              disabled={disabled}
              onCheckedChange={(next) =>
                onChange({
                  ...fields,
                  [field.key]: next === true,
                })
              }
            />
            {field.label}
          </label>
        ))}
      </div>
    );
  }

  return (
    <pre className="bg-surface-container-low overflow-x-auto rounded-md p-3 text-xs">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function SettingsPanel({ items, canEdit }: SettingsPanelProps) {
  const grouped = useMemo(() => {
    return SETTING_GROUPS.map((group) => ({
      ...group,
      items: items.filter((item) => item.group === group.id),
    })).filter((group) => group.items.length > 0);
  }, [items]);

  return (
    <div className="space-y-8">
      {grouped.map((group) => (
        <section key={group.id} className="space-y-3">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <h2 className="font-heading text-on-surface text-sm font-semibold tracking-wide uppercase">
              {group.titleFr}
            </h2>
            <p className="text-on-surface-variant text-xs">{group.descriptionFr}</p>
          </div>
          <div className="space-y-3">
            {group.items.map((item) => (
              <SettingCard
                key={`${item.key}:${item.updatedAt ?? "new"}`}
                item={item}
                canEdit={canEdit}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
