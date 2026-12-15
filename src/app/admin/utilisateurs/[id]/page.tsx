import Link from "next/link";
import { notFound } from "next/navigation";

import { UserActionsPanel } from "@/components/admin/user-actions-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { NotFoundError } from "@/server/http/errors";
import { getAdminUser } from "@/server/services/admin-users.service";

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminUserDetailPage({ params }: PageProps) {
  const { id } = await params;
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

  let user;
  try {
    user = await getAdminUser(viewer, id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
            <Link href="/admin/utilisateurs">Retour à la liste</Link>
          </Button>
          <h1 className="font-heading text-on-surface text-2xl font-semibold">{user.name}</h1>
          <p className="text-on-surface-variant mt-1 text-sm">{user.email}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="outline">{user.role ?? "Sans rôle"}</Badge>
            <Badge
              variant={
                user.status === "ACTIVE"
                  ? "available"
                  : user.status === "SUSPENDED" || user.status === "DELETED"
                    ? "rejected"
                    : "pending"
              }
            >
              {user.status}
            </Badge>
            <Badge variant={user.emailVerified ? "verified" : "pending"}>
              {user.emailVerified ? "E-mail vérifié" : "E-mail non vérifié"}
            </Badge>
          </div>
        </div>
        {user.candidateProfileId ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/candidats/${user.candidateProfileId}`}>
              Voir le profil candidat
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
          <h2 className="font-heading text-lg font-semibold">Identité</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Inscription</dt>
              <dd className="tabular-nums">
                {new Date(user.createdAt).toLocaleString("fr-FR", {
                  timeZone: "Africa/Douala",
                })}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Dernière activité</dt>
              <dd className="tabular-nums">
                {user.lastSeenAt
                  ? new Date(user.lastSeenAt).toLocaleString("fr-FR", {
                      timeZone: "Africa/Douala",
                    })
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Locale</dt>
              <dd>{user.locale}</dd>
            </div>
          </dl>
          {user.organizationMemberships.length > 0 ? (
            <div className="mt-4">
              <h3 className="text-sm font-medium">Organisations</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {user.organizationMemberships.map((m) => (
                  <li key={m.organizationId}>
                    <Link
                      href={`/admin/organisations/${m.organizationId}`}
                      className="text-primary hover:underline"
                    >
                      {m.organizationName}
                    </Link>{" "}
                    <span className="text-on-surface-variant">({m.role})</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <UserActionsPanel
          userId={user.id}
          status={user.status}
          emailVerified={user.emailVerified}
          role={user.role}
          viewerRole={viewer.role}
          isSelf={user.id === viewer.user.id}
        />
      </div>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Sessions ({user.sessions.length})</h2>
        {user.sessions.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucune session active.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {user.sessions.map((s) => (
              <li key={s.id} className="flex flex-col gap-1 py-2 sm:flex-row sm:justify-between">
                <span className="text-on-surface-variant truncate">{s.userAgent ?? "—"}</span>
                <span className="tabular-nums">
                  expire{" "}
                  {new Date(s.expiresAt).toLocaleString("fr-FR", {
                    timeZone: "Africa/Douala",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Notifications récentes</h2>
        {user.notifications.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucune notification.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y text-sm">
            {user.notifications.map((n) => (
              <li key={n.id} className="py-2">
                <p className="font-medium">{n.title}</p>
                <p className="text-on-surface-variant">{n.body}</p>
                <p className="text-on-surface-variant mt-1 text-xs tabular-nums">
                  {new Date(n.createdAt).toLocaleString("fr-FR", {
                    timeZone: "Africa/Douala",
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Journal d&apos;audit lié</h2>
        {user.auditLogs.length === 0 ? (
          <p className="text-on-surface-variant mt-2 text-sm">Aucune entrée.</p>
        ) : (
          <ul className="divide-outline-variant mt-3 divide-y font-mono text-xs">
            {user.auditLogs.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  {a.action} · {a.entityType}
                  {a.entityId ? `/${a.entityId.slice(0, 8)}` : ""}
                </span>
                <span className="text-on-surface-variant tabular-nums">
                  {new Date(a.createdAt).toLocaleString("fr-FR", {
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
