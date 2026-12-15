import { Suspense } from "react";

import { CandidateProfileView } from "@/components/candidate/profile-view";
import { Skeleton } from "@/components/ui/skeleton";
import type { Entitlements } from "@/server/policies/entitlements-types";
import { projectCandidate } from "@/server/policies/project-candidate";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getCandidateProfile } from "@/server/services/candidate-profile.service";
import {
  loadCandidateById,
  resolvePhotoUrl,
  toProjectable,
} from "@/server/services/recruiter-helpers";
import { NotFoundError } from "@/server/http/errors";
import type { TalentFull, TalentLimited } from "@/schemas/talent";

export const instant = false;

/** Entitlements fictifs d'un recruteur premium pour l'aperçu candidat. */
const PREVIEW_PREMIUM_ENTITLEMENTS: Entitlements = {
  planCode: "RECRUITER_PRO",
  planName: "Aperçu recruteur",
  status: "ACTIVE",
  periodEnd: null,
  features: { CV_DOWNLOAD: true },
  quotas: {},
};

async function buildRecruiterPreview(profileId: string, photoUrl: string | null) {
  const loaded = await loadCandidateById(profileId);
  if (!loaded) throw new NotFoundError("Profil introuvable.");
  const projectable = toProjectable(loaded);
  const resolvedPhoto = photoUrl ?? (await resolvePhotoUrl(projectable.photoKey));

  const limited = projectCandidate(projectable, {
    level: "LIMITED",
    photoUrl: resolvedPhoto,
    viewerEntitlements: PREVIEW_PREMIUM_ENTITLEMENTS,
  }) as TalentLimited;

  const full = projectCandidate(projectable, {
    level: "FULL",
    photoUrl: resolvedPhoto,
    viewerEntitlements: PREVIEW_PREMIUM_ENTITLEMENTS,
    hasAcceptedContact: true,
  }) as TalentFull;

  return { limited, full };
}

async function ProfileBody() {
  const viewer = await requireSpaceViewer(["CANDIDATE"]);
  const profile = await getCandidateProfile(viewer);
  const preview = await buildRecruiterPreview(profile.id, profile.photoUrl);

  return (
    <CandidateProfileView
      profile={profile}
      previewLimited={preview.limited}
      previewFull={preview.full}
    />
  );
}

function ProfileFallback() {
  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <Skeleton className="h-12 w-48 rounded-lg" />
      <Skeleton className="h-48 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-40 w-full rounded-lg" />
    </div>
  );
}

export default function CandidateProfilePage() {
  return (
    <Suspense fallback={<ProfileFallback />}>
      <ProfileBody />
    </Suspense>
  );
}
