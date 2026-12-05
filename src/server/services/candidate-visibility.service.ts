import type { z } from "zod";

import type { visibilityBodySchema } from "@/schemas/candidate";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { notify } from "@/server/notifications/dispatch";
import {
  afterCandidateMutation,
  requireCandidateProfile,
} from "@/server/services/candidate-helpers";

type VisibilityPatch = z.infer<typeof visibilityBodySchema>;

export async function getVisibility(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  return {
    isActive: profile.isActive,
    isSearchable: profile.isSearchable,
    hideExactCity: profile.hideExactCity,
    cvVisibility: profile.cvVisibility,
  };
}

export async function updateVisibility(viewer: Viewer, input: VisibilityPatch) {
  const profile = await requireCandidateProfile(viewer);
  const wasActive = profile.isActive;

  // hideExactCity ne modifie que le flag — cityId / countryId restent inchangés.
  const updated = await prisma.candidateProfile.update({
    where: { id: profile.id },
    data: {
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.isSearchable !== undefined ? { isSearchable: input.isSearchable } : {}),
      ...(input.hideExactCity !== undefined ? { hideExactCity: input.hideExactCity } : {}),
      ...(input.cvVisibility !== undefined ? { cvVisibility: input.cvVisibility } : {}),
    },
  });

  await afterCandidateMutation(profile.id, viewer.user.id, { significant: false });

  if (input.isActive !== undefined && input.isActive !== wasActive) {
    await notify(viewer.user.id, "PROFILE_STATUS_CHANGED", {
      title: input.isActive ? "Profil activé" : "Profil désactivé",
      body: input.isActive
        ? "Votre profil est de nouveau actif dans l'annuaire."
        : "Votre profil a été désactivé et n'apparaît plus dans l'annuaire.",
      data: { isActive: input.isActive },
    });
  }

  return {
    isActive: updated.isActive,
    isSearchable: updated.isSearchable,
    hideExactCity: updated.hideExactCity,
    cvVisibility: updated.cvVisibility,
  };
}
