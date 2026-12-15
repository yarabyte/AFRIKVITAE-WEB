import Link from "next/link";
import { ArrowRight, BadgeCheck, Briefcase, CalendarDays, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const OPPORTUNITY_LABELS: Record<string, string> = {
  EMPLOYMENT: "Emploi",
  MISSION: "Mission",
  CONSULTING: "Conseil",
  PROJECT: "Projet",
  FREELANCE: "Freelance",
  PARTNERSHIP: "Partenariat",
};

export type OfferCardData = {
  id: string;
  title: string;
  organizationName: string;
  organizationVerified?: boolean;
  domainNameFr?: string | null;
  cityNameFr?: string | null;
  countryNameFr?: string | null;
  excerpt?: string | null;
  publishedAt?: string | null;
  opportunityType?: string | null;
  remote?: boolean | null;
};

type OfferCardProps = {
  offer: OfferCardData;
  className?: string;
  ctaLabel?: string;
  /** Mise en avant (landing) : plus d’air, extrait plus long. */
  featured?: boolean;
  featuredLabel?: string;
};

function formatPublishedAt(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Douala",
  }).format(date);
}

function orgInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    const first = parts[0] ?? "";
    return first.slice(0, 2).toUpperCase();
  }
  const a = parts[0]?.[0] ?? "";
  const b = parts[1]?.[0] ?? "";
  return `${a}${b}`.toUpperCase();
}

export function OfferCard({
  offer,
  className,
  ctaLabel = "Voir l'offre",
  featured = false,
  featuredLabel = "À la une",
}: OfferCardProps) {
  const place = [offer.cityNameFr, offer.countryNameFr].filter(Boolean).join(", ");
  const opportunityLabel = offer.opportunityType
    ? (OPPORTUNITY_LABELS[offer.opportunityType] ?? null)
    : null;
  const publishedLabel = formatPublishedAt(offer.publishedAt);
  const hasMeta = Boolean(place || publishedLabel || offer.remote);

  return (
    <article
      className={cn(
        "group bg-surface-container-lowest ring-outline-variant/35 hover:ring-primary/30 relative flex h-full flex-col overflow-hidden rounded-2xl shadow-[0_1px_2px_color-mix(in_oklab,var(--color-on-surface)_4%,transparent)] ring-1 transition-[transform,box-shadow,ring-color] duration-[var(--animate-duration-enter)] hover:-translate-y-1 hover:shadow-lg",
        featured && "sm:flex-row",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "from-primary via-primary-container to-secondary-container absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-90 transition-opacity duration-[var(--animate-duration-state)] group-hover:opacity-100",
          featured &&
            "sm:inset-x-auto sm:inset-y-0 sm:left-0 sm:h-full sm:w-1.5 sm:bg-gradient-to-b",
        )}
      />

      <Link
        href={`/offres/${offer.id}`}
        className="focus-visible:ring-ring absolute inset-0 z-10 rounded-2xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        aria-label={`${offer.title} — ${ctaLabel}`}
      />

      {featured ? (
        <div
          aria-hidden
          className="bg-surface-container relative hidden w-[min(42%,18rem)] shrink-0 overflow-hidden sm:block"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,color-mix(in_oklab,var(--color-primary)_22%,transparent),transparent_55%),radial-gradient(ellipse_at_80%_80%,color-mix(in_oklab,var(--color-secondary-container)_35%,transparent),transparent_50%)]" />
          <div className="absolute inset-0 flex flex-col justify-between p-6">
            <span className="bg-surface-container-lowest/90 font-heading text-primary ring-outline-variant/40 flex size-14 items-center justify-center rounded-2xl text-lg font-semibold tracking-tight shadow-sm ring-1">
              {orgInitials(offer.organizationName)}
            </span>
            <div className="space-y-1">
              <p className="text-primary text-[0.6875rem] font-semibold tracking-[0.12em] uppercase">
                {featuredLabel}
              </p>
              <p className="font-heading text-on-surface text-sm leading-snug font-semibold">
                {offer.organizationName}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className={cn("flex flex-1 flex-col gap-4 p-5 sm:p-6", featured && "sm:p-7 lg:p-8")}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {opportunityLabel ? (
              <Badge variant="outline" className="gap-1 font-medium">
                <Briefcase className="size-3" aria-hidden />
                {opportunityLabel}
              </Badge>
            ) : null}
            {offer.domainNameFr ? <Badge variant="domain">{offer.domainNameFr}</Badge> : null}
          </div>
          {!featured ? (
            <span
              aria-hidden
              className="bg-primary/8 font-heading text-primary ring-primary/10 group-hover:bg-primary/12 flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ring-1 transition-colors duration-[var(--animate-duration-state)]"
            >
              {orgInitials(offer.organizationName)}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5">
          <h3
            className={cn(
              "font-heading text-on-surface group-hover:text-primary leading-snug font-semibold text-balance transition-colors duration-[var(--animate-duration-state)]",
              featured ? "text-xl sm:text-2xl" : "text-base sm:text-lg",
            )}
          >
            {offer.title}
          </h3>
          <p className="text-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="text-on-surface font-medium">{offer.organizationName}</span>
            {offer.organizationVerified ? (
              <span className="text-tertiary inline-flex items-center gap-1">
                <BadgeCheck className="size-3.5" aria-hidden />
                Vérifié
              </span>
            ) : null}
          </p>
        </div>

        {hasMeta ? (
          <div
            className={cn(
              "bg-surface-container-low/90 text-on-surface-variant ring-outline-variant/25 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-3 py-2.5 text-sm ring-1",
              featured && "sm:px-4 sm:py-3",
            )}
          >
            {place ? (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <MapPin className="text-primary size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{place}</span>
              </span>
            ) : null}
            {publishedLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="text-primary size-3.5 shrink-0" aria-hidden />
                {publishedLabel}
              </span>
            ) : null}
            {offer.remote ? (
              <Badge variant="available" className="ml-auto">
                Télétravail
              </Badge>
            ) : null}
          </div>
        ) : null}

        {offer.excerpt ? (
          <p
            className={cn(
              "text-on-surface-variant text-sm leading-relaxed",
              featured ? "line-clamp-3 sm:text-base" : "line-clamp-2",
            )}
          >
            {offer.excerpt}
          </p>
        ) : null}

        <div className="border-outline-variant/40 mt-auto flex items-center justify-between gap-2 border-t pt-4">
          <span className="text-primary inline-flex items-center gap-1.5 text-sm font-semibold">
            {ctaLabel}
            <ArrowRight
              className="size-4 transition-transform duration-[var(--animate-duration-state)] group-hover:translate-x-0.5"
              aria-hidden
            />
          </span>
        </div>
      </div>
    </article>
  );
}
