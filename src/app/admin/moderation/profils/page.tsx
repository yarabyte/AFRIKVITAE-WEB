import { UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { ModerationProfileRow } from "@/components/admin/moderation-profile-row";
import { Skeleton } from "@/components/ui/skeleton";
import { adminModerationProfilesQuerySchema } from "@/schemas/admin-moderation";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listModerationProfiles } from "@/server/services/admin-moderation.service";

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
  const parsed = adminModerationProfilesQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : adminModerationProfilesQuerySchema.parse({});
  const result = await listModerationProfiles(viewer, query);

  return (
    <div className="space-y-5">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <p className="mb-2 text-sm">
          <Link href="/admin/moderation" className="text-primary hover:underline">
            Modération
          </Link>
          <span className="text-on-surface-variant"> / Profils</span>
        </p>
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <UserRound className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Profils en attente
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Approuver, rejeter ou demander une correction.
            </p>
          </div>
        </div>
      </div>

      <AdminListToolbar searchPlaceholder="Nom, titre ou e-mail…" total={result.total} />
      {result.items.length === 0 ? (
        <div className="border-outline-variant bg-surface-container-low rounded-xl border border-dashed px-4 py-14 text-center">
          <p className="text-on-surface text-sm font-medium">Aucun résultat</p>
          <p className="text-on-surface-variant mt-1 text-sm">Aucun profil en attente.</p>
        </div>
      ) : (
        <ul className="divide-outline-variant/60 border-outline-variant/70 bg-surface-container-lowest divide-y overflow-hidden rounded-xl border">
          {result.items.map((item) => (
            <ModerationProfileRow key={item.id} {...item} />
          ))}
        </ul>
      )}
      <AdminPagination page={result.page} totalPages={result.totalPages} />
    </div>
  );
}

export default async function ModerationProfilesPage({ searchParams }: PageProps) {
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
