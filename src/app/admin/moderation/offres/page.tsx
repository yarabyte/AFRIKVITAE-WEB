import { Briefcase } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { ModerationOfferRow } from "@/components/admin/moderation-offer-row";
import { Skeleton } from "@/components/ui/skeleton";
import { adminModerationOffersQuerySchema } from "@/schemas/admin-moderation";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listModerationOffers } from "@/server/services/admin-moderation.service";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function Body({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  const raw = {
    page: firstParam(searchParams.page),
    limit: firstParam(searchParams.limit),
    q: firstParam(searchParams.q),
    sort: firstParam(searchParams.sort),
    order: firstParam(searchParams.order),
  };
  const parsed = adminModerationOffersQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : adminModerationOffersQuerySchema.parse({});
  const result = await listModerationOffers(viewer, query);

  return (
    <div className="space-y-5">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <p className="mb-2 text-sm">
          <Link href="/admin/moderation" className="text-primary hover:underline">
            Modération
          </Link>
          <span className="text-on-surface-variant"> / Offres</span>
        </p>
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Briefcase className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Offres en validation
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Approuver pour publier, ou rejeter (retour brouillon).
            </p>
          </div>
        </div>
      </div>

      <AdminListToolbar searchPlaceholder="Titre ou organisation…" total={result.total} />
      {result.items.length === 0 ? (
        <div className="border-outline-variant bg-surface-container-low rounded-xl border border-dashed px-4 py-14 text-center">
          <p className="text-on-surface text-sm font-medium">Aucun résultat</p>
          <p className="text-on-surface-variant mt-1 text-sm">Aucune offre en validation.</p>
        </div>
      ) : (
        <ul className="divide-outline-variant/60 border-outline-variant/70 bg-surface-container-lowest divide-y overflow-hidden rounded-xl border">
          {result.items.map((item) => (
            <ModerationOfferRow key={item.id} {...item} />
          ))}
        </ul>
      )}
      <AdminPagination page={result.page} totalPages={result.totalPages} />
    </div>
  );
}

export default async function ModerationOffersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <Body searchParams={params} />
    </Suspense>
  );
}
