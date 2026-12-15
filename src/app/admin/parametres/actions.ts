"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { ZodError } from "zod";

import { adminSettingUpdateSchema } from "@/schemas/admin-settings";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import { updateAdminSetting } from "@/server/services/admin-settings.service";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

function fail(error: unknown): AdminActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return { ok: false, message: first?.message ?? "Données invalides." };
  }
  return { ok: false, message: "Une erreur est survenue." };
}

export async function updateSettingAction(raw: unknown): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    const input = adminSettingUpdateSchema.parse(raw);
    await updateAdminSetting(viewer, input, {
      request: new Request("http://localhost/admin/parametres", {
        headers: await headers(),
      }),
    });
    revalidatePath("/admin/parametres");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
