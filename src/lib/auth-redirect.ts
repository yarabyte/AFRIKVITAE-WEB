import type { MeResponse } from "@/schemas/me";

const ADMIN_ROLES = new Set(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

/** Valide un chemin de redirection interne (anti open-redirect). */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith("/")) return null;
  if (next.startsWith("//")) return null;
  if (next.startsWith("/\\")) return null;
  return next;
}

export function resolvePostAuthPath(
  me: Pick<MeResponse, "user" | "onboardingComplete">,
  next?: string | null,
): string {
  const safe = safeNextPath(next);
  if (safe) return safe;

  const role = me.user.role;
  if (!role) {
    return "/inscription";
  }

  if (!me.onboardingComplete) {
    return role === "RECRUITER" ? "/inscription?role=recruteur" : "/inscription?role=candidat";
  }

  if (role === "CANDIDATE") return "/espace-candidat";
  if (role === "RECRUITER") return "/espace-recruteur";
  if (ADMIN_ROLES.has(role)) return "/admin";
  return "/";
}

export function parseSignupRole(raw: string | null | undefined): "CANDIDATE" | "RECRUITER" | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  if (value === "candidat" || value === "candidate") return "CANDIDATE";
  if (value === "recruteur" || value === "recruiter") return "RECRUITER";
  const upper = raw.trim().toUpperCase();
  if (upper === "CANDIDATE" || upper === "RECRUITER") return upper;
  return null;
}
