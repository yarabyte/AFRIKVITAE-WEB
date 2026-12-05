/**
 * Erreurs typées de l'API v1.
 */

import { ZodError } from "zod";

export type AppErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "EMAIL_NOT_VERIFIED"
  | "ACCOUNT_SUSPENDED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "QUOTA_EXCEEDED"
  | "PLAN_REQUIRED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export const STATUS_BY_CODE: Record<AppErrorCode, number> = {
  VALIDATION_ERROR: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  EMAIL_NOT_VERIFIED: 403,
  ACCOUNT_SUSPENDED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  QUOTA_EXCEEDED: 402,
  PLAN_REQUIRED: 402,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
};

export const DEFAULT_MESSAGE: Record<AppErrorCode, string> = {
  VALIDATION_ERROR: "Les données envoyées sont invalides.",
  UNAUTHENTICATED: "Authentification requise.",
  FORBIDDEN: "Vous n'avez pas accès à cette ressource.",
  EMAIL_NOT_VERIFIED: "Veuillez vérifier votre adresse e-mail avant de continuer.",
  ACCOUNT_SUSPENDED: "Votre compte est suspendu. Contactez le support si besoin.",
  NOT_FOUND: "Ressource introuvable.",
  CONFLICT: "Cette opération entre en conflit avec l'état actuel.",
  QUOTA_EXCEEDED: "Vous avez atteint la limite de votre formule.",
  PLAN_REQUIRED: "Cette fonctionnalité nécessite une formule supérieure.",
  RATE_LIMITED: "Trop de requêtes. Réessayez dans un instant.",
  INTERNAL_ERROR: "Une erreur est survenue, réessayez dans un instant.",
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(code: AppErrorCode, message?: string, details?: Record<string, unknown>) {
    super(message ?? DEFAULT_MESSAGE[code]);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.details = details;
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details ? { details: this.details } : {}),
      },
    };
  }
}

export class ValidationError extends AppError {
  constructor(message?: string, fieldErrors?: Record<string, string[]>) {
    super("VALIDATION_ERROR", message, fieldErrors ? { fieldErrors } : undefined);
    this.name = "ValidationError";
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message?: string) {
    super("UNAUTHENTICATED", message);
    this.name = "UnauthenticatedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message?: string) {
    super("FORBIDDEN", message);
    this.name = "ForbiddenError";
  }
}

export class EmailNotVerifiedError extends AppError {
  constructor(message?: string) {
    super("EMAIL_NOT_VERIFIED", message);
    this.name = "EmailNotVerifiedError";
  }
}

export class AccountSuspendedError extends AppError {
  constructor(message?: string) {
    super("ACCOUNT_SUSPENDED", message);
    this.name = "AccountSuspendedError";
  }
}

export class NotFoundError extends AppError {
  constructor(message?: string) {
    super("NOT_FOUND", message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message?: string) {
    super("CONFLICT", message);
    this.name = "ConflictError";
  }
}

export class QuotaExceededError extends AppError {
  constructor(message?: string, details?: { quotaKey: string; limit: number; used: number }) {
    super("QUOTA_EXCEEDED", message, details);
    this.name = "QuotaExceededError";
  }
}

export class PlanRequiredError extends AppError {
  constructor(
    message?: string,
    details?: {
      feature: string;
      alternatives?: string[];
      quotaKey?: string;
      limit?: number;
      used?: number;
    },
  ) {
    super("PLAN_REQUIRED", message, details);
    this.name = "PlanRequiredError";
  }
}

export class RateLimitedError extends AppError {
  constructor(message?: string, details?: { retryAfterSeconds?: number }) {
    super("RATE_LIMITED", message, details);
    this.name = "RateLimitedError";
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function zodErrorToAppError(error: ZodError): ValidationError {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    fieldErrors[key] ??= [];
    fieldErrors[key].push(issue.message);
  }
  return new ValidationError(undefined, fieldErrors);
}

type PrismaLikeError = {
  code?: string;
  meta?: Record<string, unknown>;
  message?: string;
};

export function prismaErrorToAppError(error: unknown): AppError | null {
  const prismaError = error as PrismaLikeError;
  if (!prismaError?.code || typeof prismaError.code !== "string") {
    return null;
  }
  if (prismaError.code === "P2002") {
    return new ConflictError("Cette ressource existe déjà.");
  }
  if (prismaError.code === "P2025") {
    return new NotFoundError();
  }
  return null;
}

/** Convertit toute erreur inattendue / connue en AppError HTTP. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (error instanceof ZodError) return zodErrorToAppError(error);
  const fromPrisma = prismaErrorToAppError(error);
  if (fromPrisma) return fromPrisma;
  return new AppError("INTERNAL_ERROR");
}
