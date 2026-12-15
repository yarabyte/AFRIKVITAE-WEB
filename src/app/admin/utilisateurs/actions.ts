"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import type { UserRole } from "@/generated/prisma/client";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  adminDeleteUser,
  changeUserRole,
  forceVerifyEmail,
  reactivateUser,
  revokeUserSessions,
  suspendUser,
  triggerPasswordReset,
} from "@/server/services/admin-users.service";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

function fail(error: unknown): AdminActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

async function staffViewer() {
  return requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
}

function revalidateUser(userId: string) {
  revalidatePath("/admin/utilisateurs");
  revalidatePath(`/admin/utilisateurs/${userId}`);
  revalidatePath("/admin/equipe");
}

export async function suspendUserAction(
  userId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await staffViewer();
    await suspendUser(viewer, userId, reason, {
      request: new Request("http://localhost/admin", { headers: await headers() }),
    });
    revalidateUser(userId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function reactivateUserAction(
  userId: string,
  reason: string,
): Promise<AdminActionResult> {
  try {
    const viewer = await staffViewer();
    await reactivateUser(viewer, userId, reason, {
      request: new Request("http://localhost/admin", { headers: await headers() }),
    });
    revalidateUser(userId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function forceVerifyEmailAction(userId: string): Promise<AdminActionResult> {
  try {
    const viewer = await staffViewer();
    await forceVerifyEmail(viewer, userId, {
      request: new Request("http://localhost/admin", { headers: await headers() }),
    });
    revalidateUser(userId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function triggerPasswordResetAction(userId: string): Promise<AdminActionResult> {
  try {
    const viewer = await staffViewer();
    await triggerPasswordReset(viewer, userId, {
      request: new Request("http://localhost/admin", { headers: await headers() }),
    });
    revalidateUser(userId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function revokeSessionsAction(userId: string): Promise<AdminActionResult> {
  try {
    const viewer = await staffViewer();
    await revokeUserSessions(viewer, userId, {
      request: new Request("http://localhost/admin", { headers: await headers() }),
    });
    revalidateUser(userId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function changeRoleAction(userId: string, role: UserRole): Promise<AdminActionResult> {
  try {
    const viewer = await requireSpaceViewer(["SUPER_ADMIN"]);
    await changeUserRole(viewer, userId, role, {
      request: new Request("http://localhost/admin", { headers: await headers() }),
    });
    revalidateUser(userId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteUserAction(userId: string, reason: string): Promise<AdminActionResult> {
  try {
    const viewer = await staffViewer();
    await adminDeleteUser(viewer, userId, reason, {
      request: new Request("http://localhost/admin", { headers: await headers() }),
    });
    revalidateUser(userId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
