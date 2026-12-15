import Link from "next/link";
import { notFound } from "next/navigation";

import { OrganizationActionsPanel } from "@/components/admin/organization-actions-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatXAF } from "@/lib/format";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { NotFoundError } from "@/server/http/errors";
import { getAdminOrganization } from "@/server/services/admin-organizations.service";

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminOrganizationDetailPage({ params }: PageProps) {
  const { id } = await params;
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

  let org;
  try {
    org = await getAdminOrganization(viewer, id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }

  const location = [org.cityLabel, org.countryLabel].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link href="/admin/organisations">Retour à la liste</Link>
        </Button>
        <h1 className="font-heading text-on-surface text-2xl font-semibold">{org.name}</h1>
        <p className="text-on-surface-variant mt-1 text-sm">
          {[org.sectorLabel, location].filter(Boolean).join(" · ") || "Sans secteur"}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge
            variant={
              org.verificationStatus === "VERIFIED"
                ? "verified"
                : org.verificationStatus === "REJECTED"
                  ? "rejected"
                  : "pending"
            }
          >
            {org.verificationStatus}
          </Badge>
          {org.subscription ? <Badge variant="premium">{org.subscription.planNameFr}</Badge> : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
          <h2 className="font-heading text-lg font-semibold">Informations</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Site</dt>
              <dd>{org.website ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Domaine pro</dt>
              <dd>{org.professionalEmailDomain ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Sollicitations</dt>
              <dd className="tabular-nums">
                {org.contactStats.accepted}/{org.contactStats.total}
                {org.contactStats.acceptanceRate !== null
                  ? ` (${org.contactStats.acceptanceRate}\u00a0%)`
                  : ""}
              </dd>
            </div>
          </dl>
          {org.description ? (
            <p className="text-on-surface-variant mt-3 text-sm whitespace-pre-wrap">
              {org.description}
            </p>
          ) : null}
        </section>

        <OrganizationActionsPanel
          organizationId={org.id}
          verificationStatus={org.verificationStatus}
          viewerRole={viewer.role}
          plans={org.recruiterPlans}
        />
      </div>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Membres</h2>
        <ul className="divide-outline-variant mt-3 divide-y text-sm">
          {org.members.map((m) => (
            <li key={m.userId} className="flex flex-wrap justify-between gap-2 py-2">
              <Link
                href={`/admin/utilisateurs/${m.userId}`}
                className="text-primary hover:underline"
              >
                {m.name} ({m.email})
              </Link>
              <span className="text-on-surface-variant">
                {m.role} · {m.status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Abonnement et quotas</h2>
        {org.subscription ? (
          <p className="mt-2 text-sm">
            {org.subscription.planNameFr} · {org.subscription.status} · jusqu&apos;au{" "}
            <span className="tabular-nums">
              {new Date(org.subscription.currentPeriodEnd).toLocaleDateString("fr-FR", {
                timeZone: "Africa/Douala",
              })}
            </span>
          </p>
        ) : (
          <p className="text-on-surface-variant mt-2 text-sm">Aucun abonnement actif.</p>
        )}
        {org.quotas.length > 0 ? (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {org.quotas.map((q) => (
              <li
                key={q.key}
                className="bg-surface-container rounded-md px-3 py-2 font-mono text-xs tabular-nums"
              >
                {q.key}: {q.used}
                {q.limit < 0 ? " / ∞" : ` / ${q.limit}`}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Paiements</h2>
        {org.payments.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucun paiement.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {org.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="font-mono tabular-nums">{formatXAF(p.amount)}</span>
                <span className="text-on-surface-variant">
                  {p.status} ·{" "}
                  {new Date(p.createdAt).toLocaleDateString("fr-FR", {
                    timeZone: "Africa/Douala",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Offres ({org.offers.length})</h2>
        {org.offers.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucune offre.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {org.offers.map((o) => (
              <li key={o.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{o.title}</span>
                <span className="text-on-surface-variant">{o.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Signalements ({org.reports.length})</h2>
        {org.reports.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucun signalement.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {org.reports.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{r.reason}</span>
                <span className="text-on-surface-variant">{r.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
