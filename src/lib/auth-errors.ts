/** Mappe les erreurs Better Auth / API vers des messages français sous les champs. */

type FieldErrors = Record<string, string[]>;

type AuthErrorLike = {
  message?: string;
  code?: string | number;
  status?: number;
  statusText?: string;
  error?: {
    message?: string;
    code?: string;
    details?: { fieldErrors?: FieldErrors };
  };
};

const KNOWN: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou mot de passe incorrect.",
  INVALID_EMAIL: "Adresse e-mail invalide.",
  USER_NOT_FOUND: "Aucun compte ne correspond à cet e-mail.",
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cet e-mail.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cet e-mail.",
  INVALID_PASSWORD: "Mot de passe incorrect.",
  INVALID_OTP: "Code incorrect ou expiré.",
  OTP_EXPIRED: "Code expiré. Demandez un nouveau code.",
  TOO_MANY_REQUESTS: "Trop de tentatives. Réessayez dans quelques instants.",
  EMAIL_NOT_VERIFIED: "Veuillez d'abord vérifier votre adresse e-mail.",
  VALIDATION_ERROR: "Certaines informations sont invalides.",
  FORBIDDEN: "Vous n'avez pas accès à cette ressource.",
  UNAUTHENTICATED: "Veuillez vous connecter.",
  ACCOUNT_SUSPENDED: "Ce compte est suspendu.",
  EMAIL_SEND_FAILED:
    "Impossible d'envoyer l'e-mail de vérification. Réessayez dans quelques instants.",
};

function normalizeCode(raw: string | number | undefined): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  return String(raw)
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

export function getAuthErrorMessage(error: unknown, fallback?: string): string {
  if (!error) return fallback ?? "Une erreur est survenue. Réessayez.";

  if (typeof error === "string") {
    const mapped = KNOWN[normalizeCode(error) ?? ""];
    return mapped ?? error;
  }

  const err = error as AuthErrorLike;
  const nested = err.error;
  const code = normalizeCode(nested?.code ?? err.code);
  if (code) {
    const known = KNOWN[code];
    if (known) return known;
  }

  const message = nested?.message ?? err.message;
  if (message && typeof message === "string" && message.trim().length > 0) {
    const mapped = KNOWN[normalizeCode(message) ?? ""];
    return mapped ?? message;
  }

  return fallback ?? "Une erreur est survenue. Réessayez.";
}

export function getAuthFieldErrors(error: unknown): FieldErrors | undefined {
  if (!error || typeof error !== "object") return undefined;
  const err = error as AuthErrorLike;
  return err.error?.details?.fieldErrors;
}

export function mapApiErrorBody(body: unknown): {
  message: string;
  fieldErrors?: FieldErrors;
} {
  if (!body || typeof body !== "object") {
    return { message: "Une erreur est survenue. Réessayez." };
  }
  const payload = body as {
    error?: { code?: string; message?: string; details?: { fieldErrors?: FieldErrors } };
  };
  const code = normalizeCode(payload.error?.code);
  const message =
    (code && KNOWN[code]) || payload.error?.message || "Une erreur est survenue. Réessayez.";
  return {
    message,
    fieldErrors: payload.error?.details?.fieldErrors,
  };
}
