import { Suspense } from "react";

import { CandidateOffersPanel, type CandidateOffersTab } from "@/components/candidate/offers-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listCandidateApplications } from "@/server/services/application.service";
import { listCandidateTargetedOffers } from "@/server/services/candidate-offers.service";

export const instant = false;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function resolveTab(raw: string | undefined): CandidateOffersTab {
  return raw === "targeted" ? "targeted" : "applications";
}

async function OffersBody({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["CANDIDATE"]);
  const tab = resolveTab(firstParam(searchParams.tab));

  const [applications, offers] = await Promise.all([
    listCandidateApplications(viewer, { limit: 50 }),
    listCandidateTargetedOffers(viewer, { tab: "targeted", limit: 50 }),
  ]);

  return (
    <CandidateOffersPanel
      tab={tab}
      applications={applications.items}
      applicationsTotal={applications.total}
      offers={offers.items}
      offersTotal={offers.total}
    />
  );
}

function OffersFallback() {
  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <Skeleton className="h-12 w-56 rounded-lg" />
      <Skeleton className="h-11 w-full rounded-md" />
      <Skeleton className="h-36 w-full rounded-lg" />
      <Skeleton className="h-36 w-full rounded-lg" />
    </div>
  );
}

export default async function CandidateOffersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense fallback={<OffersFallback />}>
      <OffersBody searchParams={params} />
    </Suspense>
  );
}
