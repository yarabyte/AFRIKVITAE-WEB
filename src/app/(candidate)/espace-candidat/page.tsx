import { Suspense } from "react";

import { CandidateHomeDashboard } from "@/components/candidate/home-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getCandidateHome } from "@/server/services/candidate-home.service";

export const instant = false;

async function CandidateHomeBody() {
  const viewer = await requireSpaceViewer(["CANDIDATE"]);
  const data = await getCandidateHome(viewer);
  return <CandidateHomeDashboard data={data} />;
}

function CandidateHomeFallback() {
  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <Skeleton className="h-12 w-64 rounded-lg" />
      <Skeleton className="h-20 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
      </div>
      <Skeleton className="h-40 w-full rounded-lg" />
    </div>
  );
}

export default function CandidateHomePage() {
  return (
    <Suspense fallback={<CandidateHomeFallback />}>
      <CandidateHomeBody />
    </Suspense>
  );
}
