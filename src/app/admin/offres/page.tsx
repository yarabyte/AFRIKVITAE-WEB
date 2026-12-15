import { Briefcase } from "lucide-react";
import { Suspense } from "react";

import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { OffersTable } from "@/components/admin/offers-table";
import { Skeleton } from "@/components/ui/skeleton";
import { adminOffersListQuerySchema } from "@/schemas/admin-offers";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listAdminOffers } from "@/server/services/admin-offers.service";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function OffersBody({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  const raw = {
    page: firstParam(searchParams.page),
    limit: firstParam(searchParams.limit),
    q: firstParam(searchParams.q),
    status: firstParam(searchParams.status),
    sort: firstParam(searchParams.sort),
    order: firstParam(searchParams.order),
  };
  const parsed = adminOffersListQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : adminOffersListQuerySchema.parse({});

  const result = await listAdminOffers(viewer, query);
  const exportParams = new URLSearchParams();
  if (query.q) exportParams.set("q", query.q);
  if (query.status) exportParams.set("status", query.status);
  const exportQs = exportParams.toString();

  return (
    <div className="space-y-5">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Briefcase className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Offres
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Toutes les offres : validation, suspension et suivi des candidatures.
            </p>
          </div>
        </div>
      </div>

      <AdminListToolbar
        searchPlaceholder="Titre ou organisation…"
        total={result.total}
        exportHref={`/api/v1/admin/offers/export${exportQs ? `?${exportQs}` : ""}`}
        filters={[
          {
            key: "status",
            label: "Statut",
            options: [
              { value: "PENDING_REVIEW", label: "En validation" },
              { value: "PUBLISHED", label: "Publiée" },
              { value: "SUSPENDED", label: "Suspendue" },
              { value: "DRAFT", label: "Brouillon" },
              { value: "CLOSED", label: "Clôturée" },
              { value: "EXPIRED", label: "Expirée" },
            ],
          },
        ]}
      />
      <OffersTable items={result.items} />
      <AdminPagination page={result.page} totalPages={result.totalPages} />
    </div>
  );
}

export default async function AdminOffersPage({ searchParams }: PageProps) {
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
      <OffersBody searchParams={params} />
    </Suspense>
  );
}
