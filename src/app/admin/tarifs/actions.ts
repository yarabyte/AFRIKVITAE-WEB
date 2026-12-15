"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { ZodError } from "zod";

import {
  adminPlanUpdateSchema,
  adminPlanUpsertSchema,
  adminPromoCreateSchema,
} from "@/schemas/admin-plans";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  createAdminPlan,
  createAdminPromo,
  setAdminPromoActive,
  updateAdminPlan,
} from "@/server/services/admin-plans.service";

export type AdminActionResult = { ok: true; id?: string } | { ok: false; message: string };

function fail(error: unknown): AdminActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return { ok: false, message: first?.message ?? "Données invalides." };
  }
  return { ok: false, message: "Une erreur est survenue." };
}

async function ctx() {
  return {
    request: new Request("http://localhost/admin/tarifs", { headers: await headers() }),
  };
}

export async function updatePlanAction(raw: unknown): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    const input = adminPlanUpdateSchema.parse(raw);
    const result = await updateAdminPlan(viewer, input, await ctx());
    revalidatePath("/admin/tarifs");
    revalidatePath(`/admin/tarifs/${result.id}`);
    revalidatePath("/tarifs");
    return { ok: true, id: result.id };
  } catch (e) {
    return fail(e);
  }
}

export async function createPlanAction(raw: unknown): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    const input = adminPlanUpsertSchema.parse(raw);
    const result = await createAdminPlan(viewer, input, await ctx());
    revalidatePath("/admin/tarifs");
    revalidatePath(`/admin/tarifs/${result.id}`);
    revalidatePath("/tarifs");
    return { ok: true, id: result.id };
  } catch (e) {
    return fail(e);
  }
}

export async function createPromoAction(raw: unknown): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    const input = adminPromoCreateSchema.parse(raw);
    const result = await createAdminPromo(viewer, input, await ctx());
    revalidatePath("/admin/tarifs");
    return { ok: true, id: result.id };
  } catch (e) {
    return fail(e);
  }
}

export async function setPromoActiveAction(
  promoId: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    await setAdminPromoActive(viewer, promoId, isActive, await ctx());
    revalidatePath("/admin/tarifs");
    return { ok: true, id: promoId };
  } catch (e) {
    return fail(e);
  }
}
