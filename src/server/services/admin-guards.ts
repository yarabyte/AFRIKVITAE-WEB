import type { UserRole } from "@/generated/prisma/client";
import type { Viewer } from "@/server/auth/viewer";
import { ForbiddenError } from "@/server/http/errors";

const MODERATOR_PLUS: UserRole[] = ["MODERATOR", "ADMIN", "SUPER_ADMIN"];
const ADMIN_PLUS: UserRole[] = ["ADMIN", "SUPER_ADMIN"];

export function assertModeratorPlus(viewer: Viewer): UserRole {
  if (!viewer.role || !MODERATOR_PLUS.includes(viewer.role)) {
    throw new ForbiddenError();
  }
  return viewer.role;
}

export function assertAdminPlus(viewer: Viewer): UserRole {
  if (!viewer.role || !ADMIN_PLUS.includes(viewer.role)) {
    throw new ForbiddenError("Cette action est réservée aux administrateurs.");
  }
  return viewer.role;
}

export function assertSuperAdmin(viewer: Viewer): UserRole {
  if (viewer.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Cette action est réservée au super-administrateur.");
  }
  return viewer.role;
}

export function isSuperAdmin(role: UserRole | null | undefined): boolean {
  return role === "SUPER_ADMIN";
}

export function isAdminPlus(role: UserRole | null | undefined): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}
