import Link from "next/link";
import { notFound } from "next/navigation";

import { OfferActionsPanel } from "@/components/admin/offer-actions-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { NotFoundError } from "@/server/http/errors";
import { getAdminOffer } from "@/server/services/admin-offers.service";

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminOfferDetailPage({ params }: PageProps) {
  const { id } = await params;
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

  let offer;
  try {
    offer = await getAdminOffer(viewer, id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }

  const location = [offer.cityLabel, offer.countryLabel].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link href="/admin/offres">Retour à la liste</Link>
        </Button>
        <h1 className="font-heading text-on-surface text-2xl font-semibold">{offer.title}</h1>
        <p className="text-on-surface-variant mt-1 text-sm">
          <Link
            href={`/admin/organisations/${offer.organizationId}`}
            className="text-primary hover:underline"
          >
            {offer.organizationName}
          </Link>
          {location ? ` · ${location}` : ""}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="outline">{offer.status}</Badge>
          <Badge variant={offer.diffusionMode === "CONFIDENTIAL" ? "confidential" : "outline"}>
            {offer.diffusionMode === "CONFIDENTIAL" ? "Confidentielle" : "Publique"}
          </Badge>
          {offer.domainLabel ? <Badge variant="domain">{offer.domainLabel}</Badge> : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
          <h2 className="font-heading text-lg font-semibold">Détails</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-on-surface-variant">Type</dt>
              <dd>{offer.opportunityType}</dd>
            </div>
            <div>
              <dt className="text-on-surface-variant">Expérience</dt>
              <dd className="tabular-nums">
                {offer.experienceMin}
                {offer.experienceMax != null ? `–${offer.experienceMax}` : "+"} ans
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-variant">Télétravail</dt>
              <dd>{offer.remote ? "Oui" : "Non"}</dd>
            </div>
            <div>
              <dt className="text-on-surface-variant">Créée par</dt>
              <dd>
                <Link
                  href={`/admin/utilisateurs/${offer.createdById}`}
                  className="text-primary hover:underline"
                >
                  {offer.createdByName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-variant">Publication</dt>
              <dd className="tabular-nums">
                {offer.publishedAt
                  ? new Date(offer.publishedAt).toLocaleDateString("fr-FR", {
                      timeZone: "Africa/Douala",
                    })
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-variant">Expiration</dt>
              <dd className="tabular-nums">
                {offer.expiresAt
                  ? new Date(offer.expiresAt).toLocaleDateString("fr-FR", {
                      timeZone: "Africa/Douala",
                    })
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="text-on-surface mt-4 text-sm whitespace-pre-wrap">{offer.description}</p>
        </section>

        <OfferActionsPanel offerId={offer.id} status={offer.status} />
      </div>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">
          Candidatures ({offer.applicationsCount})
        </h2>
        {offer.applications.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucune candidature.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {offer.applications.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{a.candidateName}</span>
                <span className="text-on-surface-variant">
                  {a.status} ·{" "}
                  {new Date(a.createdAt).toLocaleDateString("fr-FR", {
                    timeZone: "Africa/Douala",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
