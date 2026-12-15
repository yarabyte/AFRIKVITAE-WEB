"use server";

import { revalidatePath } from "next/cache";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  closeOffer,
  duplicateOffer,
  publishOffer,
  suspendOffer,
} from "@/server/services/offer.service";

export type RecruiterOfferActionResult =
  { ok: true; message: string; offerId?: string } | { ok: false; message: string };

function fail(error: unknown): RecruiterOfferActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

function revalidateOffers() {
  revalidatePath("/espace-recruteur/offres");
}

export async function publishOfferAction(offerId: string): Promise<RecruiterOfferActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    await publishOffer(viewer, offerId);
    revalidateOffers();
    return { ok: true, message: "Offre publiée." };
  } catch (e) {
    return fail(e);
  }
}

export async function suspendOfferAction(offerId: string): Promise<RecruiterOfferActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    await suspendOffer(viewer, offerId);
    revalidateOffers();
    return { ok: true, message: "Offre suspendue." };
  } catch (e) {
    return fail(e);
  }
}

export async function closeOfferAction(offerId: string): Promise<RecruiterOfferActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    await closeOffer(viewer, offerId);
    revalidateOffers();
    return { ok: true, message: "Offre clôturée." };
  } catch (e) {
    return fail(e);
  }
}

export async function duplicateOfferAction(offerId: string): Promise<RecruiterOfferActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    const copy = await duplicateOffer(viewer, offerId);
    revalidateOffers();
    return {
      ok: true,
      message: "Brouillon créé à partir de cette offre.",
      offerId: copy.id,
    };
  } catch (e) {
    return fail(e);
  }
}
