"use server";

import { revalidatePath } from "next/cache";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import { addFavorite, removeFavorite } from "@/server/services/favorites.service";
import { createSavedSearch } from "@/server/services/saved-searches.service";

export type RecruiterSearchActionResult =
  { ok: true; message?: string } | { ok: false; message: string };

function fail(error: unknown): RecruiterSearchActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

function revalidateSearch() {
  revalidatePath("/espace-recruteur");
  revalidatePath("/espace-recruteur/favoris");
}

export async function toggleFavoriteAction(
  candidateId: string,
  isFavorite: boolean,
): Promise<RecruiterSearchActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    if (isFavorite) {
      await removeFavorite(viewer, candidateId);
    } else {
      await addFavorite(viewer, { candidateId, listName: "Shortlist" });
    }
    revalidateSearch();
    return {
      ok: true,
      message: isFavorite ? "Retiré des favoris." : "Ajouté aux favoris.",
    };
  } catch (e) {
    return fail(e);
  }
}

export async function saveCurrentSearchAction(input: {
  name: string;
  criteria: Record<string, unknown>;
}): Promise<RecruiterSearchActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    await createSavedSearch(viewer, {
      name: input.name,
      criteria: input.criteria,
      alertEnabled: true,
    });
    revalidateSearch();
    return { ok: true, message: "Recherche enregistrée." };
  } catch (e) {
    return fail(e);
  }
}
