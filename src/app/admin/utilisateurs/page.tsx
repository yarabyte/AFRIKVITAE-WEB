import { Users } from "lucide-react";
import { Suspense } from "react";

import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { UsersTable } from "@/components/admin/users-table";
import { Skeleton } from "@/components/ui/skeleton";
import { adminUsersListQuerySchema } from "@/schemas/admin-users";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listAdminUsers } from "@/server/services/admin-users.service";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function UsersBody({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

  const raw = {
    page: firstParam(searchParams.page),
    limit: firstParam(searchParams.limit),
    q: firstParam(searchParams.q),
    role: firstParam(searchParams.role),
    status: firstParam(searchParams.status),
    createdFrom: firstParam(searchParams.createdFrom),
    createdTo: firstParam(searchParams.createdTo),
    sort: firstParam(searchParams.sort),
    order: firstParam(searchParams.order),
  };

  const parsed = adminUsersListQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : adminUsersListQuerySchema.parse({});

  const result = await listAdminUsers(viewer, query);

  const exportParams = new URLSearchParams();
  if (query.q) exportParams.set("q", query.q);
  if (query.role) exportParams.set("role", query.role);
  if (query.status) exportParams.set("status", query.status);
  if (query.createdFrom) exportParams.set("createdFrom", query.createdFrom);
  if (query.createdTo) exportParams.set("createdTo", query.createdTo);
  if (query.sort) exportParams.set("sort", query.sort);
  if (query.order) exportParams.set("order", query.order);
  const exportQs = exportParams.toString();

  return (
    <div className="space-y-5">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Users className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Utilisateurs
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Recherche, filtres et actions de gestion des comptes.
            </p>
          </div>
        </div>
      </div>

      <AdminListToolbar
        searchPlaceholder="Nom ou e-mail…"
        total={result.total}
        exportHref={`/api/v1/admin/users/export${exportQs ? `?${exportQs}` : ""}`}
        filters={[
          {
            key: "role",
            label: "Rôle",
            options: [
              { value: "CANDIDATE", label: "Candidat" },
              { value: "RECRUITER", label: "Recruteur" },
              { value: "MODERATOR", label: "Modérateur" },
              { value: "ADMIN", label: "Admin" },
              { value: "SUPER_ADMIN", label: "Super-admin" },
            ],
          },
          {
            key: "status",
            label: "Statut",
            options: [
              { value: "ACTIVE", label: "Actif" },
              { value: "SUSPENDED", label: "Suspendu" },
              { value: "DEACTIVATED", label: "Désactivé" },
              { value: "DELETED", label: "Supprimé" },
            ],
          },
        ]}
      />

      <UsersTable items={result.items} />
      <AdminPagination page={result.page} totalPages={result.totalPages} />
    </div>
  );
}

export default async function AdminUsersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <UsersBody searchParams={params} />
    </Suspense>
  );
}
