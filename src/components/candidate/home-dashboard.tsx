import Link from "next/link";
import { Eye, FileText, Search } from "lucide-react";
import type { z } from "zod";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { candidateHomeResponseSchema } from "@/schemas/candidate";
import { cn } from "@/lib/utils";

type CandidateHome = z.infer<typeof candidateHomeResponseSchema>;

const OPPORTUNITY_LABELS: Record<
  CandidateHome["compatibleOffers"][number]["opportunityType"],
  string
> = {
  EMPLOYMENT: "Emploi",
  MISSION: "Mission",
  CONSULTING: "Conseil",
  PROJECT: "Projet",
  FREELANCE: "Freelance",
  PARTNERSHIP: "Partenariat",
};

function initials(firstName: string, lastName: string): string {
  const a = firstName.trim()[0] ?? "";
  const b = lastName.trim()[0] ?? "";
  return `${a}${b}`.toUpperCase() || "?";
}

function formatChangePercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value} %`;
}

type CandidateHomeDashboardProps = {
  data: CandidateHome;
};

export function CandidateHomeDashboard({ data }: CandidateHomeDashboardProps) {
  const { identity, completeness, stats, compatibleOffers } = data;
  const fullName = `${identity.firstName} ${identity.lastName}`.trim();
  const availableNow = identity.availability === "IMMEDIATE";

  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <header className="flex items-center gap-3">
        <Avatar size="lg" className="border-outline-variant border">
          {identity.photoUrl ? <AvatarImage src={identity.photoUrl} alt={fullName} /> : null}
          <AvatarFallback className="bg-primary-container text-on-primary-container">
            {initials(identity.firstName, identity.lastName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-on-surface-variant text-sm">Bonjour,</p>
          <h1 className="font-heading text-on-surface truncate text-xl font-semibold tracking-tight md:text-2xl">
            {fullName}
          </h1>
        </div>
      </header>

      <section className="border-outline-variant bg-surface-container-lowest flex items-center justify-between gap-3 rounded-lg border p-4 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span
            role="status"
            aria-label={identity.availabilityLabelFr}
            className={cn(
              "inline-block size-3 shrink-0 rounded-full",
              availableNow ? "bg-tertiary" : "bg-outline",
            )}
          />
          <div className="min-w-0">
            <p className="text-on-surface font-medium">{identity.availabilityLabelFr}</p>
            <p className="text-on-surface-variant truncate text-sm">{identity.locationLine}</p>
          </div>
        </div>
        <Button asChild variant="secondary" size="sm" className="shrink-0 rounded-full">
          <Link href="/espace-candidat/profil">Modifier</Link>
        </Button>
      </section>

      {completeness.score < 100 ? (
        <section
          aria-label="Complétude du profil"
          className="bg-primary text-on-primary flex flex-col gap-3 rounded-lg p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-on-primary-container text-xs font-medium">Complétude du profil</p>
              <h2 className="font-heading text-xl font-bold tabular-nums">
                {completeness.score}&nbsp;% complété
              </h2>
            </div>
            <span className="border-on-primary-container bg-primary-container inline-flex size-12 shrink-0 items-center justify-center rounded-full border-2">
              <FileText className="text-on-primary size-5" aria-hidden />
            </span>
          </div>
          <div
            className="bg-primary-container h-2 w-full overflow-hidden rounded-full"
            role="progressbar"
            aria-valuenow={completeness.score}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Profil complété à ${completeness.score} pour cent`}
          >
            <div
              className="bg-secondary-container h-full rounded-full transition-[width] duration-250"
              style={{ width: `${completeness.score}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-on-primary-container text-sm">
              {completeness.topHintFr ??
                "Complétez les informations manquantes pour renforcer votre visibilité."}
            </p>
            <Button
              asChild
              size="sm"
              className="bg-surface-container-lowest text-primary hover:bg-surface-container-low shrink-0"
            >
              <Link href="/espace-candidat/profil">Compléter</Link>
            </Button>
          </div>
        </section>
      ) : (
        <section
          aria-label="Complétude du profil"
          className="border-tertiary/30 bg-tertiary-container/40 text-on-tertiary-container rounded-lg border px-4 py-3 text-sm"
        >
          Profil complété à 100&nbsp;% — vous êtes prêt à être découvert.
        </section>
      )}

      <section className="grid grid-cols-2 gap-3" aria-label="Statistiques de visibilité">
        <div className="border-outline-variant bg-surface-container-lowest flex h-full flex-col gap-1 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <Eye className="text-primary size-5" aria-hidden />
            {stats.profileViews30d.changePercent !== null ? (
              <span
                className={cn(
                  "text-xs font-semibold tabular-nums",
                  stats.profileViews30d.changePercent >= 0 ? "text-tertiary" : "text-error",
                )}
              >
                {formatChangePercent(stats.profileViews30d.changePercent)}
              </span>
            ) : null}
          </div>
          <p className="font-heading text-on-surface text-2xl font-bold tabular-nums">
            {stats.profileViews30d.count}
          </p>
          <p className="text-on-surface-variant text-sm">Vues recruteurs (30 j)</p>
        </div>

        <div className="border-outline-variant bg-surface-container-lowest flex h-full flex-col gap-1 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <Search className="text-secondary size-5" aria-hidden />
            {stats.searchAppearances30d.locked ? (
              <Badge variant="premium">Talent Premium</Badge>
            ) : null}
          </div>
          {stats.searchAppearances30d.locked ? (
            <>
              <p className="font-heading text-on-surface-variant text-2xl font-bold tabular-nums">
                —
              </p>
              <p className="text-on-surface-variant text-sm">Apparitions recherche</p>
              <Button asChild variant="link" size="sm" className="mt-1 h-auto px-0">
                <Link href="/tarifs">Débloquer avec Talent Premium</Link>
              </Button>
            </>
          ) : (
            <>
              <p className="font-heading text-on-surface text-2xl font-bold tabular-nums">
                {stats.searchAppearances30d.count ?? 0}
              </p>
              <p className="text-on-surface-variant text-sm">Apparitions recherche</p>
            </>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-on-surface text-lg font-semibold">Offres compatibles</h2>
          <Link
            href="/espace-candidat/offres"
            className="text-primary text-sm font-semibold hover:underline"
          >
            Tout voir
          </Link>
        </div>

        {compatibleOffers.length === 0 ? (
          <div className="border-outline-variant bg-surface-container-lowest rounded-lg border border-dashed px-4 py-8 text-center">
            <p className="text-on-surface-variant text-sm">
              Aucune offre compatible pour le moment. Enrichissez votre profil pour améliorer le
              matching.
            </p>
            <Button asChild variant="secondary" size="sm" className="mt-4">
              <Link href="/espace-candidat/offres">Voir les offres</Link>
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {compatibleOffers.map((offer) => {
              const opportunityLabel = OPPORTUNITY_LABELS[offer.opportunityType];
              const meta = [offer.organizationName, offer.cityLabel, opportunityLabel]
                .filter(Boolean)
                .join(" · ");
              const ctaLabel = offer.action === "apply" ? "Postuler" : "Consulter";

              return (
                <li key={offer.id}>
                  <article className="border-outline-variant bg-surface-container-lowest flex flex-col gap-3 rounded-lg border p-4 shadow-sm">
                    <header className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {offer.domainNameFr ? (
                          <p className="text-primary text-xs font-semibold">{offer.domainNameFr}</p>
                        ) : null}
                        <h3 className="font-heading text-on-surface text-base font-semibold text-balance">
                          {offer.title}
                        </h3>
                        <p className="text-on-surface-variant text-sm text-balance">{meta}</p>
                      </div>
                      <Badge variant="available" className="shrink-0 tabular-nums">
                        {offer.matchPercent}&nbsp;% match
                      </Badge>
                    </header>
                    {offer.excerpt ? (
                      <p className="text-on-surface-variant line-clamp-2 text-sm text-pretty">
                        {offer.excerpt}
                      </p>
                    ) : null}
                    <footer className="border-outline-variant flex items-center justify-between gap-2 border-t pt-3">
                      <span className="text-on-surface-variant text-sm">
                        {offer.publishedAgoFr
                          ? `Publiée ${offer.publishedAgoFr}`
                          : "Date de publication indisponible"}
                      </span>
                      <Button
                        asChild
                        size="sm"
                        variant={offer.action === "apply" ? "default" : "secondary"}
                      >
                        <Link href={`/offres/${offer.id}`}>{ctaLabel}</Link>
                      </Button>
                    </footer>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
