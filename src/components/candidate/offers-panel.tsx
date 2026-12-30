import Link from "next/link";
import type { z } from "zod";

import { CandidatePageHeader } from "@/components/candidate/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateDouala } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { candidateApplicationListItemSchema, candidateOfferCardSchema } from "@/schemas/offer";

type ApplicationItem = z.infer<typeof candidateApplicationListItemSchema>;
type OfferItem = z.infer<typeof candidateOfferCardSchema>;

export type CandidateOffersTab = "applications" | "targeted";

const OPPORTUNITY_LABELS: Record<OfferItem["opportunityType"], string> = {
  EMPLOYMENT: "Emploi",
  MISSION: "Mission",
  CONSULTING: "Conseil",
  PROJECT: "Projet",
  FREELANCE: "Freelance",
  PARTNERSHIP: "Partenariat",
};

function applicationBadgeVariant(
  status: ApplicationItem["status"],
): React.ComponentProps<typeof Badge>["variant"] {
  switch (status) {
    case "INTERVIEW":
    case "OFFER":
    case "HIRED":
      return "available";
    case "IN_REVIEW":
    case "SHORTLISTED":
      return "notice";
    case "REJECTED":
      return "rejected";
    case "WITHDRAWN":
      return "pending";
    default:
      return "pending";
  }
}

type CandidateOffersPanelProps = {
  tab: CandidateOffersTab;
  applications: ApplicationItem[];
  applicationsTotal: number;
  offers: OfferItem[];
  offersTotal: number;
};

export function CandidateOffersPanel({
  tab,
  applications,
  applicationsTotal,
  offers,
  offersTotal,
}: CandidateOffersPanelProps) {
  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <CandidatePageHeader
        eyebrow="Espace candidat"
        title="Offres & suivi"
        description="Suivez vos candidatures et découvrez les offres alignées avec votre profil."
      />

      <div
        role="tablist"
        aria-label="Filtrer par vue"
        className="border-outline-variant bg-surface-container grid max-w-xl grid-cols-2 gap-1 rounded-lg border p-1"
      >
        <Link
          href="/espace-candidat/offres?tab=applications"
          role="tab"
          aria-selected={tab === "applications"}
          className={cn(
            "rounded-sm px-3 py-2 text-center text-sm font-semibold transition-colors",
            tab === "applications"
              ? "bg-surface-container-lowest text-primary shadow-sm"
              : "text-on-surface-variant hover:text-on-surface",
          )}
        >
          Mes candidatures ({applicationsTotal})
        </Link>
        <Link
          href="/espace-candidat/offres?tab=targeted"
          role="tab"
          aria-selected={tab === "targeted"}
          className={cn(
            "rounded-sm px-3 py-2 text-center text-sm font-semibold transition-colors",
            tab === "targeted"
              ? "bg-surface-container-lowest text-primary shadow-sm"
              : "text-on-surface-variant hover:text-on-surface",
          )}
        >
          Offres ciblées ({offersTotal})
        </Link>
      </div>

      {tab === "applications" ? (
        <ApplicationsList items={applications} />
      ) : (
        <TargetedOffersList items={offers} />
      )}
    </div>
  );
}

function ApplicationsList({ items }: { items: ApplicationItem[] }) {
  if (items.length === 0) {
    return (
      <div className="border-outline-variant bg-surface-container-lowest rounded-xl border border-dashed px-4 py-10 text-center">
        <p className="text-on-surface-variant text-sm">
          Aucune candidature pour l&apos;instant. Découvrez les offres compatibles avec votre
          profil.
        </p>
        <Button asChild variant="secondary" size="sm" className="mt-4">
          <Link href="/espace-candidat/offres?tab=targeted">Voir les offres ciblées</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((app) => {
        const opportunityLabel = OPPORTUNITY_LABELS[app.opportunityType];
        const meta = [app.organizationName, app.cityNameFr, opportunityLabel]
          .filter(Boolean)
          .join(" · ");
        const submitted = formatDateDouala(app.submittedAt, {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
        const subtitleParts = [`Candidature envoyée le ${submitted}`, app.eventSubtitleFr].filter(
          Boolean,
        );

        return (
          <li key={app.id}>
            <article className="border-outline-variant bg-surface-container-lowest hover:border-primary/30 flex flex-col gap-3 rounded-xl border p-4 shadow-sm transition-colors">
              <header className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {app.domainNameFr ? (
                    <p className="text-primary text-xs font-semibold">{app.domainNameFr}</p>
                  ) : null}
                  <h2 className="font-heading text-on-surface text-base font-semibold text-balance">
                    {app.offerTitle}
                  </h2>
                  <p className="text-on-surface-variant text-sm">{meta}</p>
                </div>
                <Badge variant={applicationBadgeVariant(app.status)} className="shrink-0">
                  {app.statusLabelFr}
                </Badge>
              </header>
              <p className="text-on-surface-variant text-sm">{subtitleParts.join(" · ")}</p>
              <footer className="border-outline-variant flex items-center justify-between gap-2 border-t pt-3">
                {app.hasRecruiterReply ? (
                  <span className="text-tertiary text-xs font-semibold">Réponse reçue</span>
                ) : app.status === "IN_REVIEW" || app.status === "SHORTLISTED" ? (
                  <span className="text-on-surface-variant text-sm">Dossier transmis</span>
                ) : (
                  <span className="text-on-surface-variant text-sm" />
                )}
                {app.hasRecruiterReply ? (
                  <Button asChild size="sm">
                    <Link href="/espace-candidat/messages">Répondre</Link>
                  </Button>
                ) : (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/offres/${app.offerId}`}>Voir l&apos;offre</Link>
                  </Button>
                )}
              </footer>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

function TargetedOffersList({ items }: { items: OfferItem[] }) {
  if (items.length === 0) {
    return (
      <div className="border-outline-variant bg-surface-container-lowest rounded-xl border border-dashed px-4 py-10 text-center">
        <p className="text-on-surface-variant text-sm">
          Aucune offre ciblée pour le moment. Enrichissez votre profil pour améliorer le matching.
        </p>
        <Button asChild variant="secondary" size="sm" className="mt-4">
          <Link href="/espace-candidat/profil">Compléter mon profil</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((offer) => {
        const opportunityLabel = OPPORTUNITY_LABELS[offer.opportunityType];
        const meta = [offer.organizationName, offer.cityNameFr, opportunityLabel]
          .filter(Boolean)
          .join(" · ");
        const ctaLabel = offer.action === "apply" ? "Postuler" : "Consulter";
        const reasons = offer.matchReasons.join(" · ");

        return (
          <li key={offer.id}>
            <article
              className="border-outline-variant bg-surface-container-lowest hover:border-primary/30 flex flex-col gap-3 rounded-xl border p-4 shadow-sm transition-colors"
              title={reasons || undefined}
            >
              <header className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {offer.domainNameFr ? (
                    <p className="text-primary text-xs font-semibold">{offer.domainNameFr}</p>
                  ) : null}
                  <h2 className="font-heading text-on-surface text-base font-semibold text-balance">
                    {offer.title}
                  </h2>
                  <p className="text-on-surface-variant text-sm text-balance">{meta}</p>
                </div>
                <Badge
                  variant="available"
                  className="shrink-0 tabular-nums"
                  title={reasons || undefined}
                >
                  {offer.matchScore}&nbsp;% match
                </Badge>
              </header>
              {offer.excerpt ? (
                <p className="text-on-surface-variant line-clamp-2 text-sm text-pretty">
                  {offer.excerpt}
                </p>
              ) : null}
              {offer.matchReasons.length > 0 ? (
                <p className="text-on-surface-variant text-xs">{reasons}</p>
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
  );
}
