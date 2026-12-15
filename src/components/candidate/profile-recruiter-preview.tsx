"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TalentFull, TalentLimited } from "@/schemas/talent";
import { availabilityLabelFr, mobilityScopeLabelFr } from "@/server/services/candidate-labels";

type ProfileRecruiterPreviewProps = {
  limited: TalentLimited;
  full: TalentFull;
};

export function ProfileRecruiterPreview({ limited, full }: ProfileRecruiterPreviewProps) {
  const [level, setLevel] = useState<"LIMITED" | "FULL">("LIMITED");
  const [open, setOpen] = useState(false);
  const view = level === "LIMITED" ? limited : full;

  return (
    <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-on-surface text-base font-semibold">Aperçu recruteur</h2>
          <p className="text-on-surface-variant text-sm">
            Visualisez ce qu&apos;un recruteur voit en LIMITED ou FULL (sans e-mail ni téléphone).
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={() => setOpen((v) => !v)}>
          {open ? "Masquer l'aperçu" : "Voir mon profil comme un recruteur"}
        </Button>
      </div>

      {open ? (
        <div className="mt-4 space-y-4">
          <div
            role="tablist"
            aria-label="Niveau de projection"
            className="border-outline-variant bg-surface-container grid grid-cols-2 gap-1 rounded-md border p-1"
          >
            {(["LIMITED", "FULL"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={level === value}
                className={cn(
                  "rounded-sm px-3 py-2 text-sm font-semibold transition-colors",
                  level === value
                    ? "bg-surface-container-lowest text-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface",
                )}
                onClick={() => setLevel(value)}
              >
                {value}
              </button>
            ))}
          </div>

          <article className="border-outline-variant bg-surface-container-low/50 rounded-md border p-4">
            <header className="space-y-1">
              <h3 className="font-heading text-on-surface text-lg font-semibold">
                {view.firstName} {view.lastName}
              </h3>
              {view.headline ? (
                <p className="text-on-surface-variant text-sm">{view.headline}</p>
              ) : null}
              <p className="text-on-surface-variant text-sm">
                {[
                  view.location.cityNameFr,
                  view.location.countryNameFr,
                  `${view.yearsExperience} ans`,
                  availabilityLabelFr(view.availability),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </header>

            {"summary" in view && view.summary ? (
              <p className="text-on-surface-variant mt-3 text-sm text-pretty">{view.summary}</p>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-2">
              {view.skills.map((skill) => (
                <Badge key={skill.id} variant="outline">
                  {skill.nameFr}
                </Badge>
              ))}
            </div>

            <p className="text-on-surface-variant mt-3 text-sm">
              Mobilité {mobilityScopeLabelFr(view.mobilityScope)}
              {"experiences" in view ? ` · ${view.experiences.length} expérience(s)` : null}
              {level === "FULL" && "hasCv" in full
                ? full.hasCv
                  ? " · CV téléchargeable"
                  : " · CV non exposé"
                : null}
            </p>
          </article>
        </div>
      ) : null}
    </section>
  );
}
