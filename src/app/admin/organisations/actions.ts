"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  grantOrExtendSubscription,
  rejectOrganization,
  suspendOrganization,
  verifyOrganization,
} from "@/server/services/admin-organizations.service";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

function fail(error: unknown): AdminActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

function revalidateOrg(organizationId: string) {
  revalidatePath("/admin/organisations");
  revalidatePath(`/admin/organisations/${organizationId}`);
}

async function ctx() {
  return {
    request: new Request("http://localhost/admin", { headers: await headers() }),
  };
}

export async function verifyOrganizationAction(
  organizationId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await verifyOrganization(viewer, organizationId, reason, await ctx());
    revalidateOrg(organizationId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function rejectOrganizationAction(
  organizationId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await rejectOrganization(viewer, organizationId, reason, await ctx());
    revalidateOrg(organizationId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function suspendOrganizationAction(
  organizationId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
    await suspendOrganization(viewer, organizationId, reason, await ctx());
    revalidateOrg(organizationId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function grantSubscriptionAction(
  organizationId: string,
  planId: string,
  reason: string,
  extendDays?: number,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["ADMIN", "SUPER_ADMIN"]);
    await grantOrExtendSubscription(
      viewer,
      organizationId,
      { planId, reason, extendDays },
      await ctx(),
    );
    revalidateOrg(organizationId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
