import Link from "next/link";
import { notFound } from "next/navigation";

import { CandidateCvButton } from "@/components/admin/candidate-cv-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { NotFoundError } from "@/server/http/errors";
import { getAdminCandidate } from "@/server/services/admin-candidates.service";

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminCandidateDetailPage({ params }: PageProps) {
  const { id } = await params;
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

  let candidate;
  try {
    candidate = await getAdminCandidate(viewer, id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }

  const location = [candidate.cityLabel, candidate.countryLabel].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
            <Link href="/admin/candidats">Retour à la liste</Link>
          </Button>
          <h1 className="font-heading text-on-surface text-2xl font-semibold">
            {candidate.firstName} {candidate.lastName}
          </h1>
          <p className="text-on-surface-variant mt-1 text-sm">
            {candidate.headline ?? "Sans titre"} · {candidate.email}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge
              variant={
                candidate.moderationStatus === "APPROVED"
                  ? "available"
                  : candidate.moderationStatus === "REJECTED"
                    ? "rejected"
                    : "pending"
              }
            >
              {candidate.moderationStatus}
            </Badge>
            <Badge variant="outline" className="font-mono tabular-nums">
              {candidate.completeness}&nbsp;%
            </Badge>
            {candidate.badges.map((b) => (
              <Badge key={b.kind} variant="verified">
                {b.kind}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/utilisateurs/${candidate.userId}`}>Compte utilisateur</Link>
          </Button>
          {candidate.hasCurrentCv ? <CandidateCvButton candidateId={candidate.id} /> : null}
        </div>
      </div>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Profil</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-on-surface-variant">Domaine</dt>
            <dd>{candidate.domainLabel ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Lieu</dt>
            <dd>{location || "—"}</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Expérience</dt>
            <dd className="tabular-nums">{candidate.yearsExperience} ans</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Disponibilité</dt>
            <dd>{candidate.availability}</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Visibilité CV</dt>
            <dd>{candidate.cvVisibility}</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Recherche</dt>
            <dd>
              {candidate.isActive ? "Actif" : "Inactif"} /{" "}
              {candidate.isSearchable ? "Visible" : "Masqué"}
            </dd>
          </div>
        </dl>
        {candidate.summary ? (
          <p className="text-on-surface mt-4 text-sm whitespace-pre-wrap">{candidate.summary}</p>
        ) : null}
        {candidate.moderationNote ? (
          <p className="bg-surface-container text-on-surface-variant mt-3 rounded-md px-3 py-2 text-sm">
            Note de modération : {candidate.moderationNote}
          </p>
        ) : null}
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">
          Candidatures ({candidate.applications.length})
        </h2>
        {candidate.applications.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucune candidature.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {candidate.applications.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  {a.offerTitle} · {a.organizationName}
                </span>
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

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">
          Sollicitations reçues ({candidate.contactRequests.length})
        </h2>
        {candidate.contactRequests.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucune sollicitation.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {candidate.contactRequests.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{c.organizationName}</span>
                <span className="text-on-surface-variant">
                  {c.status} ·{" "}
                  {new Date(c.createdAt).toLocaleDateString("fr-FR", {
                    timeZone: "Africa/Douala",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">
          Signalements ({candidate.reports.length})
        </h2>
        {candidate.reports.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucun signalement.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {candidate.reports.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{r.reason}</span>
                <span className="text-on-surface-variant">
                  {r.status} ·{" "}
                  {new Date(r.createdAt).toLocaleDateString("fr-FR", {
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
