import { headers } from "next/headers";
import { redirect } from "next/navigation";

import type { UserRole } from "@/generated/prisma/client";
import { getViewer, type Viewer } from "@/server/auth/viewer";

const ADMIN_ROLES: UserRole[] = ["MODERATOR", "ADMIN", "SUPER_ADMIN"];

function homeForRole(role: UserRole | null): string {
  if (role === "CANDIDATE") return "/espace-candidat";
  if (role === "RECRUITER") return "/espace-recruteur";
  if (role && ADMIN_ROLES.includes(role)) return "/admin";
  return "/";
}

/**
 * Garde serveur pour les layouts d'espaces connectés.
 * Le proxy ne vérifie que la présence du cookie ; le rôle est contrôlé ici.
 */
export async function requireSpaceViewer(allowed: UserRole[]): Promise<Viewer> {
  const viewer = await getViewer(await headers());

  if (!viewer) {
    redirect("/connexion");
  }

  if (viewer.user.status === "SUSPENDED" || viewer.user.status === "DELETED") {
    redirect("/connexion?error=suspended");
  }

  if (!viewer.user.emailVerified) {
    redirect("/inscription");
  }

  if (!viewer.role) {
    redirect("/inscription");
  }

  if (!allowed.includes(viewer.role)) {
    redirect(homeForRole(viewer.role));
  }

  return viewer;
}
