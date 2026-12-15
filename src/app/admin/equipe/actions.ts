"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  changeAdminRole,
  deactivateAdmin,
  inviteAdmin,
} from "@/server/services/admin-team.service";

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

export async function inviteAdminAction(input: {
  email: string;
  name?: string;
  role: "MODERATOR" | "ADMIN";
}): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    await inviteAdmin(viewer, input, await ctx());
    revalidatePath("/admin/equipe");
    revalidatePath("/admin/utilisateurs");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function changeAdminRoleAction(
  userId: string,
  role: "MODERATOR" | "ADMIN" | "SUPER_ADMIN",
): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    await changeAdminRole(viewer, userId, role, await ctx());
    revalidatePath("/admin/equipe");
    revalidatePath(`/admin/utilisateurs/${userId}`);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deactivateAdminAction(userId: string): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    await deactivateAdmin(viewer, userId, await ctx());
    revalidatePath("/admin/equipe");
    revalidatePath(`/admin/utilisateurs/${userId}`);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
