import { z } from "zod";

/**
 * Schémas d'environnement AFRIKVITAE.
 * Serveur : secrets et intégrations. Client : variables exposables au navigateur
 * (préfixe NEXT_PUBLIC_ uniquement — aucune pour le moment).
 *
 * Import serveur uniquement (`src/server/**`, Route Handlers, Server Components).
 */

const boolFromEnv = z.stringbool().default(true);

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  DATABASE_URL: z.string("DATABASE_URL est requis").min(1, "DATABASE_URL est requis"),

  BETTER_AUTH_SECRET: z
    .string("BETTER_AUTH_SECRET est requis")
    .min(32, "BETTER_AUTH_SECRET doit faire au moins 32 caractères"),
  BETTER_AUTH_URL: z.url("BETTER_AUTH_URL doit être une URL valide"),
  APP_URL: z.url("APP_URL doit être une URL valide"),
  MOBILE_APP_SCHEME: z.string().min(1).default("afrikvitae"),

  S3_ENDPOINT: z.url("S3_ENDPOINT doit être une URL valide"),
  S3_REGION: z.string("S3_REGION est requis").min(1, "S3_REGION est requis"),
  S3_BUCKET: z.string("S3_BUCKET est requis").min(1, "S3_BUCKET est requis"),
  S3_ACCESS_KEY: z.string("S3_ACCESS_KEY est requis").min(1, "S3_ACCESS_KEY est requis"),
  S3_SECRET_KEY: z.string("S3_SECRET_KEY est requis").min(1, "S3_SECRET_KEY est requis"),
  S3_FORCE_PATH_STYLE: boolFromEnv,

  SMTP_HOST: z.string("SMTP_HOST est requis").min(1, "SMTP_HOST est requis"),
  SMTP_PORT: z.coerce.number().int().positive("SMTP_PORT doit être un entier positif"),
  SMTP_USER: z.string().default(""),
  SMTP_PASSWORD: z.string().default(""),
  MAIL_FROM: z.string("MAIL_FROM est requis").min(1, "MAIL_FROM est requis"),

  CINETPAY_API_KEY: z.string("CINETPAY_API_KEY est requis").min(1, "CINETPAY_API_KEY est requis"),
  CINETPAY_SITE_ID: z.string("CINETPAY_SITE_ID est requis").min(1, "CINETPAY_SITE_ID est requis"),
  CINETPAY_SECRET_KEY: z
    .string("CINETPAY_SECRET_KEY est requis")
    .min(1, "CINETPAY_SECRET_KEY est requis"),
  CINETPAY_MODE: z.enum(["mock", "live"]),

  CRON_SECRET: z
    .string("CRON_SECRET est requis")
    .min(16, "CRON_SECRET doit faire au moins 16 caractères"),

  EXPO_ACCESS_TOKEN: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  /** Redis optionnel pour le rate-limit partagé (sinon mémoire processus). */
  REDIS_URL: z.url().optional(),

  PAYMENTS_ENABLED_IOS: boolFromEnv,
  PAYMENTS_ENABLED_ANDROID: boolFromEnv,
});

const clientSchema = z.object({
  // Variables NEXT_PUBLIC_* à ajouter ici lorsqu'elles seront nécessaires.
});

export type ServerEnv = z.infer<typeof serverSchema>;
export type ClientEnv = z.infer<typeof clientSchema>;

function formatEnvError(error: z.ZodError): string {
  const lines = error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "(racine)";
    return `  - ${path}: ${issue.message}`;
  });
  return [
    "Variables d'environnement manquantes ou invalides :",
    ...lines,
    "",
    "Copiez .env.example vers .env et renseignez les valeurs.",
  ].join("\n");
}

function parseServerEnv(): ServerEnv {
  const result = serverSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(formatEnvError(result.error));
  }
  return result.data;
}

function parseClientEnv(): ClientEnv {
  const result = clientSchema.safeParse({});
  if (!result.success) {
    throw new Error(formatEnvError(result.error));
  }
  return result.data;
}

const globalForEnv = globalThis as typeof globalThis & {
  __afrikvitaeServerEnv?: ServerEnv;
  __afrikvitaeClientEnv?: ClientEnv;
};

function getServerEnv(): ServerEnv {
  globalForEnv.__afrikvitaeServerEnv ??= parseServerEnv();
  return globalForEnv.__afrikvitaeServerEnv;
}

function getClientEnv(): ClientEnv {
  globalForEnv.__afrikvitaeClientEnv ??= parseClientEnv();
  return globalForEnv.__afrikvitaeClientEnv;
}

/** Variables serveur validées (côté serveur uniquement). */
export const env: ServerEnv = new Proxy({} as ServerEnv, {
  get(_target, prop) {
    if (typeof prop !== "string") {
      return undefined;
    }
    return getServerEnv()[prop as keyof ServerEnv];
  },
  ownKeys() {
    return Reflect.ownKeys(getServerEnv());
  },
  getOwnPropertyDescriptor(_target, prop) {
    return {
      enumerable: true,
      configurable: true,
      value: getServerEnv()[prop as keyof ServerEnv],
    };
  },
});

/** Variables client validées (sûres pour le navigateur). */
export const clientEnv: ClientEnv = new Proxy({} as ClientEnv, {
  get(_target, prop) {
    if (typeof prop !== "string") {
      return undefined;
    }
    return getClientEnv()[prop as keyof ClientEnv];
  },
});
