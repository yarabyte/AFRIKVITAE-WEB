"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  approveCandidateProfile,
  dismissReport,
  moderationApproveOffer,
  moderationRejectOffer,
  rejectCandidateProfile,
  requestCandidateCorrection,
  resolveReport,
} from "@/server/services/admin-moderation.service";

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

function revalidateModeration(paths: string[] = []) {
  revalidatePath("/admin/moderation");
  revalidatePath("/admin/moderation/profils");
  revalidatePath("/admin/moderation/offres");
  revalidatePath("/admin/moderation/signalements");
  for (const p of paths) revalidatePath(p);
}

export async function approveProfileAction(candidateId: string): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await approveCandidateProfile(viewer, candidateId, await ctx());
    revalidateModeration([`/admin/candidats/${candidateId}`]);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function rejectProfileAction(
  candidateId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await rejectCandidateProfile(viewer, candidateId, reason, await ctx());
    revalidateModeration([`/admin/candidats/${candidateId}`]);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function requestCorrectionAction(
  candidateId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await requestCandidateCorrection(viewer, candidateId, reason, await ctx());
    revalidateModeration([`/admin/candidats/${candidateId}`]);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function approveOfferModerationAction(
  offerId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await moderationApproveOffer(viewer, offerId, reason, await ctx());
    revalidateModeration([`/admin/offres/${offerId}`, "/admin/offres"]);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function rejectOfferModerationAction(
  offerId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await moderationRejectOffer(viewer, offerId, reason, await ctx());
    revalidateModeration([`/admin/offres/${offerId}`, "/admin/offres"]);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function dismissReportAction(
  reportId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await dismissReport(viewer, reportId, reason, await ctx());
    revalidateModeration();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function resolveReportAction(
  reportId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await resolveReport(viewer, reportId, reason, await ctx());
    revalidateModeration();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
