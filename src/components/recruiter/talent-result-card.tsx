"use client";

import Link from "next/link";
import { useTransition, type MouseEvent } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";

import { toggleFavoriteAction } from "@/app/(recruiter)/espace-recruteur/actions";
import { AvailabilityBadge } from "@/components/afrikvitae/availability-badge";
import { MatchScore } from "@/components/afrikvitae/match-score";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { talentDisplayName, talentLocationLine } from "@/lib/talent-display";
import { cn } from "@/lib/utils";
import type { TalentCard } from "@/schemas/talent";

type TalentResultCardProps = {
  talent: TalentCard;
  isFavorite: boolean;
};

function initials(firstName: string, lastName: string): string {
  const a = firstName.trim()[0] ?? "";
  const b = lastName.trim()[0] ?? "";
  return `${a}${b}`.toUpperCase() || "?";
}

export function TalentResultCard({ talent, isFavorite }: TalentResultCardProps) {
  const [pending, startTransition] = useTransition();
  const name = talentDisplayName(talent);
  const meta = talentLocationLine(talent);
  const href = `/espace-recruteur/talents/${talent.id}`;

  function onToggleFavorite(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    startTransition(async () => {
      const result = await toggleFavoriteAction(talent.id, isFavorite);
      if (result.ok) {
        toast.success(result.message ?? "Favoris mis à jour.");
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <article className="border-outline-variant bg-surface-container-lowest hover:border-primary flex flex-col gap-3 rounded-lg border p-4 shadow-sm transition-colors duration-100">
      <div className="flex items-start gap-3">
        <Avatar size="lg" className="border-outline-variant size-12 shrink-0 border">
          {talent.photoUrl ? <AvatarImage src={talent.photoUrl} alt="" /> : null}
          <AvatarFallback className="bg-primary-container text-on-primary-container">
            {initials(talent.firstName, talent.lastName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-heading text-on-surface truncate text-base font-semibold">
                {name}
              </h2>
              {talent.headline ? (
                <p className="text-on-surface-variant mt-0.5 line-clamp-2 text-sm">
                  {talent.headline}
                </p>
              ) : null}
              <p className="text-on-surface-variant mt-1 text-xs">{meta}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0"
              aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
              aria-pressed={isFavorite}
              disabled={pending}
              onClick={onToggleFavorite}
            >
              <Star
                className={cn(
                  "size-5",
                  isFavorite ? "fill-secondary text-secondary" : "text-on-surface-variant",
                )}
                aria-hidden
              />
            </Button>
          </div>
          {typeof talent.matchScore === "number" ? (
            <div className="mt-2">
              <MatchScore score={talent.matchScore} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="border-outline-variant flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <AvailabilityBadge availability={talent.availability} />
        <Link href={href} className="text-primary text-sm font-semibold hover:underline">
          Voir la fiche →
        </Link>
      </div>
    </article>
  );
}
