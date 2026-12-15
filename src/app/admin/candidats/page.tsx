import { UserRound } from "lucide-react";
import { Suspense } from "react";

import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { CandidatesTable } from "@/components/admin/candidates-table";
import { Skeleton } from "@/components/ui/skeleton";
import { adminCandidatesListQuerySchema } from "@/schemas/admin-candidates";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listAdminCandidates } from "@/server/services/admin-candidates.service";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function CandidatesBody({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  const raw = {
    page: firstParam(searchParams.page),
    limit: firstParam(searchParams.limit),
    q: firstParam(searchParams.q),
    moderationStatus: firstParam(searchParams.moderationStatus),
    sort: firstParam(searchParams.sort),
    order: firstParam(searchParams.order),
  };
  const parsed = adminCandidatesListQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : adminCandidatesListQuerySchema.parse({});

  const result = await listAdminCandidates(viewer, query);
  const exportParams = new URLSearchParams();
  if (query.q) exportParams.set("q", query.q);
  if (query.moderationStatus) exportParams.set("moderationStatus", query.moderationStatus);
  const exportQs = exportParams.toString();

  return (
    <div className="space-y-5">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <UserRound className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Candidats
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Profils, complétude, modération et badges.
            </p>
          </div>
        </div>
      </div>

      <AdminListToolbar
        searchPlaceholder="Nom, titre ou e-mail…"
        total={result.total}
        exportHref={`/api/v1/admin/candidates/export${exportQs ? `?${exportQs}` : ""}`}
        filters={[
          {
            key: "moderationStatus",
            label: "Modération",
            options: [
              { value: "PENDING", label: "En attente" },
              { value: "APPROVED", label: "Approuvé" },
              { value: "REJECTED", label: "Rejeté" },
            ],
          },
        ]}
      />
      <CandidatesTable items={result.items} />
      <AdminPagination page={result.page} totalPages={result.totalPages} />
    </div>
  );
}

export default async function AdminCandidatesPage({ searchParams }: PageProps) {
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
      <CandidatesBody searchParams={params} />
    </Suspense>
  );
}
