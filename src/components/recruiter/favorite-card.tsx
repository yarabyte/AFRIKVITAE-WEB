"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";

import { removeFavoriteAction } from "@/app/(recruiter)/espace-recruteur/favoris/actions";
import { AvailabilityBadge } from "@/components/afrikvitae/availability-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { talentDisplayName } from "@/lib/talent-display";
import type { TalentCard } from "@/schemas/talent";

export type FavoriteItem = TalentCard & {
  note: string | null;
  listName: string;
  favoritedAt: string;
};

type FavoriteCardProps = {
  item: FavoriteItem;
  canContact: boolean;
};

function initials(firstName: string, lastName: string): string {
  const a = firstName.trim()[0] ?? "";
  const b = lastName.trim()[0] ?? "";
  return `${a}${b}`.toUpperCase() || "?";
}

function favoriteMeta(item: FavoriteItem): string {
  return [item.headline, item.location.cityNameFr, `${item.yearsExperience} ans`]
    .filter(Boolean)
    .join(" · ");
}

export function FavoriteCard({ item, canContact }: FavoriteCardProps) {
  const [pending, startTransition] = useTransition();
  const name = talentDisplayName(item);
  const href = `/espace-recruteur/talents/${item.id}`;

  function onRemove() {
    startTransition(async () => {
      const result = await removeFavoriteAction(item.id, item.listName);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <article className="border-outline-variant bg-surface-container-lowest flex flex-col gap-3 rounded-lg border p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar size="lg" className="border-outline-variant size-12 shrink-0 border">
          {item.photoUrl ? <AvatarImage src={item.photoUrl} alt="" /> : null}
          <AvatarFallback className="bg-primary-container text-on-primary-container">
            {initials(item.firstName, item.lastName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-on-surface truncate text-base font-semibold">{name}</h2>
          <p className="text-on-surface-variant mt-0.5 line-clamp-2 text-sm">
            {favoriteMeta(item)}
          </p>
          {item.listName && item.listName !== "Shortlist" ? (
            <p className="text-primary mt-1 text-xs font-medium">{item.listName}</p>
          ) : null}
          {item.note ? (
            <p className="text-on-surface-variant mt-1 line-clamp-2 text-sm italic">{item.note}</p>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-primary shrink-0"
          aria-label="Retirer des favoris"
          disabled={pending}
          onClick={onRemove}
        >
          <Bookmark className="fill-primary size-5" aria-hidden />
        </Button>
      </div>

      <footer className="border-outline-variant flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <AvailabilityBadge availability={item.availability} />
        <div className="flex items-center gap-2">
          {canContact ? (
            <>
              <Button asChild size="sm" variant="secondary">
                <Link href={href}>Voir fiche</Link>
              </Button>
              <Button asChild size="sm">
                <Link href={href}>Contacter</Link>
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="secondary">
              <Link href={href}>Voir fiche</Link>
            </Button>
          )}
        </div>
      </footer>
    </article>
  );
}
