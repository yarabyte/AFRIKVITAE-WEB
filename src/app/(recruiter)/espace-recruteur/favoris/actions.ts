"use server";

import { revalidatePath } from "next/cache";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import { removeFavorite } from "@/server/services/favorites.service";

export type FavoritesActionResult = { ok: true; message: string } | { ok: false; message: string };

function fail(error: unknown): FavoritesActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

function revalidateFavorites() {
  revalidatePath("/espace-recruteur/favoris");
  revalidatePath("/espace-recruteur");
}

export async function removeFavoriteAction(
  candidateId: string,
  listName: string,
): Promise<FavoritesActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    await removeFavorite(viewer, candidateId, listName || "Shortlist");
    revalidateFavorites();
    return { ok: true, message: "Retiré des favoris." };
  } catch (e) {
    return fail(e);
  }
}
