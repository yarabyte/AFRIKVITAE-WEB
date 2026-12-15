import { Suspense } from "react";

import { RecruiterOffersPanel } from "@/components/recruiter/offers-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { offerStatusSchema, recruiterOffersQuerySchema } from "@/schemas/offer";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getEntitlements } from "@/server/policies/entitlements";
import { listRecruiterOffers } from "@/server/services/offer.service";

export const instant = false;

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
  const viewer = await requireSpaceViewer(["RECRUITER"]);
  const statusRaw = firstParam(searchParams.status);
  const statusParsed = statusRaw ? offerStatusSchema.safeParse(statusRaw) : null;
  const status = statusParsed?.success ? statusParsed.data : undefined;

  const query = recruiterOffersQuerySchema.parse({
    status,
    cursor: firstParam(searchParams.cursor),
    limit: firstParam(searchParams.limit),
  });

  const [data, entitlements] = await Promise.all([
    listRecruiterOffers(viewer, query),
    getEntitlements(viewer),
  ]);

  return (
    <RecruiterOffersPanel data={data} entitlements={entitlements} statusFilter={status ?? ""} />
  );
}

function OffersFallback() {
  return (
    <div className="flex w-full flex-col gap-4">
      <Skeleton className="h-8 w-64 rounded-lg" />
      <Skeleton className="h-14 w-full rounded-lg" />
      <div className="flex gap-2">
        <Skeleton className="h-7 w-20 rounded-full" />
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="h-7 w-28 rounded-full" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Skeleton className="h-44 rounded-lg" />
        <Skeleton className="h-44 rounded-lg" />
      </div>
    </div>
  );
}

export default async function RecruiterOffersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense fallback={<OffersFallback />}>
      <OffersBody searchParams={params} />
    </Suspense>
  );
}
