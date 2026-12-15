"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  adminPublishOffer,
  adminRejectOffer,
  adminSuspendOffer,
} from "@/server/services/admin-offers.service";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

function fail(error: unknown): AdminActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

async function ctx() {
  return {
    request: new Request("http://localhost/admin", { headers: await headers() }),
  };
}

function revalidateOffer(offerId: string) {
  revalidatePath("/admin/offres");
  revalidatePath(`/admin/offres/${offerId}`);
}

export async function publishOfferAction(
  offerId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await adminPublishOffer(viewer, offerId, reason, await ctx());
    revalidateOffer(offerId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function suspendOfferAction(
  offerId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await adminSuspendOffer(viewer, offerId, reason, await ctx());
    revalidateOffer(offerId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function rejectOfferAction(
  offerId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await adminRejectOffer(viewer, offerId, reason, await ctx());
    revalidateOffer(offerId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
