"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition, type ComponentProps } from "react";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

import {
  closeOfferAction,
  duplicateOfferAction,
  publishOfferAction,
  suspendOfferAction,
} from "@/app/(recruiter)/espace-recruteur/offres/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { RecruiterOfferListItem } from "@/schemas/offer";

const OPPORTUNITY_LABELS: Record<string, string> = {
  EMPLOYMENT: "Emploi",
  MISSION: "Mission",
  CONSULTING: "Conseil",
  PROJECT: "Projet",
  FREELANCE: "Freelance",
  PARTNERSHIP: "Partenariat",
};

function badgeVariant(
  badge: RecruiterOfferListItem["badge"],
): ComponentProps<typeof Badge>["variant"] {
  switch (badge) {
    case "Active":
      return "verified";
    case "Confidentielle":
      return "notice";
    case "Brouillon":
      return "pending";
    case "En validation":
      return "reviewing";
    case "Suspendue":
      return "shortlisted";
    case "Clôturée":
    case "Expirée":
      return "rejected";
    default:
      return "outline";
  }
}

function expiryLabel(offer: RecruiterOfferListItem): string {
  if (offer.status === "EXPIRED") return "Expirée";
  if (offer.status === "CLOSED") return "Clôturée";
  if (offer.status === "DRAFT" || offer.status === "PENDING_REVIEW") {
    return "Non publiée";
  }
  if (offer.expiresInDays == null) return "Sans échéance";
  if (offer.expiresInDays <= 0) return "Expire bientôt";
  return `Expire dans ${offer.expiresInDays} j`;
}

type OfferManageCardProps = {
  offer: RecruiterOfferListItem;
};

export function OfferManageCard({ offer }: OfferManageCardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const opportunity = OPPORTUNITY_LABELS[offer.opportunityType] ?? offer.opportunityType;
  const isConfidential =
    offer.diffusionMode === "CONFIDENTIAL" &&
    (offer.status === "PUBLISHED" || offer.status === "PENDING_REVIEW");
  const manageHref = `/espace-recruteur/offres/${offer.id}`;
  const editHref = `/espace-recruteur/offres/${offer.id}/modifier`;

  const meta = [
    offer.cityNameFr,
    isConfidential ? "Recherche confidentielle" : opportunity,
    offer.status === "PUBLISHED" && !isConfidential ? "Publiée" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  function runAction(
    action: () => Promise<{ ok: boolean; message: string; offerId?: string }>,
    options?: { redirectToEdit?: boolean },
  ) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        toast.success(result.message);
        if (options?.redirectToEdit && result.offerId) {
          router.push(`/espace-recruteur/offres/${result.offerId}/modifier`);
        }
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <article className="border-outline-variant bg-surface-container-lowest flex flex-col gap-3 rounded-lg border p-4 shadow-sm">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-on-surface text-base font-semibold text-balance">
            {offer.title}
          </h2>
          <p className="text-on-surface-variant mt-0.5 text-sm">{meta}</p>
        </div>
        <div className="flex shrink-0 items-start gap-1">
          <Badge variant={badgeVariant(offer.badge)}>{offer.badge}</Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={pending}
                aria-label="Actions sur l'offre"
              >
                <MoreHorizontal className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={editHref}>Modifier</Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={pending}
                onClick={() =>
                  runAction(() => duplicateOfferAction(offer.id), { redirectToEdit: true })
                }
              >
                Dupliquer
              </DropdownMenuItem>
              {offer.status === "DRAFT" || offer.status === "SUSPENDED" ? (
                <DropdownMenuItem
                  disabled={pending}
                  onClick={() => runAction(() => publishOfferAction(offer.id))}
                >
                  Publier
                </DropdownMenuItem>
              ) : null}
              {offer.status === "PUBLISHED" ? (
                <DropdownMenuItem
                  disabled={pending}
                  onClick={() => runAction(() => suspendOfferAction(offer.id))}
                >
                  Suspendre
                </DropdownMenuItem>
              ) : null}
              {offer.status !== "CLOSED" && offer.status !== "EXPIRED" ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={pending}
                    className="text-error focus:text-error"
                    onClick={() => runAction(() => closeOfferAction(offer.id))}
                  >
                    Clôturer
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {isConfidential ? (
        <p className="text-on-surface-variant text-sm">
          {offer.confidentialShortlistCount > 0
            ? `${offer.confidentialShortlistCount} expert${
                offer.confidentialShortlistCount > 1 ? "s" : ""
              } présélectionné${offer.confidentialShortlistCount > 1 ? "s" : ""} par AFRIKVITAE.`
            : "Sélection AFRIKVITAE en cours — aucun profil proposé pour le moment."}
        </p>
      ) : (
        <div className="bg-surface-container-low grid grid-cols-2 gap-2 rounded-md p-3">
          <div className="flex flex-col">
            <span className="font-heading text-on-surface text-base font-semibold tabular-nums">
              {offer.applicationsCount}
            </span>
            <span className="text-on-surface-variant text-xs">Candidatures reçues</span>
          </div>
          <div className="flex flex-col">
            <span className="font-heading text-primary text-base font-semibold tabular-nums">
              {offer.highMatchCount}
            </span>
            <span className="text-on-surface-variant text-xs">Profils à 90&nbsp;%+ match</span>
          </div>
        </div>
      )}

      <footer className="border-outline-variant flex items-center justify-between gap-2 border-t pt-3">
        <span className="text-on-surface-variant text-sm">
          {isConfidential ? "Suivi dédié" : expiryLabel(offer)}
        </span>
        <Button asChild size="sm" variant={isConfidential ? "secondary" : "default"}>
          <Link href={manageHref}>
            {isConfidential
              ? "Voir sélection"
              : `Gérer${offer.applicationsCount > 0 ? ` (${offer.applicationsCount})` : ""}`}
          </Link>
        </Button>
      </footer>
    </article>
  );
}
